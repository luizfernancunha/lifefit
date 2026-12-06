package com.lifefit.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Acompanhamento de um aluno por um profissional.
 * Caminho normal: PENDENTE (aluno pediu) -> AGUARDANDO_PAGAMENTO (profissional aceitou)
 * -> ATIVO (primeira mensalidade paga) -> ENCERRADO. O profissional também pode recusar.
 */
@Data
@Entity
@Table(name = "vinculos")
public class Vinculo {

    public enum Status { PENDENTE, AGUARDANDO_PAGAMENTO, ATIVO, RECUSADO, ENCERRADO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long alunoId;
    private Long profissionalId;

    /** "treinador" ou "nutricionista", copiado do profissional para a busca por papel. */
    private String tipoProfissional;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Status status;

    /** Mensalidade combinada: o preço do profissional no momento do pedido. Nulo nos vínculos antigos. */
    @Column(precision = 10, scale = 2)
    private BigDecimal precoMensal;

    private LocalDateTime criadoEm;
    private LocalDateTime atualizadoEm;

    /** Dias que a mensalidade paga cobre. Até eles passarem, o profissional não pode encerrar. */
    public static final int DIAS_DO_MES_PAGO = 30;

    /** Quando o profissional registrou a última mensalidade. Nulo se ainda não houve pagamento. */
    private LocalDateTime pagoEm;

    /** Até quando vale o que foi pago (cada mensalidade soma 30 dias). Nulo se não houve pagamento. */
    private LocalDateTime pagoAte;

    /**
     * Quando a equipe liberou o profissional para encerrar antes do fim do mês pago (AdminAcompanhamentosApiController).
     * Nulo sem liberação. Uma nova mensalidade registrada tira a liberação.
     */
    private LocalDateTime encerramentoLiberadoEm;

    /** O profissional só encerra um acompanhamento ativo depois que o mês pago acaba, ou antes, se a equipe liberou. */
    public boolean profissionalPodeEncerrar(LocalDateTime agora) {
        return status != Status.ATIVO || pagoAte == null || !agora.isBefore(pagoAte) || encerramentoLiberadoEm != null;
    }

    /** Se o profissional pode encerrar agora só por causa da liberação da equipe (o mês pago ainda não acabou). */
    public boolean encerramentoLiberadoPelaEquipe(LocalDateTime agora) {
        return encerramentoLiberadoEm != null && status == Status.ATIVO && pagoAte != null && agora.isBefore(pagoAte);
    }

    /**
     * Dá para registrar mais uma mensalidade enquanto o pago cobre no máximo mais um mês: o aluno pode adiantar o
     * mês seguinte, mas não vários de uma vez (um toque errado travaria o encerrar por meses).
     */
    public boolean podeRegistrarMensalidade(LocalDateTime agora) {
        return status == Status.ATIVO && (pagoAte == null || !pagoAte.isAfter(agora.plusDays(DIAS_DO_MES_PAGO)));
    }

    /**
     * Mais 30 dias: a partir do fim do mês pago, se ainda não acabou; senão, a partir de agora. Um mês novo é um
     * compromisso novo: a liberação da equipe, se havia, sai. Use service/Mensalidades, que também grava o histórico.
     */
    public void registrarMensalidade(LocalDateTime agora) {
        LocalDateTime inicio = pagoAte != null && pagoAte.isAfter(agora) ? pagoAte : agora;
        pagoEm = agora;
        pagoAte = inicio.plusDays(DIAS_DO_MES_PAGO);
        encerramentoLiberadoEm = null;
    }

    /** Quem encerrou: "ALUNO" ou "PROFISSIONAL". Nulo se não foi encerrado, ou se foi antes de isso ser gravado. */
    @Column(length = 20)
    private String encerradoPor;

    /** Quando o aluno dispensou o aviso de recusa ou de encerramento. Nulo enquanto não dispensou. */
    private LocalDateTime avisoVistoEm;
}
