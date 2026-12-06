package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

/** Quanta água o aluno bebeu num dia, em ml. */
@Data
@Entity
@Table(name = "agua_dia")
public class AguaDoDia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private LocalDate data;
    private Integer ml;
}
