package com.lifefit.service;

import com.lifefit.model.MetaDieta;
import com.lifefit.model.Usuario;
import com.lifefit.repository.MetaDietaRepository;
import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.Set;

/**
 * Meta diária de calorias, macronutrientes e água. Vale a do nutricionista; sem ela, a calculada
 * pelos dados do aluno; sem dados, nenhuma.
 */
@Component
@RequiredArgsConstructor
public class MetasDoAluno {

    public static final Set<String> NIVEIS = Set.of("SEDENTARIO", "LEVE", "MODERADO", "INTENSO", "MUITO_INTENSO");
    public static final Set<String> OBJETIVOS = Set.of("PERDER", "MANTER", "GANHAR");

    private final MetaDietaRepository metaRepository;
    private final UsuarioRepository usuarioRepository;

    /** `origem`: NUTRICIONISTA, CALCULADA ou SEM_DADOS (aí os números vêm nulos). */
    public record MetaDto(Integer kcal, Integer proteina, Integer carboidrato, Integer gordura, Integer aguaMl,
                          String origem, String definidaPor) {}

    public record Calculada(int kcal, int proteina, int carboidrato, int gordura, int aguaMl) {}

    public MetaDto efetiva(Usuario aluno) {
        Optional<MetaDieta> propria = metaRepository.findByAlunoId(aluno.getId());
        if (propria.isPresent()) {
            MetaDieta m = propria.get();
            String quem = m.getNutricionistaId() == null ? null
                    : usuarioRepository.findById(m.getNutricionistaId()).map(Usuario::getNome).orElse(null);
            return new MetaDto(m.getKcal(), m.getProteina(), m.getCarboidrato(), m.getGordura(), m.getAguaMl(), "NUTRICIONISTA", quem);
        }
        return calculada(aluno)
                .map(c -> new MetaDto(c.kcal(), c.proteina(), c.carboidrato(), c.gordura(), c.aguaMl(), "CALCULADA", null))
                .orElse(new MetaDto(null, null, null, null, null, "SEM_DADOS", null));
    }

    public Optional<Calculada> calculada(Usuario aluno) {
        return calcular(aluno.getSexo(), aluno.getIdade(), aluno.getAlturaCm(), aluno.getPeso(),
                aluno.getNivelAtividade(), aluno.getObjetivo());
    }

    /**
     * Estimativa de referência, não prescrição: gasto basal pela fórmula de Mifflin-St Jeor vezes o fator
     * de atividade; perder tira 500 kcal e ganhar soma 300, sem descer de 1200 (F) ou 1500 (M).
     * Proteína 1,6 g por kg (até 30% das calorias), gordura 25% das calorias, carboidrato o resto.
     * Água 35 ml por kg, de 250 em 250 ml, entre 1,5 e 5 litros.
     */
    static Optional<Calculada> calcular(String sexo, Integer idade, Integer alturaCm, Double peso, String nivel, String objetivo) {
        if (sexo == null || idade == null || alturaCm == null || peso == null || nivel == null || objetivo == null) {
            return Optional.empty();
        }
        double fator = switch (nivel) {
            case "SEDENTARIO" -> 1.2;
            case "LEVE" -> 1.375;
            case "MODERADO" -> 1.55;
            case "INTENSO" -> 1.725;
            case "MUITO_INTENSO" -> 1.9;
            default -> 0;
        };
        if (fator == 0 || !OBJETIVOS.contains(objetivo) || !("M".equals(sexo) || "F".equals(sexo))) return Optional.empty();

        boolean homem = "M".equals(sexo);
        double basal = 10 * peso + 6.25 * alturaCm - 5 * idade + (homem ? 5 : -161);
        double gasto = basal * fator;
        double alvo = switch (objetivo) {
            case "PERDER" -> gasto - 500;
            case "GANHAR" -> gasto + 300;
            default -> gasto;
        };
        int kcal = (int) Math.round(Math.max(alvo, homem ? 1500 : 1200) / 10.0) * 10;
        int proteina = (int) Math.round(Math.min(1.6 * peso, 0.30 * kcal / 4));
        int gordura = (int) Math.round(0.25 * kcal / 9);
        int carboidrato = (int) Math.max(0, Math.round((kcal - proteina * 4 - gordura * 9) / 4.0));
        int agua = (int) Math.min(5000, Math.max(1500, Math.round(35 * peso / 250) * 250));
        return Optional.of(new Calculada(kcal, proteina, carboidrato, gordura, agua));
    }
}
