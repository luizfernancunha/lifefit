package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

/** Um registro de evolução do aluno: peso e, se ele quiser, medidas em centímetros. Um por dia. */
@Data
@Entity
@Table(name = "medidas", uniqueConstraints = @UniqueConstraint(columnNames = {"alunoId", "data"}))
public class Medida {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private LocalDate data;
    /** Em kg. */
    private Double peso;
    /** As medidas abaixo são opcionais, em cm. */
    private Double cintura;
    private Double quadril;
    private Double braco;
    private Double coxa;
}
