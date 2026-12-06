package com.lifefit.dto;

import com.lifefit.model.Usuario;

import java.math.BigDecimal;
import java.util.List;

/**
 * O que qualquer visitante pode ver de um profissional. Sem email, senha nem dados físicos.
 * `locais`: onde atende presencialmente (vazio = só online, ou quando quem monta não carregou os locais).
 */
public record ProfissionalDto(
        Long id,
        String nome,
        String tipo,
        String foto,
        String especialidade,
        String bio,
        BigDecimal precoMensal,
        List<LocalDto> locais) {

    public static ProfissionalDto de(Usuario u) {
        return de(u, List.of());
    }

    public static ProfissionalDto de(Usuario u, List<LocalDto> locais) {
        return new ProfissionalDto(
                u.getId(),
                u.getNome(),
                u.getTipo(),
                u.getFoto() != null ? "/uploads/" + u.getFoto() : null,
                u.getEspecialidade(),
                u.getBio(),
                u.getPrecoMensal(),
                locais);
    }
}
