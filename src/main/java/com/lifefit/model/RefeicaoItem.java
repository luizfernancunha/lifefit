package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

/** Um alimento, com a quantidade em gramas, numa refeição do plano do nutricionista. */
@Data
@Entity
@Table(name = "refeicao_itens")
public class RefeicaoItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long refeicaoId;
    private Long alimentoId;
    private Double gramas;
    private Integer ordem;
}
