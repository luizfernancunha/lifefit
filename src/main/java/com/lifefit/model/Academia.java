package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Uma academia do OpenStreetMap (service/ImportarAcademias). Dados © colaboradores do OpenStreetMap (ODbL):
 * quem mostra a lista cita a fonte. Não é editada pelo app; muda só na próxima importação.
 */
@Data
@Entity
@Table(name = "academias")
public class Academia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Tipo e número no OpenStreetMap: "node/123", "way/456" ou "relation/789". */
    private String osmId;

    /** Nulo quando a academia não tem nome no mapa. */
    private String nome;

    /** Rua e número, quando o mapa tem. */
    private String endereco;
    private String bairro;
    private String cidade;
    private String uf;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    private LocalDateTime atualizadaEm;
}
