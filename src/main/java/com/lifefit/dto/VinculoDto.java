package com.lifefit.dto;

import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Um acompanhamento visto por uma das duas partes: traz o profissional e o mínimo do aluno. */
public record VinculoDto(
        Long id,
        String status,
        BigDecimal precoMensal,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm,
        /** "ALUNO" ou "PROFISSIONAL" num vínculo encerrado; nulo nos outros e nos encerrados antes de isso ser gravado. */
        String encerradoPor,
        /** Se o aluno já dispensou o aviso de recusa ou de encerramento. */
        boolean avisoVisto,
        /** Quando a última mensalidade foi registrada, e até quando o pago vale. Nulos sem pagamento. */
        LocalDateTime pagoEm,
        LocalDateTime pagoAte,
        /** Falso enquanto o mês pago de um acompanhamento ativo não acaba (a não ser que a equipe tenha liberado). */
        boolean profissionalPodeEncerrar,
        /** Se a equipe liberou o profissional para encerrar antes do fim do mês pago, que ainda não acabou. */
        boolean encerramentoLiberado,
        /** Se o profissional já pode registrar mais uma mensalidade (ativo, com no máximo um mês pago pela frente). */
        boolean podeRegistrarMensalidade,
        /** As mensalidades registradas, da mais nova para a mais antiga (as desfeitas também, marcadas). */
        List<MensalidadeDto> mensalidades,
        ProfissionalDto profissional,
        Aluno aluno) {

    /** O que o profissional vê do aluno antes de qualquer plano: nome e foto. */
    public record Aluno(Long id, String nome, String foto) {}

    /** Um acompanhamento sem mensalidades (um pedido novo). */
    public static VinculoDto de(Vinculo v, Usuario profissional, Usuario aluno) {
        return de(v, profissional, aluno, List.of());
    }

    public static VinculoDto de(Vinculo v, Usuario profissional, Usuario aluno, List<MensalidadeDto> mensalidades) {
        LocalDateTime agora = LocalDateTime.now();
        return new VinculoDto(
                v.getId(),
                v.getStatus().name(),
                v.getPrecoMensal(),
                v.getCriadoEm(),
                v.getAtualizadoEm(),
                v.getEncerradoPor(),
                v.getAvisoVistoEm() != null,
                v.getPagoEm(),
                v.getPagoAte(),
                v.profissionalPodeEncerrar(agora),
                v.encerramentoLiberadoPelaEquipe(agora),
                v.podeRegistrarMensalidade(agora),
                mensalidades,
                ProfissionalDto.de(profissional),
                new Aluno(aluno.getId(), aluno.getNome(), aluno.getFoto() != null ? "/uploads/" + aluno.getFoto() : null));
    }
}
