package com.lifefit.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limite de tentativas por janela de tempo (contra adivinhar senha e contra excesso de pedidos), em memória.
 * Cada chave junta o que se quer limitar, como "login-email:fulano@x.com" ou "api-ip:1.2.3.4".
 * Fica na memória deste servidor: reiniciar zera a contagem, e com mais de um servidor cada um conta o seu.
 */
@Component
public class LimiteDeTentativas {

    /** A janela mais longa usada no app; a limpeza tira o que já passou dela. */
    private static final Duration MAIOR_JANELA = Duration.ofHours(1);

    private final Map<String, Deque<Instant>> tentativas = new ConcurrentHashMap<>();

    /**
     * Quantos segundos faltam para a chave poder tentar de novo, ou 0 se pode agora. Não conta uma tentativa:
     * serve para conferir antes (o login só conta as que erram).
     */
    public long esperaPara(String chave, int maximo, Duration janela) {
        Deque<Instant> fila = tentativas.get(chave);
        if (fila == null) return 0;
        synchronized (fila) {
            Instant agora = Instant.now();
            descartarAntigas(fila, agora.minus(janela));
            if (fila.size() < maximo) return 0;
            return Math.max(1, Duration.between(agora, fila.peekFirst().plus(janela)).toSeconds());
        }
    }

    /** Conta uma tentativa. */
    public void contar(String chave) {
        Deque<Instant> fila = tentativas.computeIfAbsent(chave, c -> new ArrayDeque<>());
        synchronized (fila) {
            fila.addLast(Instant.now());
        }
    }

    /** Confere e conta numa vez só: devolve os segundos de espera (e não conta) ou 0 (e conta). */
    public long tentar(String chave, int maximo, Duration janela) {
        Deque<Instant> fila = tentativas.computeIfAbsent(chave, c -> new ArrayDeque<>());
        synchronized (fila) {
            Instant agora = Instant.now();
            descartarAntigas(fila, agora.minus(janela));
            if (fila.size() >= maximo) {
                return Math.max(1, Duration.between(agora, fila.peekFirst().plus(janela)).toSeconds());
            }
            fila.addLast(agora);
            return 0;
        }
    }

    /**
     * Desconta a tentativa mais recente da chave. Usado com `tentar`, que conta antes de conferir a senha (para que
     * muitos pedidos ao mesmo tempo não passem juntos pela conferência): quando a senha está certa, devolve a vaga.
     */
    public void devolver(String chave) {
        Deque<Instant> fila = tentativas.get(chave);
        if (fila == null) return;
        synchronized (fila) {
            fila.pollLast();
        }
    }

    /** Esquece a chave (o login certo zera os erros daquele email). */
    public void zerar(String chave) {
        tentativas.remove(chave);
    }

    /** "Tente de novo em 3 minutos." para a mensagem de erro. */
    public static String tenteDeNovo(long segundos) {
        long minutos = Math.max(1, (segundos + 59) / 60);
        return "Muitas tentativas. Tente de novo em " + minutos + (minutos == 1 ? " minuto." : " minutos.");
    }

    @Scheduled(fixedDelay = 10 * 60 * 1000)
    void limpar() {
        Instant limite = Instant.now().minus(MAIOR_JANELA);
        tentativas.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                descartarAntigas(e.getValue(), limite);
                return e.getValue().isEmpty();
            }
        });
    }

    private static void descartarAntigas(Deque<Instant> fila, Instant antesDe) {
        while (!fila.isEmpty() && fila.peekFirst().isBefore(antesDe)) fila.pollFirst();
    }
}
