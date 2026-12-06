package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

/** Uma refeição do plano alimentar que o nutricionista monta para um aluno. */
@Data
@Entity
@Table(name = "refeicoes")
public class Refeicao {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private Long nutricionistaId;
    private String nome;
    /** Horário sugerido, no formato HH:mm, ou nulo. */
    private String horario;
    /** Um alimento por linha. */
    @Column(columnDefinition = "TEXT")
    private String itens;
    private Integer ordem;
}
