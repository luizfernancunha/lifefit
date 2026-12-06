package com.lifefit.config;

import com.lifefit.service.LimiteDeTentativas;
import com.lifefit.service.RegistroDeAcessos;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;

/**
 * Limite geral de pedidos à API por IP (contra robôs e excesso de pedidos): 600 por minuto, muito acima do uso
 * normal (a conversa aberta pede a cada 4 segundos). Passou, 429 com {"mensagem"} e Retry-After.
 * O login, o cadastro e as senhas têm limites próprios, bem menores (AuthApiController, ContaApiController).
 * Criado no SecurityConfig, não como @Component, para não rodar duas vezes.
 */
public class FiltroDeLimite extends OncePerRequestFilter {

    static final int PEDIDOS_POR_MINUTO = 600;

    private final LimiteDeTentativas limite;

    public FiltroDeLimite(LimiteDeTentativas limite) {
        this.limite = limite;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long espera = limite.tentar("api-ip:" + RegistroDeAcessos.ip(request), PEDIDOS_POR_MINUTO, Duration.ofMinutes(1));
        if (espera > 0) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(espera));
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"mensagem\":\"" + LimiteDeTentativas.tenteDeNovo(espera) + "\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
