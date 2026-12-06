package com.lifefit.controller;

import com.lifefit.model.Exercicio;
import com.lifefit.model.Ficha;
import com.lifefit.model.FichaSerie;
import com.lifefit.model.SerieRealizada;
import com.lifefit.model.TreinoRealizado;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.ExercicioRepository;
import com.lifefit.repository.FichaExercicioRepository;
import com.lifefit.repository.FichaRepository;
import com.lifefit.repository.SerieRealizadaRepository;
import com.lifefit.repository.TreinoRealizadoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.FichasDeTreino;
import com.lifefit.service.FichasDeTreino.FichaDto;
import com.lifefit.service.FichasDeTreino.FichaRequest;
import com.lifefit.service.FichasDeTreino.SerieDto;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Treino em fichas. O treinador monta as fichas dos seus alunos ativos; o aluno também monta as dele (ou pede uma
 * sugestão ao gerador do app, em GeradorApiController). O aluno abre um treino a partir de qualquer ficha sua,
 * marca cada série (carga e repetições que fez de verdade) e conclui.
 * Toda rota do treinador confere o vínculo ATIVO com o aluno; toda rota do aluno só enxerga o que é dele.
 * Ficha de treinador só o treinador muda; ficha do aluno (ou do app) só o aluno.
 */
@RestController
@RequiredArgsConstructor
public class TreinoApiController {

    /** Séries de um exercício num treino: as da ficha mais as que o aluno acrescentar na hora. */
    private static final int MAX_SERIES_NO_TREINO = 30;

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final ExercicioRepository exercicioRepository;
    private final FichaRepository fichaRepository;
    private final FichaExercicioRepository fichaExercicioRepository;
    private final TreinoRealizadoRepository treinoRepository;
    private final SerieRealizadaRepository serieRepository;
    private final FichasDeTreino fichas;

    // ---------- formatos de entrada e saída ----------

    /** Marca a série `numero` do exercício (1, 2, 3...). Marcar de novo a mesma série troca os valores. */
    public record SerieRequest(Long exercicioId, Integer numero, String tipo, Double carga, Integer repeticoes) {}

    /** `aparelho`: o desenho que a tela mostra (nulo se não houver). */
    public record ExercicioDto(Long id, String nome, String categoria, String medida, String aparelho) {}
    public record TreinoDto(Long id, Long fichaId, String fichaNome, LocalDateTime iniciadoEm,
                            LocalDateTime concluidoEm, List<SerieDto> series) {}

    // ---------- catálogo ----------

    @GetMapping("/api/exercicios")
    public List<ExercicioDto> exercicios() {
        return exercicioRepository.findAllByOrderByCategoriaAscNomeAsc().stream()
                .map(e -> new ExercicioDto(e.getId(), e.getNome(), e.getCategoria(), FichasDeTreino.medidaDe(e), e.getAparelho()))
                .toList();
    }

    // ---------- treinador ----------

    /** Todas as fichas do aluno: as do treinador, que ele muda, e as do próprio aluno, que ele só vê. */
    @GetMapping("/api/alunos/{alunoId}/fichas")
    public ResponseEntity<?> fichasDoAluno(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        if (!treinaEste(logado(userDetails), alunoId)) return naoEhSeuAluno();
        return ResponseEntity.ok(fichas.montar(alunoId));
    }

    @GetMapping("/api/alunos/{alunoId}/treinos")
    public ResponseEntity<?> treinosDoAluno(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        if (!treinaEste(logado(userDetails), alunoId)) return naoEhSeuAluno();
        return ResponseEntity.ok(historicoDe(alunoId));
    }

    @PostMapping("/api/alunos/{alunoId}/fichas")
    public ResponseEntity<?> criarFicha(@PathVariable Long alunoId, @RequestBody(required = false) FichaRequest dados,
                                        @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!treinaEste(eu, alunoId)) return naoEhSeuAluno();
        String problema = fichas.validar(dados);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        // As fichas de um treinador anterior saem quando o treinador novo monta a dele (FichasDeTreino).
        fichas.apagarDeOutrosTreinadores(alunoId, eu.getId());
        return criar(alunoId, eu.getId(), Ficha.DO_TREINADOR, dados,
                "Este aluno já tem " + FichasDeTreino.MAX_FICHAS + " fichas montadas por treinador. Apague uma antes de criar outra.");
    }

    // ---------- aluno ----------

    @GetMapping("/api/treino/fichas")
    public List<FichaDto> minhasFichas(@AuthenticationPrincipal UserDetails userDetails) {
        return fichas.montar(logado(userDetails).getId());
    }

    /** O aluno monta uma ficha dele, com ou sem treinador. */
    @PostMapping("/api/treino/fichas")
    public ResponseEntity<?> criarMinhaFicha(@RequestBody(required = false) FichaRequest dados,
                                             @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno monta as próprias fichas.");
        return criar(eu.getId(), null, Ficha.DO_ALUNO, dados,
                "Você já tem " + FichasDeTreino.MAX_FICHAS + " fichas suas. Apague uma antes de criar outra.");
    }

    /** O treino aberto do aluno, ou 204 se não há nenhum. */
    @GetMapping("/api/treino/andamento")
    public ResponseEntity<?> andamento(@AuthenticationPrincipal UserDetails userDetails) {
        return treinoRepository.findFirstByAlunoIdAndConcluidoEmIsNull(logado(userDetails).getId())
                .<ResponseEntity<?>>map(t -> ResponseEntity.ok(paraDto(t)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/api/treino/historico")
    public List<TreinoDto> historico(@AuthenticationPrincipal UserDetails userDetails) {
        return historicoDe(logado(userDetails).getId());
    }

    @PostMapping("/api/treino/fichas/{fichaId}/iniciar")
    public ResponseEntity<?> iniciar(@PathVariable Long fichaId, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Optional<Ficha> ficha = fichaRepository.findById(fichaId).filter(f -> f.getAlunoId().equals(eu.getId()));
        if (ficha.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Ficha não encontrada.");
        if (treinoRepository.findFirstByAlunoIdAndConcluidoEmIsNull(eu.getId()).isPresent()) {
            return erro(HttpStatus.CONFLICT, "Você já tem um treino em andamento. Conclua ou descarte antes de começar outro.");
        }
        TreinoRealizado treino = new TreinoRealizado();
        treino.setAlunoId(eu.getId());
        treino.setFichaId(fichaId);
        treino.setFichaNome(ficha.get().getNome());
        treino.setIniciadoEm(LocalDateTime.now());
        treinoRepository.save(treino);
        return ResponseEntity.status(HttpStatus.CREATED).body(paraDto(treino));
    }

    /** Marca uma série (201) ou troca os valores de uma já marcada (200). */
    @PostMapping("/api/treino/{id}/series")
    @Transactional
    public ResponseEntity<?> registrarSerie(@PathVariable Long id, @RequestBody(required = false) SerieRequest dados,
                                            @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Optional<TreinoRealizado> achado = treinoAberto(id, eu);
        if (achado.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Treino em andamento não encontrado.");
        TreinoRealizado treino = achado.get();

        if (dados == null || dados.exercicioId() == null) return erro(HttpStatus.BAD_REQUEST, "Informe o exercício.");
        boolean naFicha = fichaExercicioRepository.findByFichaIdOrderByOrdemAsc(treino.getFichaId()).stream()
                .anyMatch(item -> item.getExercicioId().equals(dados.exercicioId()));
        Optional<Exercicio> exercicio = exercicioRepository.findById(dados.exercicioId());
        if (!naFicha || exercicio.isEmpty()) return erro(HttpStatus.BAD_REQUEST, "Este exercício não está na ficha.");
        if (dados.numero() == null || dados.numero() < 1 || dados.numero() > MAX_SERIES_NO_TREINO) {
            return erro(HttpStatus.BAD_REQUEST, "Um exercício pode ter até " + MAX_SERIES_NO_TREINO + " séries no treino.");
        }
        if (dados.tipo() != null && !FichaSerie.TIPOS.contains(dados.tipo())) return erro(HttpStatus.BAD_REQUEST, "Tipo de série desconhecido.");
        String limite = FichasDeTreino.limiteDaSerie(exercicio.get(), dados.repeticoes());
        if (limite != null) return erro(HttpStatus.BAD_REQUEST, limite);
        double carga = dados.carga() == null ? 0 : dados.carga();
        if (carga < 0 || carga > 1000) return erro(HttpStatus.BAD_REQUEST, "A carga vai de 0 a 1000 kg.");

        SerieRealizada serie = serieRepository.findByTreinoIdAndExercicioIdAndNumero(id, dados.exercicioId(), dados.numero())
                .orElseGet(SerieRealizada::new);
        boolean nova = serie.getId() == null;
        serie.setTreinoId(id);
        serie.setAlunoId(eu.getId());
        serie.setExercicioId(dados.exercicioId());
        serie.setNumero(dados.numero());
        serie.setTipo(dados.tipo() == null ? FichaSerie.NORMAL : dados.tipo());
        serie.setCarga(carga);
        serie.setRepeticoes(dados.repeticoes());
        serie.setFeitaEm(LocalDateTime.now());
        serieRepository.save(serie);
        return ResponseEntity.status(nova ? HttpStatus.CREATED : HttpStatus.OK).body(paraDto(treino));
    }

    /** Desmarca uma série do treino em andamento. */
    @DeleteMapping("/api/treino/{id}/series/{serieId}")
    public ResponseEntity<?> desmarcarSerie(@PathVariable Long id, @PathVariable Long serieId,
                                            @AuthenticationPrincipal UserDetails userDetails) {
        Optional<TreinoRealizado> achado = treinoAberto(id, logado(userDetails));
        if (achado.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Treino em andamento não encontrado.");
        Optional<SerieRealizada> serie = serieRepository.findById(serieId).filter(s -> id.equals(s.getTreinoId()));
        if (serie.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Série não encontrada.");
        serieRepository.delete(serie.get());
        return ResponseEntity.ok(paraDto(achado.get()));
    }

    @PostMapping("/api/treino/{id}/concluir")
    public ResponseEntity<?> concluir(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Optional<TreinoRealizado> achado = treinoAberto(id, logado(userDetails));
        if (achado.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Treino em andamento não encontrado.");
        if (serieRepository.findByTreinoIdOrderByIdAsc(id).isEmpty()) {
            return erro(HttpStatus.CONFLICT, "Marque ao menos uma série antes de concluir, ou descarte o treino.");
        }
        TreinoRealizado treino = achado.get();
        treino.setConcluidoEm(LocalDateTime.now());
        treinoRepository.save(treino);
        return ResponseEntity.ok(paraDto(treino));
    }

    /** Descarta um treino em andamento, com as séries já registradas nele. */
    @DeleteMapping("/api/treino/{id}")
    @Transactional
    public ResponseEntity<?> descartar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Optional<TreinoRealizado> achado = treinoAberto(id, logado(userDetails));
        if (achado.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Treino em andamento não encontrado.");
        serieRepository.deleteByTreinoId(id);
        treinoRepository.delete(achado.get());
        return ResponseEntity.noContent().build();
    }

    // ---------- os dois: mudar e apagar ----------

    @PutMapping("/api/fichas/{id}")
    public ResponseEntity<?> salvarFicha(@PathVariable Long id, @RequestBody(required = false) FichaRequest dados,
                                         @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Optional<Ficha> achada = fichaRepository.findById(id);
        ResponseEntity<?> recusa = recusaParaMudar(achada, eu, false);
        if (recusa != null) return recusa;
        String problema = fichas.validar(dados);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);

        Ficha ficha = achada.get();
        // A sugestão do app que o aluno mudou passa a ser dele.
        if (Ficha.DO_APP.equals(ficha.getOrigem())) ficha.setOrigem(Ficha.DO_ALUNO);
        // A ficha de um treinador anterior que o treinador novo muda passa a ser dele, e não sai com as outras.
        if (Ficha.DO_TREINADOR.equals(ficha.getOrigem())) ficha.setTreinadorId(eu.getId());
        fichas.trocarConteudo(ficha, dados);
        return ResponseEntity.ok(fichas.montar(List.of(ficha), ficha.getAlunoId()).get(0));
    }

    /**
     * Apaga a ficha e o treino em andamento nela. Treinos concluídos ficam no histórico do aluno. O aluno também
     * apaga a ficha de um treinador que não o acompanha mais (mas não muda).
     */
    @DeleteMapping("/api/fichas/{id}")
    public ResponseEntity<?> apagarFicha(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Optional<Ficha> achada = fichaRepository.findById(id);
        ResponseEntity<?> recusa = recusaParaMudar(achada, logado(userDetails), true);
        if (recusa != null) return recusa;
        fichas.apagar(achada.get());
        return ResponseEntity.noContent().build();
    }

    // ---------- apoio ----------

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    /**
     * Só o treinador APROVADO com acompanhamento ATIVO mexe no treino do aluno. A aprovação conta aqui também: o
     * treinador que a equipe recusa depois (CREF falso, por exemplo) perde o acesso na hora, mesmo com vínculo ativo.
     */
    private boolean treinaEste(Usuario eu, Long alunoId) {
        return "treinador".equals(eu.getTipo()) && eu.ehProfissionalAprovado()
                && vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(alunoId, eu.getId(), Vinculo.Status.ATIVO);
    }

    /**
     * Por que esta pessoa não pode mudar (ou, com `apagar`, apagar) esta ficha, ou null se pode. O aluno muda as dele
     * e as do app, e apaga também as de um treinador que não o acompanha mais; o treinador muda as de treinador dos
     * alunos ativos dele (também as que outro treinador montou antes).
     */
    private ResponseEntity<?> recusaParaMudar(Optional<Ficha> achada, Usuario eu, boolean apagar) {
        if ("aluno".equals(eu.getTipo())) {
            Optional<Ficha> minha = achada.filter(f -> f.getAlunoId().equals(eu.getId()));
            if (minha.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Ficha não encontrada.");
            if (apagar && fichas.deTreinadorAnterior(minha.get())) return null;
            if (!minha.get().doProprioAluno()) {
                return erro(HttpStatus.FORBIDDEN, "Esta ficha foi montada pelo treinador: só o treinador pode mudar.");
            }
            return null;
        }
        if (achada.isEmpty()) return erro(HttpStatus.NOT_FOUND, "Ficha não encontrada.");
        if (!treinaEste(eu, achada.get().getAlunoId())) return naoEhSeuAluno();
        if (achada.get().doProprioAluno()) return erro(HttpStatus.FORBIDDEN, "Esta ficha é do próprio aluno: só o aluno pode mudar.");
        return null;
    }

    private ResponseEntity<?> criar(Long alunoId, Long treinadorId, String origem, FichaRequest dados, String cheio) {
        String problema = fichas.validar(dados);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        if (fichas.doGrupo(alunoId, origem).size() >= FichasDeTreino.MAX_FICHAS) return erro(HttpStatus.CONFLICT, cheio);
        Ficha ficha = fichas.criar(alunoId, treinadorId, origem, dados);
        return ResponseEntity.status(HttpStatus.CREATED).body(fichas.montar(List.of(ficha), alunoId).get(0));
    }

    private Optional<TreinoRealizado> treinoAberto(Long id, Usuario eu) {
        return treinoRepository.findById(id)
                .filter(t -> t.getAlunoId().equals(eu.getId()) && t.getConcluidoEm() == null);
    }

    private List<TreinoDto> historicoDe(Long alunoId) {
        List<TreinoRealizado> treinos = treinoRepository.findTop30ByAlunoIdAndConcluidoEmIsNotNullOrderByConcluidoEmDesc(alunoId);
        if (treinos.isEmpty()) return List.of();
        Map<Long, List<SerieDto>> series = serieRepository.findByTreinoIdInOrderByIdAsc(treinos.stream().map(TreinoRealizado::getId).toList())
                .stream().collect(Collectors.groupingBy(SerieRealizada::getTreinoId,
                        Collectors.mapping(FichasDeTreino::paraDto, Collectors.toList())));
        return treinos.stream()
                .map(t -> new TreinoDto(t.getId(), t.getFichaId(), t.getFichaNome(), t.getIniciadoEm(), t.getConcluidoEm(),
                        series.getOrDefault(t.getId(), List.of())))
                .toList();
    }

    private TreinoDto paraDto(TreinoRealizado t) {
        List<SerieDto> series = serieRepository.findByTreinoIdOrderByIdAsc(t.getId()).stream().map(FichasDeTreino::paraDto).toList();
        return new TreinoDto(t.getId(), t.getFichaId(), t.getFichaNome(), t.getIniciadoEm(), t.getConcluidoEm(), series);
    }

    private static ResponseEntity<Map<String, String>> naoEhSeuAluno() {
        return erro(HttpStatus.FORBIDDEN, "Você só mexe no treino de alunos com acompanhamento ativo com você.");
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
