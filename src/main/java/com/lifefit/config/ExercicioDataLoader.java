package com.lifefit.config;

import com.lifefit.model.Exercicio;
import com.lifefit.repository.ExercicioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * O catálogo de exercícios, criado na subida: só acrescenta os que ainda não existem (pelo nome).
 * O gerador de treino (service/GeradorDeTreino) escolhe pelo nome, então renomear aqui pede mudar lá também.
 * Também dá a cada exercício o seu aparelho (`APARELHOS`), inclusive aos que já existiam.
 */
@Component
@RequiredArgsConstructor
public class ExercicioDataLoader implements CommandLineRunner {

    /** Medidos em tempo: as séries guardam segundos. Os que já existiam ganharam a medida na migração V9. */
    private static final Set<String> DE_TEMPO = Set.of("Prancha", "Prancha lateral", "Esteira", "Bicicleta ergométrica",
            "Elíptico", "Remo ergométrico", "Pular corda", "HIIT", "Corrida estacionária", "Escada (stair mill)", "Caminhada",
            "Bicicleta de spinning", "Corrida ao ar livre", "Natação", "Skipping");

    /**
     * O aparelho de cada exercício, para a tela mostrar o desenho dele (frontend/src/components/Aparelho.tsx).
     * Um aparelho novo aqui pede um desenho novo lá; exercício que não está aqui fica sem desenho.
     */
    private static final Map<String, List<String>> POR_APARELHO = Map.ofEntries(
            Map.entry("halteres", List.of("Supino reto com halteres", "Supino inclinado com halteres", "Crucifixo no banco", "Pullover",
                    "Crucifixo inclinado com halteres", "Remada unilateral com halter", "Afundo", "Passada",
                    "Agachamento búlgaro", "Desenvolvimento com halteres", "Desenvolvimento Arnold",
                    "Elevação lateral", "Elevação frontal", "Elevação posterior", "Crucifixo inverso",
                    "Encolhimento de ombros", "Elevação lateral sentado", "Rosca alternada", "Rosca martelo",
                    "Rosca concentrada", "Rosca inclinada com halteres", "Rosca punho", "Tríceps francês",
                    "Tríceps coice", "Tríceps testa com halteres")),
            Map.entry("kettlebell", List.of("Agachamento sumô", "Agachamento goblet")),
            Map.entry("anilha", List.of("Elevação frontal com anilha")),
            Map.entry("barra", List.of("Remada curvada com barra", "Levantamento terra", "Levantamento terra romeno", "Stiff",
                    "Desenvolvimento com barra", "Desenvolvimento militar", "Remada alta", "Rosca direta",
                    "Rosca 21", "Rosca inversa")),
            Map.entry("barra-w", List.of("Rosca direta com barra W", "Tríceps testa")),
            Map.entry("rack", List.of("Agachamento livre", "Agachamento frontal", "Bom dia")),
            Map.entry("smith", List.of("Agachamento no Smith", "Afundo no Smith", "Remada invertida")),
            Map.entry("supino", List.of("Supino reto com barra", "Supino inclinado com barra", "Supino declinado", "Supino fechado")),
            Map.entry("banco", List.of("Flexão inclinada", "Flexão declinada", "Subida no banco", "Tríceps banco")),
            Map.entry("hip-thrust", List.of("Elevação pélvica", "Elevação pélvica na máquina")),
            Map.entry("legpress", List.of("Leg press", "Leg press 45° unilateral", "Panturrilha no leg press")),
            Map.entry("hack", List.of("Hack squat")),
            Map.entry("extensora", List.of("Cadeira extensora", "Cadeira flexora")),
            Map.entry("mesa-flexora", List.of("Mesa flexora", "Flexora em pé")),
            Map.entry("panturrilha", List.of("Panturrilha em pé")),
            Map.entry("panturrilha-sentado", List.of("Panturrilha sentado")),
            Map.entry("abdutora", List.of("Cadeira abdutora", "Cadeira adutora")),
            Map.entry("polia", List.of("Crucifixo no cabo", "Crossover", "Crossover baixo", "Face pull", "Glúteo na polia",
                    "Elevação lateral no cabo", "Rosca no cabo", "Rosca martelo no cabo com corda", "Tríceps pulley",
                    "Tríceps corda", "Tríceps pulley inverso", "Tríceps francês no cabo", "Abdominal na polia")),
            Map.entry("puxada", List.of("Puxada frontal", "Puxada atrás", "Pulldown com triângulo", "Puxada supinada",
                    "Puxada com braços estendidos")),
            Map.entry("remada-baixa", List.of("Remada baixa no cabo", "Remada sentada com triângulo")),
            Map.entry("cavalinho", List.of("Remada cavalinho")),
            Map.entry("peck-deck", List.of("Peck deck", "Crucifixo inverso na máquina")),
            Map.entry("maquina-sentado", List.of("Supino reto na máquina", "Supino inclinado na máquina", "Remada na máquina",
                    "Desenvolvimento na máquina", "Tríceps na máquina", "Crunch na máquina")),
            Map.entry("scott", List.of("Rosca scott", "Rosca na máquina")),
            Map.entry("barra-fixa", List.of("Barra fixa", "Barra fixa supinada", "Barra fixa assistida", "Mergulho nas paralelas",
                    "Elevação de pernas na barra")),
            Map.entry("hiperextensao", List.of("Hiperextensão lombar")),
            Map.entry("colchonete", List.of("Flexão de braço", "Flexão diamante", "Superman", "Glúteo quatro apoios", "Abdominal supra",
                    "Abdominal infra", "Abdominal oblíquo", "Prancha", "Prancha lateral", "Elevação de pernas",
                    "Mountain climber", "Russian twist", "Abdominal bicicleta", "Abdominal remador",
                    "Prancha com toque no ombro", "Dead bug", "Abdominal canivete", "HIIT", "Corrida estacionária",
                    "Burpee", "Polichinelo", "Skipping", "Agachamento com salto")),
            Map.entry("roda", List.of("Roda abdominal")),
            Map.entry("corda", List.of("Pular corda")),
            Map.entry("esteira", List.of("Esteira")),
            Map.entry("bicicleta", List.of("Bicicleta ergométrica", "Bicicleta de spinning")),
            Map.entry("eliptico", List.of("Elíptico")),
            Map.entry("remo", List.of("Remo ergométrico")),
            Map.entry("escada", List.of("Escada (stair mill)")),
            Map.entry("tenis", List.of("Caminhada", "Corrida ao ar livre")),
            Map.entry("natacao", List.of("Natação")));

    /** O mesmo, do nome do exercício (em minúsculas) para o aparelho. */
    static final Map<String, String> APARELHOS = new HashMap<>();

    static {
        POR_APARELHO.forEach((aparelho, nomes) -> nomes.forEach(nome -> APARELHOS.put(nome.toLowerCase(Locale.ROOT), aparelho)));
    }

    private final ExercicioRepository exercicioRepository;

    @Override
    public void run(String... args) {
        cadastrar("Peito",
                "Supino reto com barra",
                "Supino reto com halteres",
                "Supino inclinado com barra",
                "Supino inclinado com halteres",
                "Supino declinado",
                "Crucifixo no banco",
                "Crucifixo no cabo",
                "Crossover",
                "Peck deck",
                "Flexão de braço",
                "Flexão diamante",
                "Pullover");

        cadastrar("Costas",
                "Puxada frontal",
                "Puxada atrás",
                "Remada curvada com barra",
                "Remada unilateral com halter",
                "Remada cavalinho",
                "Remada baixa no cabo",
                "Barra fixa",
                "Barra fixa supinada",
                "Levantamento terra",
                "Levantamento terra romeno",
                "Face pull",
                "Pulldown com triângulo",
                "Superman");

        cadastrar("Pernas",
                "Agachamento livre",
                "Agachamento no Smith",
                "Agachamento búlgaro",
                "Leg press",
                "Hack squat",
                "Afundo",
                "Passada",
                "Cadeira extensora",
                "Mesa flexora",
                "Stiff",
                "Elevação pélvica",
                "Panturrilha em pé",
                "Panturrilha sentado",
                "Agachamento sumô",
                "Cadeira abdutora",
                "Cadeira adutora");

        cadastrar("Ombros",
                "Desenvolvimento com barra",
                "Desenvolvimento com halteres",
                "Desenvolvimento Arnold",
                "Elevação lateral",
                "Elevação frontal",
                "Elevação posterior",
                "Remada alta",
                "Crucifixo inverso",
                "Encolhimento de ombros",
                "Desenvolvimento militar");

        cadastrar("Bíceps",
                "Rosca direta",
                "Rosca alternada",
                "Rosca martelo",
                "Rosca scott",
                "Rosca concentrada",
                "Rosca no cabo",
                "Rosca 21",
                "Rosca inversa");

        cadastrar("Tríceps",
                "Tríceps pulley",
                "Tríceps testa",
                "Tríceps francês",
                "Tríceps coice",
                "Tríceps banco",
                "Mergulho nas paralelas",
                "Tríceps corda",
                "Supino fechado");

        cadastrar("Abdômen",
                "Abdominal supra",
                "Abdominal infra",
                "Abdominal oblíquo",
                "Prancha",
                "Prancha lateral",
                "Elevação de pernas",
                "Mountain climber",
                "Crunch na máquina",
                "Russian twist",
                "Abdominal na polia");

        cadastrar("Cardio",
                "Esteira",
                "Bicicleta ergométrica",
                "Elíptico",
                "Remo ergométrico",
                "Pular corda",
                "HIIT",
                "Corrida estacionária",
                "Burpee",
                "Polichinelo",
                "Escada (stair mill)",
                "Caminhada");

        // Acrescentados em 20/11/2026, a pedido do dono. O loader só cria os que faltam, então os antigos não mudam.
        cadastrar("Peito",
                "Supino reto na máquina",
                "Supino inclinado na máquina",
                "Crucifixo inclinado com halteres",
                "Crossover baixo",
                "Flexão inclinada",
                "Flexão declinada");

        cadastrar("Costas",
                "Remada na máquina",
                "Remada sentada com triângulo",
                "Puxada supinada",
                "Puxada com braços estendidos",
                "Remada invertida",
                "Hiperextensão lombar",
                "Barra fixa assistida");

        cadastrar("Pernas",
                "Agachamento goblet",
                "Agachamento frontal",
                "Afundo no Smith",
                "Subida no banco",
                "Cadeira flexora",
                "Flexora em pé",
                "Elevação pélvica na máquina",
                "Glúteo na polia",
                "Glúteo quatro apoios",
                "Leg press 45° unilateral",
                "Panturrilha no leg press",
                "Bom dia");

        cadastrar("Ombros",
                "Desenvolvimento na máquina",
                "Elevação lateral no cabo",
                "Elevação lateral sentado",
                "Elevação frontal com anilha",
                "Crucifixo inverso na máquina");

        cadastrar("Bíceps",
                "Rosca direta com barra W",
                "Rosca martelo no cabo com corda",
                "Rosca inclinada com halteres",
                "Rosca na máquina",
                "Rosca punho");

        cadastrar("Tríceps",
                "Tríceps pulley inverso",
                "Tríceps francês no cabo",
                "Tríceps na máquina",
                "Tríceps testa com halteres");

        cadastrar("Abdômen",
                "Abdominal bicicleta",
                "Abdominal remador",
                "Elevação de pernas na barra",
                "Prancha com toque no ombro",
                "Dead bug",
                "Abdominal canivete",
                "Roda abdominal");

        cadastrar("Cardio",
                "Bicicleta de spinning",
                "Corrida ao ar livre",
                "Natação",
                "Skipping",
                "Agachamento com salto");

        atualizarAparelhos();
    }

    /** Dá o aparelho aos exercícios que ainda não têm (ou têm outro), sem mexer nos que já estão certos. */
    private void atualizarAparelhos() {
        List<Exercicio> mudados = new ArrayList<>();
        for (Exercicio exercicio : exercicioRepository.findAll()) {
            String aparelho = exercicio.getNome() == null ? null : APARELHOS.get(exercicio.getNome().toLowerCase(Locale.ROOT));
            if (aparelho != null && !aparelho.equals(exercicio.getAparelho())) {
                exercicio.setAparelho(aparelho);
                mudados.add(exercicio);
            }
        }
        if (!mudados.isEmpty()) {
            exercicioRepository.saveAll(mudados);
        }
    }

    private void cadastrar(String categoria, String... nomes) {
        for (String nome : nomes) {
            if (exercicioRepository.existsByNomeIgnoreCase(nome)) {
                continue;
            }
            Exercicio exercicio = new Exercicio();
            exercicio.setNome(nome);
            exercicio.setCategoria(categoria);
            exercicio.setDescricao("Exercício de " + categoria.toLowerCase());
            exercicio.setMedida(DE_TEMPO.contains(nome) ? Exercicio.TEMPO : Exercicio.REPETICOES);
            exercicio.setAparelho(APARELHOS.get(nome.toLowerCase(Locale.ROOT)));
            exercicioRepository.save(exercicio);
        }
    }
}
