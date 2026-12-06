package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "exercicios")
public class Exercicio {

    /** Medido em repetições (com ou sem carga). */
    public static final String REPETICOES = "REPETICOES";
    /** Medido em tempo, como a prancha e o cardio: as "repetições" das séries guardam segundos. */
    public static final String TEMPO = "TEMPO";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String categoria;
    private String descricao;

    @Column(length = 20)
    private String medida;

    /** O aparelho que o exercício usa (o desenho na tela, em components/Aparelho.tsx), ou nulo. */
    @Column(length = 30)
    private String aparelho;

    public boolean deTempo() {
        return TEMPO.equals(medida);
    }
}
