package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Como foi a última importação das academias de um estado (service/ImportarAcademias). */
@Data
@Entity
@Table(name = "importacoes_de_academias")
public class ImportacaoDeAcademias {
    /** Sigla do estado: "SP", "DF"... */
    @Id
    private String uf;

    /** A última que deu certo. Nula enquanto o estado nunca foi importado. */
    private LocalDateTime importadaEm;

    /** A última tentativa, com ou sem sucesso. */
    private LocalDateTime tentadaEm;

    /** Quantas academias vieram na última que deu certo. */
    private Integer total;

    /** O erro da última tentativa; nulo se ela deu certo. */
    private String erro;
}
