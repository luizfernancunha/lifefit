package com.lifefit.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contato da equipe do Life Fit, para quem está logado (hoje, o profissional em análise ou recusado).
 * Vem da configuração (lifefit.contato.*), nunca do código do front. O que não foi configurado, ou foi
 * configurado errado, sai como null, e a tela não promete esse contato.
 */
@RestController
public class ContatoApiController {

    /** email: endereço completo. whatsapp: só dígitos, com o código do país (ex.: 5511999998888). */
    public record Contato(String email, String whatsapp) {}

    private final Contato contato;

    public ContatoApiController(@Value("${lifefit.contato.email:}") String email,
                                @Value("${lifefit.contato.whatsapp:}") String whatsapp) {
        this.contato = new Contato(email(email), whatsapp(whatsapp));
    }

    @GetMapping("/api/contato")
    public Contato ver() {
        return contato;
    }

    static String email(String valor) {
        String limpo = valor == null ? "" : valor.trim();
        return limpo.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+") ? limpo : null;
    }

    /** Aceita o número escrito de qualquer jeito. Com 10 ou 11 dígitos (DDD + número), põe o 55 do Brasil. */
    static String whatsapp(String valor) {
        String digitos = valor == null ? "" : valor.replaceAll("\\D", "");
        if (digitos.length() == 10 || digitos.length() == 11) digitos = "55" + digitos;
        return digitos.length() >= 12 && digitos.length() <= 15 ? digitos : null;
    }
}
