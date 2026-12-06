package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Um código de uso único mandado por email (service/CodigosPorEmail): para criar uma senha nova ou para confirmar o
 * email. O código em si vai só no link do email; aqui fica o hash SHA-256 dele, então uma cópia do banco não serve
 * para entrar em conta nenhuma. Vale uma vez, até vale_ate, e só enquanto a conta tiver o email para onde foi.
 */
@Data
@Entity
@Table(name = "codigos_de_email")
public class CodigoPorEmail {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long usuarioId;
    /** SENHA (criar uma senha nova) ou EMAIL (confirmar o email). */
    @Column(length = 10)
    private String tipo;
    @Column(length = 64)
    private String hash;
    @Column(length = 120)
    private String email;
    private LocalDateTime criadoEm;
    private LocalDateTime valeAte;
    private LocalDateTime usadoEm;
}
