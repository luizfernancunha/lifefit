package com.lifefit.controller;

import com.lifefit.service.RegistroDeAcessos;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

/** Aprovação de profissionais. Só ROLE_ADMIN chega aqui (SecurityConfig, /api/admin/**). */
@RestController
@RequestMapping("/api/admin/profissionais")
@RequiredArgsConstructor
public class AdminApiController {

    private static final Set<String> SITUACOES = Set.of("PENDENTE", "APROVADO", "RECUSADO");

    private final UsuarioRepository usuarioRepository;
    private final RegistroDeAcessos registros;

    /** emailConfirmado: a pessoa provou que o email é dela (link do email ou Google). */
    public record ProfissionalParaAprovar(Long id, String nome, String email, String tipo,
                                          String registroProfissional, String aprovacao, boolean emailConfirmado) {}

    @GetMapping
    public ResponseEntity<?> listar(@RequestParam(defaultValue = "PENDENTE") String situacao) {
        if (!SITUACOES.contains(situacao)) return erro(HttpStatus.BAD_REQUEST, "Situação inválida.");
        List<ProfissionalParaAprovar> lista = usuarioRepository
                .findByTipoInOrderByNomeAsc(List.of("treinador", "nutricionista")).stream()
                .filter(u -> situacao.equals(u.getAprovacao()))
                .map(AdminApiController::paraDto)
                .toList();
        return ResponseEntity.ok(lista);
    }

    @PostMapping("/{id}/aprovar")
    public ResponseEntity<?> aprovar(@PathVariable Long id, @AuthenticationPrincipal UserDetails admin, HttpServletRequest request) {
        return decidir(id, "APROVADO", admin, request);
    }

    @PostMapping("/{id}/recusar")
    public ResponseEntity<?> recusar(@PathVariable Long id, @AuthenticationPrincipal UserDetails admin, HttpServletRequest request) {
        return decidir(id, "RECUSADO", admin, request);
    }

    /** Quem aprovou ou recusou fica nos registros de acesso (privilégio de admin deixa rastro). */
    private ResponseEntity<?> decidir(Long id, String situacao, UserDetails admin, HttpServletRequest request) {
        Usuario u = usuarioRepository.findById(id).filter(Usuario::ehProfissional).orElse(null);
        if (u == null) return erro(HttpStatus.NOT_FOUND, "Profissional não encontrado.");
        u.setAprovacao(situacao);
        usuarioRepository.save(u);
        Long adminId = usuarioRepository.findByEmail(admin.getUsername()).map(Usuario::getId).orElse(null);
        registros.registrar(adminId, "APROVADO".equals(situacao) ? RegistroDeAcessos.PROFISSIONAL_APROVADO
                : RegistroDeAcessos.PROFISSIONAL_RECUSADO, request, "profissional " + u.getId());
        return ResponseEntity.ok(paraDto(u));
    }

    private static ProfissionalParaAprovar paraDto(Usuario u) {
        return new ProfissionalParaAprovar(u.getId(), u.getNome(), u.getEmail(), u.getTipo(),
                u.getRegistroProfissional(), u.getAprovacao(), u.emailConfirmado());
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
