package com.lifefit.service;

import com.lifefit.model.Alimento;
import com.lifefit.repository.AlimentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * A tabela de alimentos fica em memória (são algumas centenas de linhas e só mudam por migração)
 * e a busca ignora acento, maiúscula e palavras como "de" e "com".
 */
@Component
@RequiredArgsConstructor
public class CatalogoDeAlimentos {

    private static final Set<String> PALAVRAS_VAZIAS = Set.of("de", "da", "do", "das", "dos", "e", "a", "o", "as", "os", "em", "na", "no", "com");

    private final AlimentoRepository repository;

    private volatile List<Indexado> indice;
    private volatile Map<Long, Alimento> porId;

    private record Indexado(Alimento alimento, String normalizado, List<String> palavras) {}

    /** Valores de uma porção, arredondados para uma casa. */
    public record Valores(double kcal, double proteina, double carboidrato, double gordura) {
        public static final Valores ZERO = new Valores(0, 0, 0, 0);

        public Valores mais(Valores outro) {
            return new Valores(kcal + outro.kcal, proteina + outro.proteina, carboidrato + outro.carboidrato, gordura + outro.gordura);
        }

        public Valores arredondado() {
            return new Valores(umaCasa(kcal), umaCasa(proteina), umaCasa(carboidrato), umaCasa(gordura));
        }
    }

    public static Valores porcao(Alimento alimento, double gramas) {
        double fator = gramas / 100.0;
        return new Valores(alimento.getKcal() * fator, alimento.getProteina() * fator,
                alimento.getCarboidrato() * fator, alimento.getGordura() * fator).arredondado();
    }

    /** Todas as palavras precisam aparecer no nome, como começo de palavra ("pao fran" acha "Pão, trigo, francês"). */
    public List<Alimento> buscar(String texto, int limite) {
        List<String> termos = palavras(texto).stream().filter(p -> !PALAVRAS_VAZIAS.contains(p)).toList();
        if (termos.isEmpty()) return List.of();
        String primeiro = termos.get(0);
        return indice().stream()
                .filter(i -> termos.stream().allMatch(t -> casa(i, t)))
                .sorted(Comparator.comparingInt((Indexado i) -> casaPalavra(i.palavras().get(0), primeiro) ? 0 : 1)
                        .thenComparingInt(i -> i.palavras().size())
                        .thenComparing(Indexado::normalizado))
                .limit(limite)
                .map(Indexado::alimento)
                .toList();
    }

    public Optional<Alimento> porId(Long id) {
        return id == null ? Optional.empty() : Optional.ofNullable(mapa().get(id));
    }

    public Map<Long, Alimento> porIds(Collection<Long> ids) {
        Map<Long, Alimento> todos = mapa();
        return ids.stream().distinct().filter(todos::containsKey).collect(Collectors.toMap(Function.identity(), todos::get));
    }

    private static boolean casa(Indexado item, String termo) {
        return item.palavras().stream().anyMatch(palavra -> casaPalavra(palavra, termo));
    }

    /** "ovos" também acha "Ovo"; "bananas", "Banana". */
    private static boolean casaPalavra(String palavra, String termo) {
        if (palavra.startsWith(termo)) return true;
        return termo.length() > 3 && termo.endsWith("s") && palavra.startsWith(termo.substring(0, termo.length() - 1));
    }

    private List<Indexado> indice() {
        List<Indexado> atual = indice;
        if (atual == null) {
            synchronized (this) {
                if (indice == null) {
                    List<Alimento> todos = repository.findAll();
                    porId = todos.stream().collect(Collectors.toUnmodifiableMap(Alimento::getId, Function.identity()));
                    indice = todos.stream()
                            .map(a -> new Indexado(a, normalizar(a.getNome()), palavras(a.getNome())))
                            .filter(i -> !i.palavras().isEmpty())
                            .toList();
                }
                atual = indice;
            }
        }
        return atual;
    }

    private Map<Long, Alimento> mapa() {
        indice();
        return porId;
    }

    public static String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    static List<String> palavras(String texto) {
        if (texto == null) return List.of();
        return Arrays.stream(normalizar(texto).split("[^a-z0-9]+")).filter(p -> !p.isEmpty()).toList();
    }

    private static double umaCasa(double valor) {
        return Math.round(valor * 10) / 10.0;
    }
}
