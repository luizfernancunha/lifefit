package com.lifefit.service;

import com.lifefit.dto.MensalidadeDto;
import com.lifefit.model.Mensalidade;
import com.lifefit.model.Vinculo;
import com.lifefit.model.Vinculo.Status;
import com.lifefit.repository.MensalidadeRepository;
import com.lifefit.repository.VinculoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * As mensalidades confirmadas pelo profissional (pagamento manual, enquanto o Asaas não entra). Cada uma soma 30 dias
 * ao mês pago e vira uma linha do histórico, com o mês pago de antes. A última que ainda vale pode ser desfeita dentro
 * do prazo (lifefit.mensalidades.prazo-para-desfazer): o vínculo volta a ser como era, e a linha fica, marcada como
 * desfeita, para o aluno e o profissional verem o que aconteceu.
 */
@Service
public class Mensalidades {

    private final VinculoRepository vinculoRepository;
    private final MensalidadeRepository repository;
    private final Duration prazoParaDesfazer;

    public Mensalidades(VinculoRepository vinculoRepository, MensalidadeRepository repository,
                        @Value("${lifefit.mensalidades.prazo-para-desfazer:24h}") Duration prazoParaDesfazer) {
        this.vinculoRepository = vinculoRepository;
        this.repository = repository;
        this.prazoParaDesfazer = prazoParaDesfazer;
    }

    /**
     * Registra uma mensalidade: mais 30 dias no mês pago e uma linha no histórico. Num acompanhamento que aguarda
     * pagamento, é a primeira, e ele fica ativo. Quem chama já conferiu quem pede e se o vínculo aceita.
     */
    @Transactional
    public void registrar(Vinculo vinculo, LocalDateTime quando) {
        LocalDateTime agora = quando.truncatedTo(ChronoUnit.MICROS);
        boolean primeira = vinculo.getStatus() == Status.AGUARDANDO_PAGAMENTO;

        Mensalidade m = new Mensalidade();
        m.setVinculoId(vinculo.getId());
        m.setAlunoId(vinculo.getAlunoId());
        m.setProfissionalId(vinculo.getProfissionalId());
        m.setValor(vinculo.getPrecoMensal());
        m.setPrimeira(primeira);
        m.setRegistradaEm(agora);
        m.setPagoEmAntes(vinculo.getPagoEm());
        m.setPagoAteAntes(vinculo.getPagoAte());

        vinculo.registrarMensalidade(agora);
        if (primeira) {
            vinculo.setStatus(Status.ATIVO);
            vinculo.setAtualizadoEm(agora);
        }
        m.setPagoAte(vinculo.getPagoAte());
        vinculoRepository.save(vinculo);
        repository.save(m);
    }

    /**
     * Desfaz a última mensalidade que ainda vale. Devolve por que não deu, ou null se deu. Desfeita a primeira, o
     * acompanhamento volta a aguardar pagamento. A liberação da equipe, se havia antes, não volta.
     */
    @Transactional
    public String desfazer(Vinculo vinculo, LocalDateTime quando) {
        LocalDateTime agora = quando.truncatedTo(ChronoUnit.MICROS);
        Mensalidade m = repository.findFirstByVinculoIdAndDesfeitaEmIsNullOrderByIdDesc(vinculo.getId()).orElse(null);
        if (m == null) return "Não há mensalidade para desfazer.";
        if (vinculo.getStatus() != Status.ATIVO) return "Este acompanhamento não está ativo.";
        if (!dentroDoPrazo(m, agora)) {
            return "Passou o prazo: uma mensalidade pode ser desfeita até " + prazoEscrito() + " depois de registrada.";
        }
        if (!Objects.equals(vinculo.getPagoAte(), m.getPagoAte())) {
            return "O mês pago mudou depois deste registro, e ele não pode mais ser desfeito.";
        }
        vinculo.setPagoEm(m.getPagoEmAntes());
        vinculo.setPagoAte(m.getPagoAteAntes());
        if (m.isPrimeira()) {
            vinculo.setStatus(Status.AGUARDANDO_PAGAMENTO);
            vinculo.setAtualizadoEm(agora);
        }
        m.setDesfeitaEm(agora);
        vinculoRepository.save(vinculo);
        repository.save(m);
        return null;
    }

    /** O histórico de vários acompanhamentos de uma vez, da mais nova para a mais antiga em cada um. */
    public Map<Long, List<Mensalidade>> historico(Collection<Long> vinculoIds) {
        Map<Long, List<Mensalidade>> porVinculo = new LinkedHashMap<>();
        if (vinculoIds.isEmpty()) return porVinculo;
        for (Mensalidade m : repository.findByVinculoIdInOrderByIdDesc(vinculoIds)) {
            porVinculo.computeIfAbsent(m.getVinculoId(), id -> new ArrayList<>()).add(m);
        }
        return porVinculo;
    }

    /** O histórico como a tela mostra. Só a última que ainda vale pode ser desfeita, e só nas condições do desfazer. */
    public List<MensalidadeDto> paraDto(Vinculo vinculo, List<Mensalidade> historico, LocalDateTime agora) {
        Mensalidade ultima = historico.stream().filter(m -> m.getDesfeitaEm() == null).findFirst().orElse(null);
        boolean daParaDesfazer = ultima != null
                && vinculo.getStatus() == Status.ATIVO
                && dentroDoPrazo(ultima, agora)
                && Objects.equals(vinculo.getPagoAte(), ultima.getPagoAte());
        return historico.stream().map(m -> {
            boolean esta = daParaDesfazer && m == ultima;
            return new MensalidadeDto(
                    m.getId(),
                    m.getValor(),
                    m.isPrimeira(),
                    m.getRegistradaEm(),
                    m.getPagoAteAntes(),
                    m.getPagoAte(),
                    m.getDesfeitaEm(),
                    esta,
                    esta ? m.getRegistradaEm().plus(prazoParaDesfazer) : null);
        }).toList();
    }

    private boolean dentroDoPrazo(Mensalidade m, LocalDateTime agora) {
        return agora.isBefore(m.getRegistradaEm().plus(prazoParaDesfazer));
    }

    /** "24 horas", "1 hora", "30 minutos". */
    private String prazoEscrito() {
        long minutos = prazoParaDesfazer.toMinutes();
        if (minutos % 60 != 0) return minutos + (minutos == 1 ? " minuto" : " minutos");
        long horas = minutos / 60;
        return horas + (horas == 1 ? " hora" : " horas");
    }
}
