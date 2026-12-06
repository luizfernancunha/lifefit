package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** Uma conta que já recebeu um aviso (ou cujo endereço o serviço de email recusou de vez, com o motivo em erro). */
@Data
@Entity
@Table(name = "avisos_enviados")
public class AvisoEnviado {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long avisoId;
    private Long usuarioId;
    private LocalDateTime enviadoEm;
    /** Nulo se o email foi; senão por que o serviço recusou (não tenta de novo). */
    @Column(length = 80)
    private String erro;
}
