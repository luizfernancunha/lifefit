package com.lifefit.model;

import com.lifefit.service.TextoCifrado;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "mensagens")
public class Mensagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long idRemetente;
    private Long idDestinatario;

    /** O texto. No banco fica cifrado (ver CifraDeMensagens); aqui já vem legível. Nulo depois de apagada para todos. */
    @Convert(converter = TextoCifrado.class)
    @Column(columnDefinition = "TEXT")
    private String mensagem;

    private LocalDateTime dataEnvio;

    /** Falso até o destinatário abrir a conversa. Mensagens do front antigo ficam nulas e contam como lidas. */
    private Boolean lida;

    /** A última vez que quem enviou trocou o texto. */
    private LocalDateTime editadaEm;

    /** Quem enviou apagou para todos: o texto sai e os dois lados veem só o aviso. */
    private LocalDateTime apagadaEm;

    /** A última edição ou exclusão. A tela aberta busca o que mudou desde a última vez que olhou. */
    private LocalDateTime alteradaEm;

    /** "Apagar para mim" de quem enviou: some só da tela dele. */
    private boolean ocultaRemetente;

    /** "Apagar para mim" de quem recebeu: some só da tela dele. */
    private boolean ocultaDestinatario;
}
