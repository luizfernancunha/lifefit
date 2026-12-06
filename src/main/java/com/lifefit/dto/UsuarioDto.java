package com.lifefit.dto;

import com.lifefit.model.Usuario;

/** O que a API devolve sobre um usuário. Nunca inclui a senha. */
public record UsuarioDto(
        Long id,
        String nome,
        String email,
        String tipo,
        String foto,
        Long meuTreinadorId,
        Long meuNutricionistaId,
        /** PENDENTE, APROVADO ou RECUSADO para profissional; nulo para aluno. */
        String aprovacao,
        boolean admin,
        /** Falta aceitar os termos em vigor (ou, aluno, autorizar os dados de saúde): o front mostra a tela de aceite. */
        boolean termosPendentes,
        /** Tem senha do Life Fit. false na conta criada pelo Google que ainda não criou uma. */
        boolean temSenha,
        /** Entra também pelo Google. */
        boolean entraComGoogle,
        /** Já provou que o email é dela (link do email, senha nova por email ou Google). */
        boolean emailConfirmado) {

    public static UsuarioDto de(Usuario u) {
        return new UsuarioDto(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getTipo(),
                u.getFoto() != null ? "/uploads/" + u.getFoto() : null,
                u.getMeuTreinadorId(),
                u.getMeuNutricionistaId(),
                u.getAprovacao(),
                Boolean.TRUE.equals(u.getAdmin()),
                u.termosPendentes(),
                u.temSenha(),
                u.getGoogleId() != null,
                u.emailConfirmado());
    }
}
