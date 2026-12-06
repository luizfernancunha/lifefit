package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Uma sessão de treino do aluno. Sem concluidoEm, o treino está em andamento. */
@Data
@Entity
@Table(name = "treinos_realizados")
public class TreinoRealizado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private Long fichaId;
    /** Nome da ficha no dia do treino: o histórico não muda se a ficha for renomeada ou apagada. */
    private String fichaNome;
    private LocalDateTime iniciadoEm;
    private LocalDateTime concluidoEm;
}
