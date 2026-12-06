package com.lifefit.controller;

import com.lifefit.model.Medida;
import com.lifefit.model.MetaDieta;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.MedidaRepository;
import com.lifefit.repository.MetaDietaRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.MetasDoAluno;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Map;
import java.util.Objects;

/**
 * Dados que o app usa para calcular a meta (o aluno preenche) e a meta própria que o nutricionista
 * com acompanhamento ATIVO pode definir no lugar da calculada.
 */
@RestController
@RequiredArgsConstructor
public class MetasApiController {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final MetaDietaRepository metaRepository;
    private final MedidaRepository medidaRepository;
    private final MetasDoAluno metasDoAluno;

    public record PerfilDto(String sexo, Integer idade, Integer alturaCm, Double peso, String nivelAtividade, String objetivo) {
        static PerfilDto de(Usuario u) {
            return new PerfilDto(u.getSexo(), u.getIdade(), u.getAlturaCm(), u.getPeso(), u.getNivelAtividade(), u.getObjetivo());
        }
    }

    public record MetaRequest(Integer kcal, Integer proteina, Integer carboidrato, Integer gordura, Integer aguaMl) {}

    /** `calculada` é nula quando faltam dados do aluno. */
    public record MetasDto(MetasDoAluno.MetaDto atual, MetasDoAluno.Calculada calculada, PerfilDto perfil) {}

    // ----- Aluno -----

    @GetMapping("/api/dieta/perfil")
    public ResponseEntity<?> meuPerfil(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno tem esses dados.");
        return ResponseEntity.ok(PerfilDto.de(eu));
    }

    /** O peso informado aqui também entra na Evolução, como registro de hoje. */
    @PutMapping("/api/dieta/perfil")
    public ResponseEntity<?> salvarPerfil(@RequestBody PerfilDto dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno tem esses dados.");
        if (dados == null || !("M".equals(dados.sexo()) || "F".equals(dados.sexo()))) {
            return erro(HttpStatus.BAD_REQUEST, "Escolha o sexo usado no cálculo.");
        }
        if (dados.idade() == null || dados.idade() < 14 || dados.idade() > 100) {
            return erro(HttpStatus.BAD_REQUEST, "Informe a idade, de 14 a 100 anos.");
        }
        if (dados.alturaCm() == null || dados.alturaCm() < 120 || dados.alturaCm() > 230) {
            return erro(HttpStatus.BAD_REQUEST, "Informe a altura em cm, de 120 a 230.");
        }
        if (dados.peso() == null || dados.peso() < 20 || dados.peso() > 400) {
            return erro(HttpStatus.BAD_REQUEST, "Informe o peso em kg, de 20 a 400.");
        }
        if (dados.nivelAtividade() == null || !MetasDoAluno.NIVEIS.contains(dados.nivelAtividade())) {
            return erro(HttpStatus.BAD_REQUEST, "Escolha o nível de atividade.");
        }
        if (dados.objetivo() == null || !MetasDoAluno.OBJETIVOS.contains(dados.objetivo())) {
            return erro(HttpStatus.BAD_REQUEST, "Escolha o objetivo.");
        }

        double peso = Math.round(dados.peso() * 10) / 10.0;
        if (!Objects.equals(eu.getPeso(), peso)) {
            LocalDate hoje = LocalDate.now(FUSO);
            Medida medida = medidaRepository.findByAlunoIdAndData(eu.getId(), hoje).orElseGet(Medida::new);
            medida.setAlunoId(eu.getId());
            medida.setData(hoje);
            medida.setPeso(peso);
            medidaRepository.save(medida);
        }
        eu.setSexo(dados.sexo());
        eu.setIdade(dados.idade());
        eu.setAlturaCm(dados.alturaCm());
        eu.setPeso(peso);
        eu.setNivelAtividade(dados.nivelAtividade());
        eu.setObjetivo(dados.objetivo());
        usuarioRepository.save(eu);
        return ResponseEntity.ok(PerfilDto.de(eu));
    }

    // ----- Nutricionista -----

    @GetMapping("/api/alunos/{alunoId}/metas")
    public ResponseEntity<?> metas(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario aluno = alunoAtendido(logado(userDetails), alunoId);
        if (aluno == null) return naoEhSeuAluno();
        return ResponseEntity.ok(metasDe(aluno));
    }

    @PutMapping("/api/alunos/{alunoId}/metas")
    public ResponseEntity<?> definir(@PathVariable Long alunoId, @RequestBody MetaRequest dados,
                                     @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Usuario aluno = alunoAtendido(eu, alunoId);
        if (aluno == null) return naoEhSeuAluno();
        if (dados == null || foraDe(dados.kcal(), 800, 6000)) return erro(HttpStatus.BAD_REQUEST, "Calorias por dia: de 800 a 6000 kcal.");
        if (foraDe(dados.proteina(), 0, 400)) return erro(HttpStatus.BAD_REQUEST, "Proteína por dia: de 0 a 400 g.");
        if (foraDe(dados.carboidrato(), 0, 1000)) return erro(HttpStatus.BAD_REQUEST, "Carboidrato por dia: de 0 a 1000 g.");
        if (foraDe(dados.gordura(), 0, 300)) return erro(HttpStatus.BAD_REQUEST, "Gordura por dia: de 0 a 300 g.");
        if (foraDe(dados.aguaMl(), 500, 8000)) return erro(HttpStatus.BAD_REQUEST, "Água por dia: de 500 a 8000 ml.");

        MetaDieta meta = metaRepository.findByAlunoId(alunoId).orElseGet(MetaDieta::new);
        meta.setAlunoId(alunoId);
        meta.setNutricionistaId(eu.getId());
        meta.setKcal(dados.kcal());
        meta.setProteina(dados.proteina());
        meta.setCarboidrato(dados.carboidrato());
        meta.setGordura(dados.gordura());
        meta.setAguaMl(dados.aguaMl());
        meta.setAtualizadaEm(LocalDateTime.now(FUSO));
        metaRepository.save(meta);
        return ResponseEntity.ok(metasDe(aluno));
    }

    /** Volta a valer a meta calculada pelos dados do aluno. */
    @DeleteMapping("/api/alunos/{alunoId}/metas")
    public ResponseEntity<?> voltarParaCalculada(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario aluno = alunoAtendido(logado(userDetails), alunoId);
        if (aluno == null) return naoEhSeuAluno();
        metaRepository.findByAlunoId(alunoId).ifPresent(metaRepository::delete);
        return ResponseEntity.ok(metasDe(aluno));
    }

    private MetasDto metasDe(Usuario aluno) {
        return new MetasDto(metasDoAluno.efetiva(aluno), metasDoAluno.calculada(aluno).orElse(null), PerfilDto.de(aluno));
    }

    /** O aluno, se quem pede é nutricionista APROVADO com acompanhamento ATIVO com ele; senão nulo. */
    private Usuario alunoAtendido(Usuario eu, Long alunoId) {
        boolean atende = "nutricionista".equals(eu.getTipo()) && eu.ehProfissionalAprovado()
                && vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(alunoId, eu.getId(), Vinculo.Status.ATIVO);
        return atende ? usuarioRepository.findById(alunoId).orElse(null) : null;
    }

    private static boolean foraDe(Integer valor, int minimo, int maximo) {
        return valor == null || valor < minimo || valor > maximo;
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> naoEhSeuAluno() {
        return erro(HttpStatus.FORBIDDEN, "Você só mexe nas metas de alunos com acompanhamento ativo com você.");
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
