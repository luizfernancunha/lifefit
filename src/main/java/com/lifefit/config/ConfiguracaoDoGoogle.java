package com.lifefit.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.stereotype.Component;

/**
 * Credenciais do "Entrar com o Google" (um ID do cliente OAuth criado pelo dono no Google Cloud Console), vindas de
 * LIFEFIT_GOOGLE_ID e LIFEFIT_GOOGLE_SEGREDO (variável de ambiente ou segredos.properties), nunca do código.
 * Sem as duas, o botão não aparece e as rotas do Google não existem (SecurityConfig).
 */
@Component
public class ConfiguracaoDoGoogle {

    private final String id;
    private final String segredo;

    public ConfiguracaoDoGoogle(@Value("${lifefit.google.id:}") String id,
                                @Value("${lifefit.google.segredo:}") String segredo) {
        this.id = id == null ? "" : id.trim();
        this.segredo = segredo == null ? "" : segredo.trim();
    }

    public boolean ativo() {
        return !id.isEmpty() && !segredo.isEmpty();
    }

    /**
     * O Google como provedor OpenID Connect, pedindo só nome, email e o identificador da conta (openid, email,
     * profile). O endereço de volta é {site}/login/oauth2/code/google, que o dono cadastra no Google Cloud.
     */
    public ClientRegistrationRepository registros() {
        return new InMemoryClientRegistrationRepository(CommonOAuth2Provider.GOOGLE.getBuilder("google")
                .clientId(id)
                .clientSecret(segredo)
                .scope("openid", "email", "profile")
                .build());
    }
}
