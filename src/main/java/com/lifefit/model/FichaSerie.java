package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.util.Set;

/** Uma série prevista de um exercício da ficha: o tipo, as repetições (ou segundos) e a carga sugerida. */
@Data
@Entity
@Table(name = "ficha_series")
public class FichaSerie {

    public static final String NORMAL = "NORMAL";
    /** Mais leve, antes das séries de trabalho. */
    public static final String AQUECIMENTO = "AQUECIMENTO";
    /** Até não conseguir fazer mais uma repetição com boa técnica. */
    public static final String FALHA = "FALHA";
    /** Logo depois da anterior, com menos carga e sem descanso. */
    public static final String DROP = "DROP";

    public static final Set<String> TIPOS = Set.of(NORMAL, AQUECIMENTO, FALHA, DROP);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long fichaExercicioId;
    /** Posição da série no exercício: 1, 2, 3... */
    private Integer numero;

    @Column(length = 20)
    private String tipo;

    /** Repetições; nos exercícios de tempo (Exercicio.TEMPO), segundos. */
    private Integer repeticoes;

    /** Carga sugerida em kg; 0 quando não há. */
    private Double carga;
}
