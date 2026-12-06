package com.lifefit.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Cifra o texto das mensagens antes de ir para o banco (AES-256-GCM), com a chave de LIFEFIT_CHAVE_MENSAGENS.
 * Quem abre o banco, ou uma cópia dele, sem a chave vê só letras embaralhadas, e uma mensagem mexida no banco
 * não decifra. O servidor decifra para mostrar na tela: protege o banco, não é "de ponta a ponta".
 * Guardado: "cifra1:" + Base64(12 bytes sorteados + texto cifrado + etiqueta de 16 bytes). O "1" é a versão,
 * para um dia trocar de chave sem perder as antigas.
 * Sem a chave o servidor não sobe; perdida a chave, as mensagens não voltam.
 */
@Component
public class CifraDeMensagens {

    public static final String PREFIXO = "cifra1:";
    private static final String ALGORITMO = "AES/GCM/NoPadding";
    private static final int BYTES_SORTEADOS = 12;
    private static final int BITS_DA_ETIQUETA = 128;
    private static final String COMO_RESOLVER = " Ponha em LIFEFIT_CHAVE_MENSAGENS (variável de ambiente ou segredos.properties)"
            + " 32 bytes aleatórios em Base64; o comando para gerar está em segredos.exemplo.properties."
            + " Se já houve uma chave, use a mesma: com outra, as mensagens guardadas não abrem.";

    private final SecretKeySpec chave;
    private final SecureRandom sorteio = new SecureRandom();

    public CifraDeMensagens(@Value("${lifefit.chave-mensagens:}") String chaveEmBase64) {
        this.chave = new SecretKeySpec(lerChave(chaveEmBase64), "AES");
    }

    private static byte[] lerChave(String base64) {
        if (base64 == null || base64.isBlank()) {
            throw new IllegalStateException("Falta a chave que cifra as mensagens." + COMO_RESOLVER);
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(base64.strip());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("A chave que cifra as mensagens não está em Base64." + COMO_RESOLVER);
        }
        if (bytes.length != 32) {
            throw new IllegalStateException("A chave que cifra as mensagens precisa ter 32 bytes; esta tem "
                    + bytes.length + "." + COMO_RESOLVER);
        }
        return bytes;
    }

    public String cifrar(String texto) {
        if (texto == null) return null;
        try {
            byte[] sorteados = new byte[BYTES_SORTEADOS];
            sorteio.nextBytes(sorteados);
            Cipher cifra = Cipher.getInstance(ALGORITMO);
            cifra.init(Cipher.ENCRYPT_MODE, chave, new GCMParameterSpec(BITS_DA_ETIQUETA, sorteados));
            byte[] cifrado = cifra.doFinal(texto.getBytes(StandardCharsets.UTF_8));
            byte[] tudo = new byte[sorteados.length + cifrado.length];
            System.arraycopy(sorteados, 0, tudo, 0, sorteados.length);
            System.arraycopy(cifrado, 0, tudo, sorteados.length, cifrado.length);
            return PREFIXO + Base64.getEncoder().encodeToString(tudo);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Não foi possível cifrar a mensagem.", e);
        }
    }

    /**
     * O texto legível. O que não começa com o prefixo é mensagem de antes da cifra e volta como está.
     * Lança IllegalStateException se não decifra (chave errada ou texto mexido no banco).
     */
    public String decifrar(String guardado) {
        if (guardado == null || !guardado.startsWith(PREFIXO)) return guardado;
        try {
            byte[] tudo = Base64.getDecoder().decode(guardado.substring(PREFIXO.length()));
            if (tudo.length <= BYTES_SORTEADOS) throw new IllegalStateException("Mensagem cifrada incompleta.");
            Cipher cifra = Cipher.getInstance(ALGORITMO);
            cifra.init(Cipher.DECRYPT_MODE, chave, new GCMParameterSpec(BITS_DA_ETIQUETA, tudo, 0, BYTES_SORTEADOS));
            byte[] texto = cifra.doFinal(tudo, BYTES_SORTEADOS, tudo.length - BYTES_SORTEADOS);
            return new String(texto, StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("A mensagem não decifra com a chave atual.", e);
        }
    }
}
