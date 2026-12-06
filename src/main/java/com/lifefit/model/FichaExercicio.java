package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

/** Um exercício dentro de uma ficha. As séries previstas ficam em FichaSerie, uma linha por série. */
@Data
@Entity
@Table(name = "ficha_exercicios")
public class FichaExercicio {

    /** Descanso entre as séries quando a ficha não diz outro. */
    public static final int DESCANSO_PADRAO = 90;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long fichaId;
    private Long exercicioId;
    private Integer ordem;

    /** Descanso entre as séries, em segundos (0 = sem descanso). */
    @Column(name = "descanso_seg")
    private Integer descansoSeg;

    /** Observação livre de quem montou ("cotovelos junto ao corpo"). */
    @Column(length = 200)
    private String observacao;
}
