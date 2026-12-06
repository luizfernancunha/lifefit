package com.lifefit.controller;

import com.lifefit.model.AguaDoDia;
import com.lifefit.model.Alimento;
import com.lifefit.model.RegistroAlimentar;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.AguaDoDiaRepository;
import com.lifefit.repository.RegistroAlimentarRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.CatalogoDeAlimentos;
import com.lifefit.service.MetasDoAluno;
import com.lifefit.service.PlanoAlimentar;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Diário alimentar: o que o aluno comeu em cada refeição do dia e quanta água bebeu, contra a meta.
 * O aluno registra os próprios dias (de hoje até 30 dias atrás); o nutricionista com acompanhamento
 * ATIVO só lê.
 */
@RestController
@RequiredArgsConstructor
public class DiarioApiController {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final int DIAS_PARA_TRAS = 30;
    /**
     * Refeições que o diário sempre oferece, com a palavra que diz se o plano já tem uma equivalente
     * e um horário só para ordenar junto com as do plano.
     */
    private record Padrao(String nome, String palavra, String horario) {}
    private static final List<Padrao> PADRAO = List.of(
            new Padrao("Café da manhã", "cafe", "07:00"),
            new Padrao("Almoço", "almoco", "12:00"),
            new Padrao("Lanche", "lanche", "16:00"),
            new Padrao("Jantar", "jantar", "20:00"));

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final RegistroAlimentarRepository registroRepository;
    private final AguaDoDiaRepository aguaRepository;
    private final CatalogoDeAlimentos catalogo;
    private final PlanoAlimentar planoAlimentar;
    private final MetasDoAluno metasDoAluno;

    public record ItemDto(Long id, Long alimentoId, String nome, double gramas, double kcal, double proteina,
                          double carboidrato, double gordura) {}

    /** `plano` é a refeição do plano do nutricionista com o mesmo nome, ou nulo. */
    public record RefeicaoDoDia(String nome, String horario, PlanoAlimentar.RefeicaoDto plano, List<ItemDto> itens, double kcal) {}

    public record Totais(double kcal, double proteina, double carboidrato, double gordura) {}

    public record DiaDto(LocalDate data, boolean editavel, MetasDoAluno.MetaDto meta, List<RefeicaoDoDia> refeicoes,
                         Totais totais, int aguaMl) {}

    public record RegistroRequest(LocalDate data, String refeicao, Long alimentoId, Double gramas) {}
    public record PlanoRequest(LocalDate data, String refeicao) {}
    public record AguaRequest(LocalDate data, Integer ml) {}

    // ----- Aluno -----

    @GetMapping("/api/diario")
    public ResponseEntity<?> meuDia(@RequestParam(required = false) LocalDate data, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno tem diário alimentar.");
        LocalDate dia = data == null ? hoje() : data;
        if (dia.isAfter(hoje())) return erro(HttpStatus.BAD_REQUEST, "Escolha um dia de até hoje.");
        return ResponseEntity.ok(dia(eu, dia, podeEscrever(dia)));
    }

    @PostMapping("/api/diario")
    public ResponseEntity<?> registrar(@RequestBody RegistroRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno registra o que comeu.");
        String problema = conferirDia(dados == null ? null : dados.data());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        String refeicao = nomeDaRefeicao(dados.refeicao());
        if (refeicao == null) return erro(HttpStatus.BAD_REQUEST, "Diga em qual refeição, com até 40 caracteres.");
        Optional<Alimento> alimento = catalogo.porId(dados.alimentoId());
        if (alimento.isEmpty()) return erro(HttpStatus.BAD_REQUEST, "Escolha um alimento da lista.");
        if (dados.gramas() == null || dados.gramas() < 1 || dados.gramas() > 5000) {
            return erro(HttpStatus.BAD_REQUEST, "Informe a quantidade em gramas, de 1 a 5000.");
        }
        if (cheio(eu, dados.data())) return erro(HttpStatus.BAD_REQUEST, "Este dia já tem 150 alimentos registrados.");

        salvarRegistro(eu, dados.data(), refeicao, alimento.get(), dados.gramas());
        return ResponseEntity.status(HttpStatus.CREATED).body(dia(eu, dados.data(), true));
    }

    /** Copia para o dia os alimentos da refeição de mesmo nome no plano do nutricionista. */
    @PostMapping("/api/diario/plano")
    public ResponseEntity<?> registrarDoPlano(@RequestBody PlanoRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno registra o que comeu.");
        String problema = conferirDia(dados == null ? null : dados.data());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        String refeicao = nomeDaRefeicao(dados.refeicao());
        Optional<PlanoAlimentar.RefeicaoDto> doPlano = refeicao == null ? Optional.empty()
                : planoAlimentar.doAluno(eu.getId()).stream().filter(r -> mesmoNome(r.nome(), refeicao)).findFirst();
        if (doPlano.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Essa refeição não está no seu plano.");
        if (doPlano.get().alimentos().isEmpty()) {
            return erro(HttpStatus.BAD_REQUEST, "Essa refeição do plano não tem alimentos com quantidade.");
        }
        if (cheio(eu, dados.data())) return erro(HttpStatus.BAD_REQUEST, "Este dia já tem 150 alimentos registrados.");

        for (PlanoAlimentar.ItemDto item : doPlano.get().alimentos()) {
            catalogo.porId(item.alimentoId())
                    .ifPresent(a -> salvarRegistro(eu, dados.data(), doPlano.get().nome(), a, item.gramas()));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(dia(eu, dados.data(), true));
    }

    @DeleteMapping("/api/diario/{id}")
    public ResponseEntity<?> apagar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        RegistroAlimentar registro = registroRepository.findById(id).orElse(null);
        if (registro == null || !registro.getAlunoId().equals(eu.getId())) {
            return erro(HttpStatus.NOT_FOUND, "Registro não encontrado.");
        }
        String problema = conferirDia(registro.getData());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, "Só dá para mudar os últimos " + DIAS_PARA_TRAS + " dias.");
        registroRepository.delete(registro);
        return ResponseEntity.ok(dia(eu, registro.getData(), true));
    }

    @PutMapping("/api/diario/agua")
    public ResponseEntity<?> agua(@RequestBody AguaRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno registra a água que bebeu.");
        String problema = conferirDia(dados == null ? null : dados.data());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        if (dados.ml() == null || dados.ml() < 0 || dados.ml() > 10000) {
            return erro(HttpStatus.BAD_REQUEST, "Informe a água em ml, de 0 a 10000.");
        }
        AguaDoDia agua = aguaRepository.findByAlunoIdAndData(eu.getId(), dados.data()).orElseGet(AguaDoDia::new);
        agua.setAlunoId(eu.getId());
        agua.setData(dados.data());
        agua.setMl(dados.ml());
        aguaRepository.save(agua);
        return ResponseEntity.ok(dia(eu, dados.data(), true));
    }

    // ----- Nutricionista -----

    @GetMapping("/api/alunos/{alunoId}/diario")
    public ResponseEntity<?> doAluno(@PathVariable Long alunoId, @RequestParam(required = false) LocalDate data,
                                     @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        // Só nutricionista APROVADO: o recusado depois pela equipe perde o acesso, mesmo com vínculo ativo.
        boolean atende = "nutricionista".equals(eu.getTipo()) && eu.ehProfissionalAprovado()
                && vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(alunoId, eu.getId(), Vinculo.Status.ATIVO);
        if (!atende) return erro(HttpStatus.FORBIDDEN, "Você só vê o diário de alunos com acompanhamento ativo com você.");
        Usuario aluno = usuarioRepository.findById(alunoId).orElse(null);
        if (aluno == null) return erro(HttpStatus.NOT_FOUND, "Aluno não encontrado.");
        LocalDate dia = data == null ? hoje() : data;
        if (dia.isAfter(hoje())) return erro(HttpStatus.BAD_REQUEST, "Escolha um dia de até hoje.");
        return ResponseEntity.ok(dia(aluno, dia, false));
    }

    // ----- Montagem do dia -----

    private DiaDto dia(Usuario aluno, LocalDate data, boolean editavel) {
        List<PlanoAlimentar.RefeicaoDto> plano = planoAlimentar.doAluno(aluno.getId());

        // Seções: as refeições do plano e as padrão que o plano não cobre ("Almoço" some se o plano
        // tem "Almoço leve"). Se todas as do plano têm horário, tudo vai em ordem de horário.
        // Registros de uma refeição que não está mais em nenhuma delas ganham seção no fim.
        List<Secao> base = new ArrayList<>();
        plano.forEach(r -> base.add(new Secao(r.nome(), r.horario(), r, r.horario())));
        for (Padrao padrao : PADRAO) {
            boolean coberta = plano.stream().anyMatch(r -> CatalogoDeAlimentos.normalizar(r.nome()).contains(padrao.palavra()));
            if (!coberta) base.add(new Secao(padrao.nome(), null, null, padrao.horario()));
        }
        if (plano.stream().allMatch(r -> r.horario() != null)) {
            base.sort(Comparator.comparing(s -> s.ordem));
        }
        Map<String, Secao> secoes = new LinkedHashMap<>();
        base.forEach(s -> secoes.putIfAbsent(chave(s.nome), s));

        CatalogoDeAlimentos.Valores total = CatalogoDeAlimentos.Valores.ZERO;
        for (RegistroAlimentar r : registroRepository.findByAlunoIdAndDataOrderByIdAsc(aluno.getId(), data)) {
            Secao secao = secoes.computeIfAbsent(chave(r.getRefeicao()), k -> new Secao(r.getRefeicao(), null, null, null));
            secao.itens.add(new ItemDto(r.getId(), r.getAlimentoId(), r.getNome(), r.getGramas(), r.getKcal(),
                    r.getProteina(), r.getCarboidrato(), r.getGordura()));
            secao.kcal += r.getKcal();
            total = total.mais(new CatalogoDeAlimentos.Valores(r.getKcal(), r.getProteina(), r.getCarboidrato(), r.getGordura()));
        }
        total = total.arredondado();

        List<RefeicaoDoDia> refeicoes = secoes.values().stream()
                .map(s -> new RefeicaoDoDia(s.nome, s.horario, s.plano, s.itens, Math.round(s.kcal * 10) / 10.0))
                .toList();
        int agua = aguaRepository.findByAlunoIdAndData(aluno.getId(), data).map(AguaDoDia::getMl).orElse(0);
        return new DiaDto(data, editavel, metasDoAluno.efetiva(aluno), refeicoes,
                new Totais(total.kcal(), total.proteina(), total.carboidrato(), total.gordura()), agua);
    }

    private static final class Secao {
        final String nome;
        final String horario;
        final PlanoAlimentar.RefeicaoDto plano;
        /** Horário usado só para ordenar ("" vai antes de tudo). */
        final String ordem;
        final List<ItemDto> itens = new ArrayList<>();
        double kcal;

        Secao(String nome, String horario, PlanoAlimentar.RefeicaoDto plano, String ordem) {
            this.nome = nome;
            this.horario = horario;
            this.plano = plano;
            this.ordem = ordem == null ? "" : ordem;
        }
    }

    private void salvarRegistro(Usuario aluno, LocalDate data, String refeicao, Alimento alimento, double gramas) {
        double g = Math.round(gramas * 10) / 10.0;
        CatalogoDeAlimentos.Valores v = CatalogoDeAlimentos.porcao(alimento, g);
        RegistroAlimentar registro = new RegistroAlimentar();
        registro.setAlunoId(aluno.getId());
        registro.setData(data);
        registro.setRefeicao(refeicao);
        registro.setAlimentoId(alimento.getId());
        registro.setNome(alimento.getNome());
        registro.setGramas(g);
        registro.setKcal(v.kcal());
        registro.setProteina(v.proteina());
        registro.setCarboidrato(v.carboidrato());
        registro.setGordura(v.gordura());
        registro.setCriadoEm(LocalDateTime.now(FUSO));
        registroRepository.save(registro);
    }

    private boolean cheio(Usuario aluno, LocalDate data) {
        return registroRepository.countByAlunoIdAndData(aluno.getId(), data) >= 150;
    }

    private static boolean podeEscrever(LocalDate data) {
        return conferirDia(data) == null;
    }

    /** Nulo se o aluno pode mexer neste dia; senão, a mensagem de erro. */
    private static String conferirDia(LocalDate data) {
        LocalDate hoje = hoje();
        if (data == null || data.isAfter(hoje)) return "Escolha um dia de até hoje.";
        if (data.isBefore(hoje.minusDays(DIAS_PARA_TRAS))) return "Só dá para registrar os últimos " + DIAS_PARA_TRAS + " dias.";
        return null;
    }

    private static String nomeDaRefeicao(String nome) {
        if (nome == null || nome.isBlank() || nome.trim().length() > 40) return null;
        return nome.trim();
    }

    private static String chave(String nome) {
        return nome.trim().toLowerCase(Locale.ROOT);
    }

    private static boolean mesmoNome(String a, String b) {
        return chave(a).equals(chave(b));
    }

    private static LocalDate hoje() {
        return LocalDate.now(FUSO);
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
