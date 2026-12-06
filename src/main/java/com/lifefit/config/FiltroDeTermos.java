package com.lifefit.config;

import com.lifefit.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

/**
 * Quem está logado mas não aceitou os termos em vigor (Usuario.termosPendentes) só usa o que a tela de aceite
 * precisa: sessão (entrar, sair, quem sou eu, CSRF), aceitar, apagar a conta e o que é público. O resto da API
 * responde 403 com o header X-Termos-Pendentes, e o front mostra a tela de aceite.
 * Criado no SecurityConfig, não como @Component, para o Spring Boot não registrá-lo de novo fora da segurança.
 */
public class FiltroDeTermos extends OncePerRequestFilter {

    public static final String HEADER = "X-Termos-Pendentes";

    private static final Set<String> LIBERADOS = Set.of("/api/conta/aceite", "/api/conta/apagar", "/api/conta/exportar", "/api/legal");

    private final UsuarioRepository usuarioRepository;

    public FiltroDeTermos(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String caminho = request.getRequestURI();
        return !caminho.startsWith("/api/")
                || caminho.startsWith("/api/auth/")
                || caminho.equals("/api/profissionais")
                || caminho.startsWith("/api/profissionais/")
                || LIBERADOS.contains(caminho);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication login = SecurityContextHolder.getContext().getAuthentication();
        boolean logado = login != null && login.isAuthenticated() && !(login instanceof AnonymousAuthenticationToken);
        if (logado && usuarioRepository.findByEmail(login.getName()).map(u -> u.termosPendentes()).orElse(false)) {
            response.setStatus(HttpStatus.FORBIDDEN.value());
            response.setHeader(HEADER, "true");
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"mensagem\":\"Aceite os Termos de uso e a Política de privacidade para continuar.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
