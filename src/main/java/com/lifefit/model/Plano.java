package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "planos")
public class Plano {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private Long profissionalId;

    @Column(columnDefinition = "TEXT")
    private String treino;

    @Column(columnDefinition = "TEXT")
    private String dieta;

    /** Quando o treino virou a ficha "Treino A" (PlanoLegadoLoader). Preenchido, o plano não é convertido de novo. */
    private LocalDateTime convertidoEm;
}