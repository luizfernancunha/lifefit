package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

/**
 * Um alimento da tabela de composição, com valores por 100 g. Os de fonte "TACO" vêm da
 * Tabela Brasileira de Composição de Alimentos (NEPA/UNICAMP, 4ª edição, 2011), carregada pela migração V3.
 */
@Data
@Entity
@Table(name = "alimentos")
public class Alimento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String grupo;
    private Double kcal;
    private Double proteina;
    private Double carboidrato;
    private Double gordura;
    /** Nula quando a tabela não traz o valor. */
    private Double fibra;
    private String fonte;
}
