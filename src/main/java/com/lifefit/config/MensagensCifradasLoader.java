package com.lifefit.config;

import com.lifefit.service.CifraDeMensagens;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Na subida, duas coisas com o texto das mensagens (cifrado desde 20/11/2026, ver CifraDeMensagens):
 * 1. Confere se a chave atual abre a mensagem cifrada mais recente. Se não abre, o servidor não sobe: com a
 *    chave errada, as mensagens antigas não apareceriam e as novas sairiam cifradas com outra chave.
 * 2. Cifra as mensagens ainda em texto puro: as de antes da cifra e as que um servidor antigo tenha gravado.
 * Roda depois das migrações (Flyway) e antes de o servidor aceitar conexões, diferente dos outros loaders
 * (CommandLineRunner, que rodam com o servidor já no ar): com a chave errada, nenhum pedido chega a ser atendido.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MensagensCifradasLoader implements SmartInitializingSingleton {

    private final JdbcTemplate jdbc;
    private final CifraDeMensagens cifra;

    @Override
    public void afterSingletonsInstantiated() {
        conferirChave();
        cifrarAsEmTextoPuro();
    }

    private void conferirChave() {
        List<String> amostra = jdbc.queryForList(
                "SELECT mensagem FROM mensagens WHERE mensagem LIKE ? ORDER BY id DESC LIMIT 1",
                String.class, CifraDeMensagens.PREFIXO + "%");
        if (amostra.isEmpty()) return;
        try {
            cifra.decifrar(amostra.get(0));
        } catch (IllegalStateException e) {
            throw new IllegalStateException("A chave das mensagens (LIFEFIT_CHAVE_MENSAGENS) não é a que cifrou as"
                    + " mensagens do banco. Volte a chave de antes; com outra, as mensagens guardadas não abrem.", e);
        }
    }

    private void cifrarAsEmTextoPuro() {
        List<Map<String, Object>> linhas = jdbc.queryForList(
                "SELECT id, mensagem FROM mensagens WHERE mensagem IS NOT NULL AND mensagem NOT LIKE ?",
                CifraDeMensagens.PREFIXO + "%");
        int cifradas = 0;
        for (Map<String, Object> linha : linhas) {
            String texto = (String) linha.get("mensagem");
            if (texto.startsWith(CifraDeMensagens.PREFIXO)) continue;
            jdbc.update("UPDATE mensagens SET mensagem = ? WHERE id = ?", cifra.cifrar(texto), linha.get("id"));
            cifradas++;
        }
        if (cifradas > 0) log.info("Mensagens em texto puro cifradas agora: {}.", cifradas);
    }
}
