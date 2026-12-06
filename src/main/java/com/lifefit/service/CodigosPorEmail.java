package com.lifefit.service;

import com.lifefit.model.CodigoPorEmail;
import com.lifefit.model.Usuario;
import com.lifefit.repository.CodigoPorEmailRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

/**
 * Códigos de uso único que vão nos links dos emails: criar uma senha nova (vale 1 hora) e confirmar o email (vale 48
 * horas). Cada código tem 32 bytes aleatórios; o banco guarda só o hash SHA-256, então quem tiver uma cópia do banco
 * não consegue usar nenhum. Um código novo apaga a validade dos anteriores do mesmo tipo, e cada um vale uma vez.
 * Nunca escreva um código no log nem nos registros de acesso.
 */
@Service
@RequiredArgsConstructor
public class CodigosPorEmail {

    public enum Tipo {
        SENHA(Duration.ofHours(1)),
        EMAIL(Duration.ofHours(48));

        public final Duration validade;

        Tipo(Duration validade) {
            this.validade = validade;
        }
    }

    private static final Logger log = LoggerFactory.getLogger(CodigosPorEmail.class);
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final CodigoPorEmailRepository repository;

    /** Um código novo para a conta (os que valiam, do mesmo tipo, deixam de valer). Devolve o código, para o link. */
    @Transactional
    public String criar(Usuario conta, Tipo tipo) {
        LocalDateTime agora = LocalDateTime.now();
        repository.invalidar(conta.getId(), tipo.name(), agora);
        String codigo = novoCodigo();
        CodigoPorEmail c = new CodigoPorEmail();
        c.setUsuarioId(conta.getId());
        c.setTipo(tipo.name());
        c.setHash(hash(codigo));
        c.setEmail(conta.getEmail());
        c.setCriadoEm(agora);
        c.setValeAte(agora.plus(tipo.validade));
        repository.save(c);
        return codigo;
    }

    /** O código daquele tipo, valendo ou não (veja {@link #vale}). Vazio se não existe. */
    public Optional<CodigoPorEmail> achar(String codigo, Tipo tipo) {
        if (codigo == null || codigo.isBlank() || codigo.length() > 100) return Optional.empty();
        return repository.findByHash(hash(codigo.trim())).filter(c -> tipo.name().equals(c.getTipo()));
    }

    /** Ainda não foi usado e está no prazo. */
    public static boolean vale(CodigoPorEmail c, LocalDateTime agora) {
        return c.getUsadoEm() == null && c.getValeAte() != null && c.getValeAte().isAfter(agora);
    }

    /** O código só vale para a conta enquanto ela tiver o email para onde ele foi. */
    public static boolean ehDaConta(CodigoPorEmail c, Usuario conta) {
        return c.getUsuarioId().equals(conta.getId()) && c.getEmail() != null && c.getEmail().equalsIgnoreCase(conta.getEmail());
    }

    /** Marca como usado. false se outro pedido usou antes: cada código vale uma vez só. */
    public boolean usar(CodigoPorEmail c) {
        return repository.usar(c.getId(), LocalDateTime.now()) == 1;
    }

    /** Os códigos daquele tipo da conta que ainda valiam deixam de valer (ex.: a senha foi trocada em Conta). */
    public void invalidar(Long usuarioId, Tipo tipo) {
        repository.invalidar(usuarioId, tipo.name(), LocalDateTime.now());
    }

    /** Uma vez por dia, às 3h20, apaga os códigos vencidos há mais de um dia. */
    @Scheduled(cron = "0 20 3 * * *")
    public void apagarVencidos() {
        int apagados = repository.apagarVencidosAntesDe(LocalDateTime.now().minusDays(1));
        if (apagados > 0) log.info("Códigos de email vencidos apagados: {}.", apagados);
    }

    /** 32 bytes aleatórios em Base64 para endereço (43 letras, sem "="). */
    static String novoCodigo() {
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** SHA-256 do código, em hexadecimal: é o que fica no banco. */
    static String hash(String codigo) {
        try {
            byte[] resumo = MessageDigest.getInstance("SHA-256").digest(codigo.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumo);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Este Java não tem SHA-256.", e);
        }
    }
}
