package com.lifefit.service;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Liga a CifraDeMensagens ao JPA: cifra ao gravar e decifra ao ler, então o resto do código só vê texto legível.
 * Usado em Mensagem.mensagem.
 */
@Slf4j
@Component
@Converter
@RequiredArgsConstructor
public class TextoCifrado implements AttributeConverter<String, String> {

    /** O que aparece no lugar de uma mensagem que não decifra (não deveria acontecer: a subida confere a chave). */
    public static final String ILEGIVEL = "Não foi possível ler esta mensagem.";

    private final CifraDeMensagens cifra;

    @Override
    public String convertToDatabaseColumn(String texto) {
        return cifra.cifrar(texto);
    }

    @Override
    public String convertToEntityAttribute(String guardado) {
        try {
            return cifra.decifrar(guardado);
        } catch (IllegalStateException e) {
            log.error("Mensagem que não decifra com a chave atual (LIFEFIT_CHAVE_MENSAGENS).", e);
            return ILEGIVEL;
        }
    }
}
