package com.lifefit.config;

import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Na subida:
 * 1. Profissionais de antes da aprovação existir (aprovacao nula) ficam APROVADO, para não sumirem da lista.
 * 2. Quem é admin passa a ser exatamente quem está em lifefit.admins (emails separados por vírgula) E tem a conta
 *    ligada ao Google (email confirmado). Conta só com senha nunca vira admin.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AprovacaoLoader implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;

    @Value("${lifefit.admins:}")
    private String admins;

    @Override
    public void run(String... args) {
        Set<String> emails = Arrays.stream(admins.split(","))
                .map(String::trim).map(String::toLowerCase).filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());

        for (Usuario u : usuarioRepository.findAll()) {
            boolean mudou = false;
            if (u.ehProfissional() && u.getAprovacao() == null) {
                u.setAprovacao("APROVADO");
                mudou = true;
            }
            boolean naLista = u.getEmail() != null && emails.contains(u.getEmail().toLowerCase());
            // O cadastro com senha não confirma o email: qualquer um poderia criar a conta com o email do admin (que é
            // público, é o contato da equipe) antes da equipe e virar admin na próxima subida. Só vale a conta ligada ao
            // Google, que confirmou que o email é de quem entrou (EntrarComGoogle exige email_verified).
            boolean deveSerAdmin = naLista && u.getGoogleId() != null;
            if (naLista && !deveSerAdmin) {
                log.warn("A conta {} está em lifefit.admins, mas não entra pelo Google: não vira admin. "
                        + "Entre nela com o Google (Entrar com o Google) e reinicie.", u.getId());
            }
            if (deveSerAdmin != Boolean.TRUE.equals(u.getAdmin())) {
                u.setAdmin(deveSerAdmin);
                mudou = true;
            }
            if (mudou) usuarioRepository.save(u);
        }
        if (emails.isEmpty()) log.warn("Nenhum admin configurado (lifefit.admins): ninguém aprova profissionais.");
    }
}
