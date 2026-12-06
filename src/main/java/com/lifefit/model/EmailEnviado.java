package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Um email que o site mandou, só com o tipo e a hora (sem o destinatário): serve para contar quantos foram no dia e
 * não passar do limite do serviço de email (service/Emails). Sai do banco depois de 2 dias.
 */
@Data
@Entity
@Table(name = "emails_enviados")
public class EmailEnviado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** SENHA, EMAIL, AVISO ou TESTE (Emails.Tipo). */
    @Column(length = 10)
    private String tipo;
    private LocalDateTime enviadoEm;
}
