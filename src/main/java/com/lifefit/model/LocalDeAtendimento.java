package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * Um lugar onde o profissional atende presencialmente. Público no perfil, por escolha dele. Nunca a casa do aluno:
 * só academia, parque, praça, consultório ou estúdio. Salvar troca a lista inteira (controller/LugaresApiController).
 */
@Data
@Entity
@Table(name = "locais_de_atendimento")
public class LocalDeAtendimento {

    public static final String ACADEMIA = "ACADEMIA";
    public static final String PARQUE = "PARQUE";
    public static final String PRACA = "PRACA";
    public static final String CONSULTORIO = "CONSULTORIO";
    public static final List<String> TIPOS = List.of(ACADEMIA, PARQUE, PRACA, CONSULTORIO);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long profissionalId;
    private int ordem;
    private String tipo;
    private String nome;

    /** A academia da lista (Academia), quando o local é uma dela. Nulo nos outros e se ela saiu do mapa. */
    private Long academiaId;

    private String endereco;
    private String bairro;
    private String cidade;
    private String uf;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    /** Dias, horários ou como achar o profissional no lugar. */
    private String observacao;
}
