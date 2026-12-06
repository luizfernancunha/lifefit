package com.lifefit.dto;

import com.lifefit.model.LocalDeAtendimento;

/** Um lugar onde o profissional atende presencialmente, como aparece no perfil público. */
public record LocalDto(
        Long id,
        String tipo,
        String nome,
        Long academiaId,
        String endereco,
        String bairro,
        String cidade,
        String uf,
        double latitude,
        double longitude,
        String observacao) {

    public static LocalDto de(LocalDeAtendimento l) {
        return new LocalDto(l.getId(), l.getTipo(), l.getNome(), l.getAcademiaId(), l.getEndereco(), l.getBairro(),
                l.getCidade(), l.getUf(), l.getLatitude().doubleValue(), l.getLongitude().doubleValue(),
                l.getObservacao());
    }
}
