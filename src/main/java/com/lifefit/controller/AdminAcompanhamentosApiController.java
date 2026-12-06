package com.lifefit.controller;

import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.RegistroDeAcessos;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * A equipe libera o encerramento de um acompanhamento antes do fim do mês pago (por exemplo, quando o profissional
 * já devolveu o valor ao aluno). Sem a liberação, só o aluno encerra enquanto o pago vale. Só ROLE_ADMIN chega aqui
 * (SecurityConfig, /api/admin/**), e cada liberação ou retirada fica nos registros de acesso.
 */
@RestController
@RequestMapping("/api/admin/acompanhamentos")
@RequiredArgsConstructor
public class AdminAcompanhamentosApiController {

    private final VinculoRepository vinculoRepository;
    private final UsuarioRepository usuarioRepository;
    private final RegistroDeAcessos registros;

    /** Só o necessário para achar o acompanhamento: os nomes, o papel e até quando vai o mês pago. */
    public record AcompanhamentoNoMesPago(Long id, String aluno, String profissional, String tipoProfissional,
                                          LocalDateTime pagoAte, LocalDateTime encerramentoLiberadoEm) {}

    /** Os acompanhamentos ativos cujo mês pago ainda não acabou, do que acaba antes para o que acaba depois. */
    @GetMapping
    public List<AcompanhamentoNoMesPago> noMesPago() {
        List<Vinculo> vinculos = vinculoRepository.findByStatusAndPagoAteAfterOrderByPagoAteAsc(
                Vinculo.Status.ATIVO, LocalDateTime.now());
        Set<Long> ids = new HashSet<>();
        vinculos.forEach(v -> {
            ids.add(v.getAlunoId());
            ids.add(v.getProfissionalId());
        });
        Map<Long, Usuario> pessoas = usuarioRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));
        return vinculos.stream().map(v -> paraDto(v, pessoas)).toList();
    }

    @PostMapping("/{id}/liberar-encerramento")
    public ResponseEntity<?> liberar(@PathVariable Long id, @AuthenticationPrincipal UserDetails admin,
                                     HttpServletRequest request) {
        Vinculo v = vinculoRepository.findById(id).orElse(null);
        if (v == null) return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        // Na precisão do banco (microssegundos), para a resposta mostrar o mesmo horário que fica gravado.
        LocalDateTime agora = LocalDateTime.now().truncatedTo(ChronoUnit.MICROS);
        if (v.getStatus() != Vinculo.Status.ATIVO || v.getPagoAte() == null || !agora.isBefore(v.getPagoAte())) {
            return erro(HttpStatus.CONFLICT, "Este acompanhamento não está no mês pago: não há o que liberar.");
        }
        if (v.getEncerramentoLiberadoEm() == null) {
            v.setEncerramentoLiberadoEm(agora);
            vinculoRepository.save(v);
            registros.registrar(idDe(admin), RegistroDeAcessos.ENCERRAMENTO_LIBERADO, request, "acompanhamento " + v.getId());
        }
        return ResponseEntity.ok(paraDto(v, pessoasDe(v)));
    }

    @PostMapping("/{id}/retirar-liberacao")
    public ResponseEntity<?> retirar(@PathVariable Long id, @AuthenticationPrincipal UserDetails admin,
                                     HttpServletRequest request) {
        Vinculo v = vinculoRepository.findById(id).orElse(null);
        if (v == null) return erro(HttpStatus.NOT_FOUND, "Acompanhamento não encontrado.");
        if (v.getStatus() != Vinculo.Status.ATIVO) {
            return erro(HttpStatus.CONFLICT, "Este acompanhamento já foi encerrado.");
        }
        if (v.getEncerramentoLiberadoEm() != null) {
            v.setEncerramentoLiberadoEm(null);
            vinculoRepository.save(v);
            registros.registrar(idDe(admin), RegistroDeAcessos.LIBERACAO_RETIRADA, request, "acompanhamento " + v.getId());
        }
        return ResponseEntity.ok(paraDto(v, pessoasDe(v)));
    }

    private Map<Long, Usuario> pessoasDe(Vinculo v) {
        return usuarioRepository.findAllById(List.of(v.getAlunoId(), v.getProfissionalId())).stream()
                .collect(Collectors.toMap(Usuario::getId, Function.identity()));
    }

    private static AcompanhamentoNoMesPago paraDto(Vinculo v, Map<Long, Usuario> pessoas) {
        return new AcompanhamentoNoMesPago(v.getId(), nome(pessoas, v.getAlunoId()), nome(pessoas, v.getProfissionalId()),
                v.getTipoProfissional(), v.getPagoAte(), v.getEncerramentoLiberadoEm());
    }

    private static String nome(Map<Long, Usuario> pessoas, Long id) {
        Usuario u = pessoas.get(id);
        return u == null ? "conta apagada" : u.getNome();
    }

    private Long idDe(UserDetails admin) {
        return usuarioRepository.findByEmail(admin.getUsername()).map(Usuario::getId).orElse(null);
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
