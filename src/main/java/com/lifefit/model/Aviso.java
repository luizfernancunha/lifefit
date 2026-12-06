package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Um aviso da equipe por email a todas as contas (ex.: um incidente de segurança, LGPD art. 48), escrito em
 * Aprovações. Vai para as contas que existiam quando foi criado (id até ateUsuarioId), aos poucos, dentro da parte do
 * limite diário de emails que cabe aos avisos (service/AvisosPorEmail). Quem criou fica nos registros de acesso.
 */
@Data
@Entity
@Table(name = "avisos")
public class Aviso {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120)
    private String assunto;
    @Column(columnDefinition = "TEXT")
    private String texto;
    private LocalDateTime criadoEm;
    /** A maior conta que existia ao criar: as criadas depois não recebem este aviso. */
    private Long ateUsuarioId;
    /** Quantas contas havia para receber, ao criar. */
    private Integer total;
    /** Quando foi para todas (ou não sobrou ninguém). */
    private LocalDateTime concluidoEm;
    /** Quando a equipe parou o envio. */
    private LocalDateTime paradoEm;

    public boolean emAndamento() {
        return concluidoEm == null && paradoEm == null;
    }
}
