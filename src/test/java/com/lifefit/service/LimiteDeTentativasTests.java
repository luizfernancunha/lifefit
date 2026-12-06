package com.lifefit.service;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** O limite conta antes de conferir a senha (tentar) e devolve a vaga quando a senha está certa (devolver). */
class LimiteDeTentativasTests {

    private static final Duration JANELA = Duration.ofMinutes(15);

    @Test
    void tentarBloqueiaDepoisDoMaximo() {
        LimiteDeTentativas limite = new LimiteDeTentativas();
        for (int i = 0; i < 5; i++) assertEquals(0, limite.tentar("chave", 5, JANELA));
        assertTrue(limite.tentar("chave", 5, JANELA) > 0);
    }

    @Test
    void devolverLiberaAVagaDaTentativaCerta() {
        LimiteDeTentativas limite = new LimiteDeTentativas();
        for (int i = 0; i < 5; i++) {
            assertEquals(0, limite.tentar("chave", 5, JANELA));
            limite.devolver("chave");
        }
        assertEquals(0, limite.tentar("chave", 5, JANELA));
    }

    @Test
    void devolverChaveDesconhecidaNaoFazNada() {
        new LimiteDeTentativas().devolver("nunca-vista");
    }
}
