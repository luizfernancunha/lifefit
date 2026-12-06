package com.lifefit.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * O que a Política de privacidade e os Termos de uso tiram da configuração, para qualquer visitante (sem login):
 * quem responde pelos dados (o "controlador", na LGPD), o endereço e o email da equipe (a identificação do
 * fornecedor que o Decreto 7.962/2013 pede no site). Vem de lifefit.controlador, lifefit.endereco e
 * lifefit.contato.email, nunca do código do front. O que não foi configurado sai como null, e a página não mostra.
 */
@RestController
public class LegalApiController {

    /** controlador: nome e CPF ou CNPJ, como o dono escreveu. endereco: endereço físico. email: o mesmo contato de /api/contato. */
    public record Legal(String controlador, String endereco, String email) {}

    private final Legal legal;

    public LegalApiController(@Value("${lifefit.controlador:}") String controlador,
                              @Value("${lifefit.endereco:}") String endereco,
                              @Value("${lifefit.contato.email:}") String email) {
        this.legal = new Legal(textoOuNulo(controlador), textoOuNulo(endereco), ContatoApiController.email(email));
    }

    private static String textoOuNulo(String texto) {
        String limpo = texto == null ? "" : texto.trim();
        return limpo.isEmpty() ? null : limpo;
    }

    @GetMapping("/api/legal")
    public Legal ver() {
        return legal;
    }
}
