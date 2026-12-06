package com.lifefit.controller;

import com.lifefit.model.Medida;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.MedidaRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

/**
 * Evolução do aluno: peso e medidas ao longo do tempo. O aluno registra e apaga os seus;
 * treinador e nutricionista com acompanhamento ATIVO só leem.
 */
@RestController
@RequiredArgsConstructor
public class EvolucaoApiController {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final MedidaRepository medidaRepository;

    public record MedidaDto(Long id, LocalDate data, Double peso, Double cintura, Double quadril, Double braco, Double coxa) {}

    @GetMapping("/api/evolucao")
    public List<MedidaDto> minhas(@AuthenticationPrincipal UserDetails userDetails) {
        return medidasDe(logado(userDetails).getId());
    }

    /** Registra o dia; se já houver registro na mesma data, ele é substituído. */
    @PostMapping("/api/evolucao")
    public ResponseEntity<?> registrar(@RequestBody MedidaDto dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return erro(HttpStatus.FORBIDDEN, "Só o aluno registra a própria evolução.");

        LocalDate hoje = LocalDate.now(FUSO);
        if (dados.data() == null || dados.data().isAfter(hoje) || dados.data().isBefore(hoje.minusYears(10))) {
            return erro(HttpStatus.BAD_REQUEST, "Escolha uma data de até hoje.");
        }
        if (dados.peso() == null || dados.peso() < 20 || dados.peso() > 400) {
            return erro(HttpStatus.BAD_REQUEST, "Informe o peso em kg, entre 20 e 400.");
        }
        for (Double cm : new Double[]{dados.cintura(), dados.quadril(), dados.braco(), dados.coxa()}) {
            if (cm != null && (cm < 10 || cm > 300)) {
                return erro(HttpStatus.BAD_REQUEST, "As medidas vão em cm, entre 10 e 300.");
            }
        }

        Medida medida = medidaRepository.findByAlunoIdAndData(eu.getId(), dados.data()).orElseGet(Medida::new);
        medida.setAlunoId(eu.getId());
        medida.setData(dados.data());
        medida.setPeso(umaCasa(dados.peso()));
        medida.setCintura(umaCasa(dados.cintura()));
        medida.setQuadril(umaCasa(dados.quadril()));
        medida.setBraco(umaCasa(dados.braco()));
        medida.setCoxa(umaCasa(dados.coxa()));
        medidaRepository.save(medida);
        atualizarPesoAtual(eu);
        return ResponseEntity.status(HttpStatus.CREATED).body(medidasDe(eu.getId()));
    }

    @DeleteMapping("/api/evolucao/{id}")
    public ResponseEntity<?> apagar(@PathVariable Long id, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Medida medida = medidaRepository.findById(id).orElse(null);
        if (medida == null || !medida.getAlunoId().equals(eu.getId())) {
            return erro(HttpStatus.NOT_FOUND, "Registro não encontrado.");
        }
        medidaRepository.delete(medida);
        atualizarPesoAtual(eu);
        return ResponseEntity.ok(medidasDe(eu.getId()));
    }

    /** Treinador ou nutricionista acompanhando o aluno. */
    @GetMapping("/api/alunos/{alunoId}/evolucao")
    public ResponseEntity<?> doAluno(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        if (!atende(logado(userDetails), alunoId)) {
            return erro(HttpStatus.FORBIDDEN, "Você só vê a evolução de alunos com acompanhamento ativo com você.");
        }
        return ResponseEntity.ok(medidasDe(alunoId));
    }

    /**
     * O que o profissional vê de "Meus dados" na tela do aluno: idade, altura, peso, nível de atividade e objetivo,
     * nulos no que o aluno não preencheu. O sexo fica de fora: só o nutricionista vê, na meta (MetasApiController).
     */
    public record DadosDto(Integer idade, Integer alturaCm, Double peso, String nivelAtividade, String objetivo) {}

    /** Treinador ou nutricionista acompanhando o aluno. */
    @GetMapping("/api/alunos/{alunoId}/dados")
    public ResponseEntity<?> dadosDoAluno(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        if (!atende(logado(userDetails), alunoId)) {
            return erro(HttpStatus.FORBIDDEN, "Você só vê os dados de alunos com acompanhamento ativo com você.");
        }
        return usuarioRepository.findById(alunoId)
                .<ResponseEntity<?>>map(a -> ResponseEntity.ok(
                        new DadosDto(a.getIdade(), a.getAlturaCm(), umaCasa(a.getPeso()), a.getNivelAtividade(), a.getObjetivo())))
                .orElseGet(() -> erro(HttpStatus.NOT_FOUND, "Aluno não encontrado."));
    }

    /** Treinador ou nutricionista APROVADO (recusado depois perde o acesso) com acompanhamento ATIVO com o aluno. */
    private boolean atende(Usuario eu, Long alunoId) {
        return eu.ehProfissionalAprovado()
                && vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(alunoId, eu.getId(), Vinculo.Status.ATIVO);
    }

    /** O peso do cadastro (usado pelo IMC do front antigo) acompanha o registro mais recente. */
    private void atualizarPesoAtual(Usuario eu) {
        List<Medida> todas = medidaRepository.findByAlunoIdOrderByDataAsc(eu.getId());
        if (todas.isEmpty()) return;
        eu.setPeso(todas.get(todas.size() - 1).getPeso());
        usuarioRepository.save(eu);
    }

    private List<MedidaDto> medidasDe(Long alunoId) {
        return medidaRepository.findByAlunoIdOrderByDataAsc(alunoId).stream()
                .map(m -> new MedidaDto(m.getId(), m.getData(), m.getPeso(), m.getCintura(), m.getQuadril(), m.getBraco(), m.getCoxa()))
                .toList();
    }

    private static Double umaCasa(Double valor) {
        return valor == null ? null : Math.round(valor * 10) / 10.0;
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
