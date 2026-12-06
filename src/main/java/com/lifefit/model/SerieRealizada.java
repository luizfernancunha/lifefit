package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Uma série que o aluno registrou: quanto de carga e quantas repetições (ou segundos) fez de verdade.
 * `numero` é a posição da série no exercício da ficha (uma linha por série, por exercício, por treino).
 */
@Data
@Entity
@Table(name = "series_realizadas")
public class SerieRealizada {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long treinoId;
    private Long alunoId;
    private Long exercicioId;
    private Integer numero;
    /** Tipo da série (FichaSerie.TIPOS), copiado da ficha na hora do registro. */
    @Column(length = 20)
    private String tipo;
    private Double carga;
    private Integer repeticoes;
    private LocalDateTime feitaEm;
}
