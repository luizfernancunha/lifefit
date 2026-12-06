package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * Um acesso ou uma ação sensível de uma conta: entrar, sair, trocar a senha, baixar os dados, apagar a conta,
 * aprovar ou recusar um profissional, liberar um encerramento antes do fim do mês pago. Guardado por 6 meses (Marco Civil da Internet, art. 15) e depois apagado.
 * Fica mesmo depois que a conta é apagada, até completar os 6 meses, porque a lei manda guardar.
 */
@Data
@Entity
@Table(name = "registros_de_acesso")
public class RegistroDeAcesso {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long usuarioId;
    @Column(length = 30)
    private String evento;
    @Column(length = 45)
    private String ip;
    private LocalDateTime momento;
    @Column(length = 120)
    private String detalhe;
}
