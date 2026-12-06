package com.lifefit.service;

import com.lifefit.model.Aviso;
import com.lifefit.model.AvisoEnviado;
import com.lifefit.model.Usuario;
import com.lifefit.repository.AvisoEnviadoRepository;
import com.lifefit.repository.AvisoRepository;
import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Manda os avisos da equipe (Aprovações) a todas as contas, aos poucos: a cada meio minuto, mais um lote, sem passar
 * da parte do limite diário de emails que cabe aos avisos (Emails.avisosPorDia). No dia seguinte continua de onde
 * parou. Um aviso por vez, na ordem em que foram criados.
 *
 * Se o serviço de email não mandar (chave, domínio, limite do Resend) ou recusar 3 endereços seguidos (sinal de
 * problema na configuração, não nos endereços), espera 10 minutos antes de tentar de novo.
 */
@Service
@RequiredArgsConstructor
public class AvisosPorEmail {

    static final int LOTE = 20;
    static final int RECUSADOS_SEGUIDOS = 3;
    static final Duration PAUSA = Duration.ofMinutes(10);

    private static final Logger log = LoggerFactory.getLogger(AvisosPorEmail.class);

    private final AvisoRepository avisoRepository;
    private final AvisoEnviadoRepository enviadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final Emails emails;

    private volatile Instant pausaAte = Instant.EPOCH;

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    public void mandarMaisUmPouco() {
        if (!emails.ligado() || Instant.now().isBefore(pausaAte)) return;
        avisoRepository.findFirstByConcluidoEmIsNullAndParadoEmIsNullOrderByIdAsc().ifPresent(aviso -> mandar(aviso, LOTE));
    }

    /** O aviso, só para quem o escreveu, com "[Teste]" no assunto. Espera a resposta do serviço de email. */
    public Emails.Resultado mandarTeste(String para, String assunto, String texto) {
        return emails.enviar(Emails.Tipo.TESTE, ModelosDeEmail.aviso(para, assunto, texto, true), null);
    }

    /** Manda o aviso a até `lote` contas que ainda não o receberam; quando não sobra ninguém, ele fica concluído. */
    void mandar(Aviso aviso, int lote) {
        int cabem = Math.min(lote, emails.disponiveisParaAvisos());
        if (cabem <= 0) return;
        List<Usuario> proximas = usuarioRepository.semOAviso(aviso.getId(), aviso.getAteUsuarioId(), PageRequest.of(0, cabem));
        if (proximas.isEmpty()) {
            if (avisoRepository.concluir(aviso.getId(), LocalDateTime.now()) == 1) {
                log.info("Aviso {} enviado a todas as contas.", aviso.getId());
            }
            return;
        }
        int recusadosSeguidos = 0;
        for (Usuario conta : proximas) {
            // A equipe pode ter parado o envio no meio do lote.
            if (!avisoRepository.existsByIdAndConcluidoEmIsNullAndParadoEmIsNull(aviso.getId())) return;
            Emails.Resultado resultado = emails.enviar(Emails.Tipo.AVISO,
                    ModelosDeEmail.aviso(conta.getEmail(), aviso.getAssunto(), aviso.getTexto(), false),
                    "aviso-" + aviso.getId() + "-" + conta.getId());
            switch (resultado) {
                case ENVIADO -> {
                    registrar(aviso, conta, null);
                    recusadosSeguidos = 0;
                }
                case RECUSADO -> {
                    registrar(aviso, conta, "recusado pelo serviço de email");
                    if (++recusadosSeguidos >= RECUSADOS_SEGUIDOS) {
                        pausar(aviso, "o serviço de email recusou " + RECUSADOS_SEGUIDOS + " endereços seguidos");
                        return;
                    }
                }
                case LIMITE -> {
                    pausar(aviso, "o limite de emails acabou");
                    return;
                }
                case FALHOU -> {
                    pausar(aviso, "o serviço de email não mandou");
                    return;
                }
            }
        }
    }

    private void registrar(Aviso aviso, Usuario conta, String erro) {
        AvisoEnviado enviado = new AvisoEnviado();
        enviado.setAvisoId(aviso.getId());
        enviado.setUsuarioId(conta.getId());
        enviado.setEnviadoEm(LocalDateTime.now());
        enviado.setErro(erro);
        try {
            enviadoRepository.save(enviado);
        } catch (DataIntegrityViolationException e) {
            // Já estava registrado (índice único de aviso e conta).
        }
    }

    private void pausar(Aviso aviso, String motivo) {
        pausaAte = Instant.now().plus(PAUSA);
        log.warn("Aviso {} parado por {} minutos: {}.", aviso.getId(), PAUSA.toMinutes(), motivo);
    }
}
