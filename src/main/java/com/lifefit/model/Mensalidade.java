package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Uma mensalidade confirmada pelo profissional: a primeira, que ativa o acompanhamento, ou uma das seguintes.
 * Guarda o mês pago de antes para poder ser desfeita (service/Mensalidades). Desfeita, continua aqui, marcada.
 */
@Data
@Entity
@Table(name = "mensalidades")
public class Mensalidade {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long vinculoId;
    private Long alunoId;
    private Long profissionalId;

    /** A mensalidade combinada no acompanhamento, copiada na hora. Nula nos vínculos antigos, que não têm preço. */
    @Column(precision = 10, scale = 2)
    private BigDecimal valor;

    /** A primeira do acompanhamento: desfeita, ele volta a aguardar pagamento. */
    private boolean primeira;

    private LocalDateTime registradaEm;

    /** pago_em e pago_ate do vínculo antes desta mensalidade: é para onde ele volta se ela for desfeita. */
    private LocalDateTime pagoEmAntes;
    private LocalDateTime pagoAteAntes;

    /** Até quando o pago passou a valer com esta mensalidade. */
    private LocalDateTime pagoAte;

    /** Quando o profissional desfez. Nula enquanto vale. */
    private LocalDateTime desfeitaEm;
}
