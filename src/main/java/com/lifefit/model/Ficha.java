package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Uma ficha de treino (A, B, C...) do aluno. Quem montou fica em `origem`: o treinador do aluno, o próprio aluno
 * ou o gerador de treino do app. O treinador só mexe nas fichas de treinador; o aluno só nas dele e nas do app.
 */
@Data
@Entity
@Table(name = "fichas")
public class Ficha {

    /** Montada pelo treinador do aluno (treinadorId aponta para ele). */
    public static final String DO_TREINADOR = "TREINADOR";
    /** Montada pelo próprio aluno. */
    public static final String DO_ALUNO = "ALUNO";
    /** Sugerida pelo gerador de treino do app (service/GeradorDeTreino), por regras fixas. */
    public static final String DO_APP = "APP";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    /** Só nas fichas de treinador. */
    private Long treinadorId;
    private String nome;
    /** Ordem entre as fichas do mesmo grupo (as do treinador, ou as do próprio aluno). */
    private Integer ordem;
    private LocalDateTime criadoEm;

    @Column(length = 20)
    private String origem;

    /** Do próprio aluno: montada por ele ou sugerida pelo app. Só o aluno muda. */
    public boolean doProprioAluno() {
        return DO_ALUNO.equals(origem) || DO_APP.equals(origem);
    }
}
