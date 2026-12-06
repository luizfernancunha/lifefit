package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Um alimento que o aluno comeu, numa refeição de um dia. Nome e valores da porção são copiados
 * na hora do registro, para o histórico não mudar se a tabela de alimentos mudar.
 */
@Data
@Entity
@Table(name = "diario_alimentos")
public class RegistroAlimentar {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private LocalDate data;
    /** Nome da refeição (do plano do nutricionista ou uma das padrão). */
    private String refeicao;
    private Long alimentoId;
    private String nome;
    private Double gramas;
    private Double kcal;
    private Double proteina;
    private Double carboidrato;
    private Double gordura;
    private LocalDateTime criadoEm;
}
