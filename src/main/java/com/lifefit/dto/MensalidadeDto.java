package com.lifefit.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Uma mensalidade do histórico, como as duas partes a veem. `podeDesfazer` só vale para a última que ainda vale,
 * dentro do prazo, que acaba em `desfazerAte` (nulo nas outras); quem desfaz é sempre o profissional.
 */
public record MensalidadeDto(
        Long id,
        BigDecimal valor,
        boolean primeira,
        LocalDateTime registradaEm,
        /** Até quando o pago ia antes desta mensalidade (nulo na primeira) e até quando passou a ir. */
        LocalDateTime pagoAteAntes,
        LocalDateTime pagoAte,
        LocalDateTime desfeitaEm,
        boolean podeDesfazer,
        LocalDateTime desfazerAte) {}
