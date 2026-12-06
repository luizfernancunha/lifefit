package com.lifefit.service;

import com.lifefit.model.RegistroDeAcesso;
import com.lifefit.repository.RegistroDeAcessoRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Registros de acesso (Marco Civil da Internet, art. 15): o provedor de aplicação guarda por 6 meses quem acessou,
 * de qual IP e quando. Servem também para segurança: dá para ver de onde alguém entrou numa conta.
 * Nunca guarde aqui senha, token ou o texto de uma mensagem.
 */
@Service
@RequiredArgsConstructor
public class RegistroDeAcessos {

    public static final String LOGIN = "LOGIN";
    public static final String LOGIN_RECUSADO = "LOGIN_RECUSADO";
    public static final String LOGOUT = "LOGOUT";
    public static final String CADASTRO = "CADASTRO";
    public static final String SENHA_TROCADA = "SENHA_TROCADA";
    public static final String TERMOS_ACEITOS = "TERMOS_ACEITOS";
    public static final String DADOS_BAIXADOS = "DADOS_BAIXADOS";
    public static final String CONTA_APAGADA = "CONTA_APAGADA";
    public static final String GOOGLE_DESLIGADO = "GOOGLE_DESLIGADO";
    public static final String PROFISSIONAL_APROVADO = "PROFISSIONAL_APROVADO";
    public static final String PROFISSIONAL_RECUSADO = "PROFISSIONAL_RECUSADO";
    public static final String ENCERRAMENTO_LIBERADO = "ENCERRAMENTO_LIBERADO";
    public static final String LIBERACAO_RETIRADA = "LIBERACAO_RETIRADA";
    /** Pediu um link para criar uma senha nova (só quando a conta existe; quem pediu não fica sabendo). */
    public static final String SENHA_PEDIDA = "SENHA_PEDIDA";
    /** Criou a senha nova pelo link do email. */
    public static final String SENHA_REDEFINIDA = "SENHA_REDEFINIDA";
    public static final String EMAIL_CONFIRMADO = "EMAIL_CONFIRMADO";
    /** A equipe criou ou parou um aviso por email a todas as contas. */
    public static final String AVISO_CRIADO = "AVISO_CRIADO";
    public static final String AVISO_PARADO = "AVISO_PARADO";

    /** Por quanto tempo os registros ficam: 6 meses, o que o Marco Civil pede. */
    public static final int MESES_GUARDADOS = 6;

    private static final Logger log = LoggerFactory.getLogger(RegistroDeAcessos.class);

    private final RegistroDeAcessoRepository repository;

    public void registrar(Long usuarioId, String evento, HttpServletRequest request) {
        registrar(usuarioId, evento, request, null);
    }

    public void registrar(Long usuarioId, String evento, HttpServletRequest request, String detalhe) {
        registrarPorIp(usuarioId, evento, ip(request), detalhe);
    }

    /** Para o que acontece depois do pedido (na fila dos emails), com o IP guardado na hora do pedido. */
    public void registrarPorIp(Long usuarioId, String evento, String ip, String detalhe) {
        RegistroDeAcesso r = new RegistroDeAcesso();
        r.setUsuarioId(usuarioId);
        r.setEvento(evento);
        r.setIp(ip == null || ip.length() <= 45 ? ip : ip.substring(0, 45));
        r.setMomento(LocalDateTime.now());
        r.setDetalhe(detalhe == null || detalhe.length() <= 120 ? detalhe : detalhe.substring(0, 120));
        repository.save(r);
    }

    /**
     * O IP de quem fez o pedido. Atrás do proxy do Railway, o Tomcat já troca pelo do X-Forwarded-For, mas só
     * quando o pedido vem de um proxy interno (server.forward-headers-strategy=native); o cabeçalho escrito pelo
     * próprio cliente não vale.
     */
    public static String ip(HttpServletRequest request) {
        if (request == null) return null;
        String ip = request.getRemoteAddr();
        return ip == null || ip.length() <= 45 ? ip : ip.substring(0, 45);
    }

    /** Uma vez por dia, às 3h, apaga o que passou de 6 meses. */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void apagarAntigos() {
        int apagados = repository.apagarAntesDe(LocalDateTime.now().minusMonths(MESES_GUARDADOS));
        if (apagados > 0) log.info("Registros de acesso com mais de {} meses apagados: {}.", MESES_GUARDADOS, apagados);
    }
}
