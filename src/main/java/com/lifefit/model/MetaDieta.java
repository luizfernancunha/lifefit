package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Meta diária definida pelo nutricionista. Sem ela, vale a meta calculada pelos dados do aluno. */
@Data
@Entity
@Table(name = "metas_dieta")
public class MetaDieta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private Long nutricionistaId;
    private Integer kcal;
    /** Proteína, carboidrato e gordura em gramas por dia. */
    private Integer proteina;
    private Integer carboidrato;
    private Integer gordura;
    private Integer aguaMl;
    private LocalDateTime atualizadaEm;
}
