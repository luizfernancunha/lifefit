package com.lifefit.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Rotas do React (/, /login, /treino, /alunos/6/fichas...) devolvem o index.html do front; o React Router
 * decide a tela. Arquivos com ponto (assets/x.js, favicon.svg) e /api, /uploads não passam por aqui.
 * Em produção o build do front fica em static/ dentro do jar (ver Dockerfile).
 */
@Controller
public class SpaController {

    // Até quatro níveis (hoje o mais fundo é /alunos/6/fichas); o último pedaço não pode ter ponto,
    // senão /assets/index-x.js também cairia aqui.
    @GetMapping({
            "/",
            "/{a:^(?!api$|uploads$|assets$)[^.]*}",
            "/{a:^(?!api$|uploads$|assets$)[^.]*}/{b:[^.]*}",
            "/{a:^(?!api$|uploads$|assets$)[^.]*}/{b}/{c:[^.]*}",
            "/{a:^(?!api$|uploads$|assets$)[^.]*}/{b}/{c}/{d:[^.]*}"})
    public String pagina() {
        return "forward:/index.html";
    }
}
