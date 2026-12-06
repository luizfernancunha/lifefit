package com.lifefit.service;

import com.lifefit.model.Exercicio;
import com.lifefit.model.FichaSerie;
import com.lifefit.model.Usuario;
import com.lifefit.repository.ExercicioRepository;
import com.lifefit.service.FichasDeTreino.FichaRequest;
import com.lifefit.service.FichasDeTreino.ItemRequest;
import com.lifefit.service.FichasDeTreino.SerieAlvoRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Gerador de treino do app. Monta fichas por regras fixas, todas escritas aqui, a partir das respostas do aluno
 * (dias por semana, experiência, onde treina e quanto tempo tem) e de "Meus dados" (idade, peso, altura, nível de
 * atividade e objetivo). Não é inteligência artificial nem prescrição de um profissional: a tela mostra as regras
 * que pesaram em cada caso (`motivos`) e avisa que é uma sugestão geral. O sexo não entra: não muda os exercícios.
 * As mesmas respostas, com os mesmos dados, dão sempre o mesmo treino; por isso salvar gera de novo o que a prévia
 * mostrou, em vez de confiar no que a tela manda de volta.
 */
@Service
@RequiredArgsConstructor
public class GeradorDeTreino {

    public static final Set<String> EXPERIENCIAS = Set.of("INICIANTE", "INTERMEDIARIO", "AVANCADO");
    public static final Set<String> LOCAIS = Set.of("ACADEMIA", "CASA_HALTERES", "CASA");
    public static final List<Integer> MINUTOS = List.of(30, 45, 60, 90);

    private final ExercicioRepository exercicioRepository;

    /** O que o aluno responde na tela do gerador. */
    public record Respostas(Integer dias, String experiencia, String local, Integer minutos) {}

    /** As fichas sugeridas e as regras que pesaram, em frases para a tela. */
    public record Sugestao(List<FichaRequest> fichas, List<String> motivos) {}

    /** O que há de errado nas respostas, ou null. */
    public static String validar(Respostas r) {
        if (r == null || r.dias() == null || r.dias() < 2 || r.dias() > 6) return "Escolha de 2 a 6 dias por semana.";
        if (r.experiencia() == null || !EXPERIENCIAS.contains(r.experiencia())) return "Escolha a sua experiência.";
        if (r.local() == null || !LOCAIS.contains(r.local())) return "Escolha onde você vai treinar.";
        if (r.minutos() == null || !MINUTOS.contains(r.minutos())) return "Escolha quanto tempo você tem por treino.";
        return null;
    }

    /** O que falta em "Meus dados" para gerar. O sexo não está aqui de propósito: o gerador não usa. */
    public static List<String> faltaEmMeusDados(Usuario u) {
        List<String> faltam = new ArrayList<>();
        if (u.getIdade() == null) faltam.add("idade");
        if (u.getAlturaCm() == null) faltam.add("altura");
        if (u.getPeso() == null) faltam.add("peso");
        if (u.getNivelAtividade() == null) faltam.add("nível de atividade");
        if (u.getObjetivo() == null) faltam.add("objetivo");
        return faltam;
    }

    // ---------- o que o gerador sabe de cada exercício ----------

    private enum Grupo { PEITO, COSTAS, OMBROS, BICEPS, TRICEPS, QUADRICEPS, POSTERIOR, GLUTEOS, PANTURRILHA, ABDOMEN }

    /** Onde dá para fazer: só na academia; com um par de halteres (em casa ou na academia); com o corpo (em qualquer lugar). */
    private enum Onde { ACADEMIA, HALTERES, CORPO }

    /** O que a vaga da ficha pede: exercício composto (várias articulações), isolado, ou qualquer um do grupo. */
    private enum Papel { COMPOSTO, ISOLADO, QUALQUER }

    /**
     * Um exercício do catálogo (pelo nome, como no ExercicioDataLoader) e o que o gerador precisa saber dele.
     * impacto: tem salto ou corrida. tecnico: pede técnica ou força de base (levantamento terra, barra fixa...).
     * emCasa: observação que entra na ficha quando o treino é em casa (como adaptar sem banco, por exemplo).
     */
    private record Opcao(String nome, Grupo grupo, Onde onde, boolean composto, boolean impacto, boolean tecnico, String emCasa) {}

    private static Opcao op(String nome, Grupo grupo, Onde onde, boolean composto) {
        return new Opcao(nome, grupo, onde, composto, false, false, null);
    }

    private static Opcao tecnico(String nome, Grupo grupo, boolean composto) {
        return new Opcao(nome, grupo, Onde.ACADEMIA, composto, false, true, null);
    }

    private static Opcao emCasa(String nome, Grupo grupo, Onde onde, boolean composto, String observacao) {
        return new Opcao(nome, grupo, onde, composto, false, false, observacao);
    }

    /** Em cada grupo, na ordem de preferência: os primeiros que servem são os escolhidos. */
    private static final List<Opcao> OPCOES = List.of(
            emCasa("Supino reto com halteres", Grupo.PEITO, Onde.HALTERES, true, "Deitado no chão, se não tiver banco."),
            op("Supino inclinado com halteres", Grupo.PEITO, Onde.ACADEMIA, true),
            op("Supino reto com barra", Grupo.PEITO, Onde.ACADEMIA, true),
            emCasa("Flexão de braço", Grupo.PEITO, Onde.CORPO, true, "Com os joelhos no chão, se ficar pesado."),
            emCasa("Crucifixo no banco", Grupo.PEITO, Onde.HALTERES, false, "Deitado no chão, se não tiver banco."),
            op("Peck deck", Grupo.PEITO, Onde.ACADEMIA, false),
            op("Crossover", Grupo.PEITO, Onde.ACADEMIA, false),
            op("Supino inclinado com barra", Grupo.PEITO, Onde.ACADEMIA, true),
            op("Crucifixo no cabo", Grupo.PEITO, Onde.ACADEMIA, false),
            op("Flexão diamante", Grupo.PEITO, Onde.CORPO, true),
            op("Pullover", Grupo.PEITO, Onde.HALTERES, false),
            op("Supino declinado", Grupo.PEITO, Onde.ACADEMIA, true),

            op("Puxada frontal", Grupo.COSTAS, Onde.ACADEMIA, true),
            op("Remada baixa no cabo", Grupo.COSTAS, Onde.ACADEMIA, true),
            emCasa("Remada unilateral com halter", Grupo.COSTAS, Onde.HALTERES, true,
                    "Com uma mão e um joelho apoiados numa cadeira firme."),
            op("Remada cavalinho", Grupo.COSTAS, Onde.ACADEMIA, true),
            op("Pulldown com triângulo", Grupo.COSTAS, Onde.ACADEMIA, true),
            op("Face pull", Grupo.COSTAS, Onde.ACADEMIA, false),
            tecnico("Remada curvada com barra", Grupo.COSTAS, true),
            tecnico("Barra fixa", Grupo.COSTAS, true),
            tecnico("Barra fixa supinada", Grupo.COSTAS, true),
            op("Superman", Grupo.COSTAS, Onde.CORPO, false),
            op("Puxada atrás", Grupo.COSTAS, Onde.ACADEMIA, true),

            emCasa("Desenvolvimento com halteres", Grupo.OMBROS, Onde.HALTERES, true, "Sentado numa cadeira ou em pé."),
            op("Elevação lateral", Grupo.OMBROS, Onde.HALTERES, false),
            op("Desenvolvimento Arnold", Grupo.OMBROS, Onde.HALTERES, true),
            op("Elevação posterior", Grupo.OMBROS, Onde.HALTERES, false),
            op("Elevação frontal", Grupo.OMBROS, Onde.HALTERES, false),
            op("Crucifixo inverso", Grupo.OMBROS, Onde.ACADEMIA, false),
            op("Desenvolvimento com barra", Grupo.OMBROS, Onde.ACADEMIA, true),
            op("Encolhimento de ombros", Grupo.OMBROS, Onde.HALTERES, false),
            tecnico("Desenvolvimento militar", Grupo.OMBROS, true),
            tecnico("Remada alta", Grupo.OMBROS, true),

            op("Rosca direta", Grupo.BICEPS, Onde.ACADEMIA, false),
            op("Rosca alternada", Grupo.BICEPS, Onde.HALTERES, false),
            op("Rosca martelo", Grupo.BICEPS, Onde.HALTERES, false),
            op("Rosca scott", Grupo.BICEPS, Onde.ACADEMIA, false),
            op("Rosca no cabo", Grupo.BICEPS, Onde.ACADEMIA, false),
            op("Rosca concentrada", Grupo.BICEPS, Onde.HALTERES, false),
            op("Rosca inversa", Grupo.BICEPS, Onde.ACADEMIA, false),
            tecnico("Rosca 21", Grupo.BICEPS, false),

            op("Tríceps pulley", Grupo.TRICEPS, Onde.ACADEMIA, false),
            op("Tríceps corda", Grupo.TRICEPS, Onde.ACADEMIA, false),
            op("Tríceps francês", Grupo.TRICEPS, Onde.HALTERES, false),
            op("Tríceps testa", Grupo.TRICEPS, Onde.ACADEMIA, false),
            op("Supino fechado", Grupo.TRICEPS, Onde.ACADEMIA, true),
            op("Tríceps coice", Grupo.TRICEPS, Onde.HALTERES, false),
            emCasa("Tríceps banco", Grupo.TRICEPS, Onde.CORPO, false, "Com as mãos apoiadas numa cadeira firme."),
            tecnico("Mergulho nas paralelas", Grupo.TRICEPS, true),

            op("Leg press", Grupo.QUADRICEPS, Onde.ACADEMIA, true),
            op("Agachamento no Smith", Grupo.QUADRICEPS, Onde.ACADEMIA, true),
            emCasa("Agachamento livre", Grupo.QUADRICEPS, Onde.CORPO, true, "Com o peso do corpo."),
            op("Hack squat", Grupo.QUADRICEPS, Onde.ACADEMIA, true),
            emCasa("Agachamento búlgaro", Grupo.QUADRICEPS, Onde.CORPO, true, "Com o pé de trás apoiado numa cadeira."),
            op("Afundo", Grupo.QUADRICEPS, Onde.CORPO, true),
            op("Cadeira extensora", Grupo.QUADRICEPS, Onde.ACADEMIA, false),
            op("Passada", Grupo.QUADRICEPS, Onde.CORPO, true),

            emCasa("Stiff", Grupo.POSTERIOR, Onde.HALTERES, true, "Com os halteres."),
            op("Mesa flexora", Grupo.POSTERIOR, Onde.ACADEMIA, false),
            tecnico("Levantamento terra romeno", Grupo.POSTERIOR, true),
            tecnico("Levantamento terra", Grupo.POSTERIOR, true),

            op("Elevação pélvica", Grupo.GLUTEOS, Onde.CORPO, false),
            emCasa("Agachamento sumô", Grupo.GLUTEOS, Onde.HALTERES, true, "Segurando um halter com as duas mãos."),
            op("Cadeira abdutora", Grupo.GLUTEOS, Onde.ACADEMIA, false),
            op("Cadeira adutora", Grupo.GLUTEOS, Onde.ACADEMIA, false),

            emCasa("Panturrilha em pé", Grupo.PANTURRILHA, Onde.CORPO, false, "Na beira de um degrau, se tiver."),
            op("Panturrilha sentado", Grupo.PANTURRILHA, Onde.ACADEMIA, false),

            op("Prancha", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Abdominal supra", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Abdominal infra", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Prancha lateral", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Elevação de pernas", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Abdominal oblíquo", Grupo.ABDOMEN, Onde.CORPO, false),
            op("Crunch na máquina", Grupo.ABDOMEN, Onde.ACADEMIA, false),
            op("Abdominal na polia", Grupo.ABDOMEN, Onde.ACADEMIA, false),
            op("Russian twist", Grupo.ABDOMEN, Onde.CORPO, false),
            new Opcao("Mountain climber", Grupo.ABDOMEN, Onde.CORPO, false, true, false, null));

    /** Cardio do fim da ficha, para quem quer perder peso. Na academia, roda entre as fichas. */
    private static final List<String> CARDIO_ACADEMIA = List.of("Esteira", "Bicicleta ergométrica", "Elíptico", "Remo ergométrico");
    private static final List<String> CARDIO_SEM_IMPACTO = List.of("Bicicleta ergométrica", "Elíptico");
    private static final String CARDIO_EM_CASA = "Caminhada";
    private static final String RITMO = "Num ritmo em que ainda dá para conversar.";

    // ---------- as divisões ----------

    private record Vaga(Grupo grupo, Papel papel) {}

    private static Vaga c(Grupo g) { return new Vaga(g, Papel.COMPOSTO); }
    private static Vaga i(Grupo g) { return new Vaga(g, Papel.ISOLADO); }
    private static Vaga q(Grupo g) { return new Vaga(g, Papel.QUALQUER); }

    /** Uma ficha da divisão: o nome e as vagas em ordem de prioridade (com pouco tempo, entram só as primeiras). */
    private record Molde(String nome, List<Vaga> vagas) {}

    private enum Divisao { CORPO_TODO, SUPERIOR_INFERIOR, ABC, ABCD, ABCDE }

    private static final Map<Divisao, List<Molde>> MOLDES = Map.of(
            Divisao.CORPO_TODO, List.of(
                    new Molde("Treino A: Corpo todo", List.of(c(Grupo.QUADRICEPS), c(Grupo.PEITO), c(Grupo.COSTAS), q(Grupo.POSTERIOR),
                            q(Grupo.OMBROS), q(Grupo.ABDOMEN), q(Grupo.BICEPS), q(Grupo.TRICEPS), q(Grupo.PANTURRILHA))),
                    new Molde("Treino B: Corpo todo", List.of(c(Grupo.QUADRICEPS), c(Grupo.COSTAS), c(Grupo.OMBROS), q(Grupo.PEITO),
                            q(Grupo.GLUTEOS), q(Grupo.ABDOMEN), q(Grupo.TRICEPS), q(Grupo.BICEPS), q(Grupo.PANTURRILHA)))),
            Divisao.SUPERIOR_INFERIOR, List.of(
                    new Molde("Treino A: Superiores", List.of(c(Grupo.PEITO), c(Grupo.COSTAS), c(Grupo.OMBROS), c(Grupo.COSTAS),
                            q(Grupo.PEITO), q(Grupo.BICEPS), q(Grupo.TRICEPS), i(Grupo.OMBROS), q(Grupo.ABDOMEN))),
                    new Molde("Treino B: Inferiores", List.of(c(Grupo.QUADRICEPS), c(Grupo.POSTERIOR), q(Grupo.QUADRICEPS),
                            q(Grupo.GLUTEOS), i(Grupo.POSTERIOR), q(Grupo.PANTURRILHA), q(Grupo.ABDOMEN), i(Grupo.QUADRICEPS),
                            q(Grupo.ABDOMEN)))),
            Divisao.ABC, List.of(
                    new Molde("Treino A: Peito, ombros e tríceps", List.of(c(Grupo.PEITO), c(Grupo.PEITO), c(Grupo.OMBROS),
                            i(Grupo.PEITO), i(Grupo.OMBROS), q(Grupo.TRICEPS), q(Grupo.TRICEPS), i(Grupo.OMBROS), q(Grupo.ABDOMEN))),
                    new Molde("Treino B: Costas e bíceps", List.of(c(Grupo.COSTAS), c(Grupo.COSTAS), q(Grupo.COSTAS),
                            q(Grupo.BICEPS), i(Grupo.COSTAS), q(Grupo.BICEPS), q(Grupo.ABDOMEN), q(Grupo.ABDOMEN))),
                    new Molde("Treino C: Pernas", List.of(c(Grupo.QUADRICEPS), c(Grupo.POSTERIOR), q(Grupo.QUADRICEPS),
                            q(Grupo.GLUTEOS), i(Grupo.POSTERIOR), i(Grupo.QUADRICEPS), q(Grupo.PANTURRILHA), q(Grupo.ABDOMEN),
                            q(Grupo.GLUTEOS)))),
            Divisao.ABCD, List.of(
                    new Molde("Treino A: Peito e tríceps", List.of(c(Grupo.PEITO), c(Grupo.PEITO), i(Grupo.PEITO), i(Grupo.PEITO),
                            q(Grupo.TRICEPS), q(Grupo.TRICEPS), q(Grupo.TRICEPS), q(Grupo.ABDOMEN), q(Grupo.PEITO))),
                    new Molde("Treino B: Costas e bíceps", List.of(c(Grupo.COSTAS), c(Grupo.COSTAS), c(Grupo.COSTAS),
                            i(Grupo.COSTAS), q(Grupo.BICEPS), q(Grupo.BICEPS), q(Grupo.BICEPS), q(Grupo.ABDOMEN))),
                    new Molde("Treino C: Pernas", List.of(c(Grupo.QUADRICEPS), c(Grupo.POSTERIOR), q(Grupo.QUADRICEPS),
                            q(Grupo.GLUTEOS), i(Grupo.POSTERIOR), i(Grupo.QUADRICEPS), q(Grupo.PANTURRILHA), q(Grupo.GLUTEOS),
                            q(Grupo.PANTURRILHA))),
                    new Molde("Treino D: Ombros e abdômen", List.of(c(Grupo.OMBROS), i(Grupo.OMBROS), i(Grupo.OMBROS),
                            i(Grupo.OMBROS), q(Grupo.OMBROS), q(Grupo.ABDOMEN), q(Grupo.ABDOMEN), q(Grupo.ABDOMEN)))),
            Divisao.ABCDE, List.of(
                    new Molde("Treino A: Peito", List.of(c(Grupo.PEITO), c(Grupo.PEITO), c(Grupo.PEITO), i(Grupo.PEITO),
                            i(Grupo.PEITO), i(Grupo.PEITO), q(Grupo.ABDOMEN), q(Grupo.PEITO))),
                    new Molde("Treino B: Costas", List.of(c(Grupo.COSTAS), c(Grupo.COSTAS), c(Grupo.COSTAS), c(Grupo.COSTAS),
                            i(Grupo.COSTAS), q(Grupo.COSTAS), q(Grupo.ABDOMEN), q(Grupo.COSTAS))),
                    new Molde("Treino C: Ombros", List.of(c(Grupo.OMBROS), i(Grupo.OMBROS), i(Grupo.OMBROS), c(Grupo.OMBROS),
                            i(Grupo.OMBROS), q(Grupo.OMBROS), q(Grupo.ABDOMEN), q(Grupo.OMBROS))),
                    new Molde("Treino D: Braços", List.of(q(Grupo.BICEPS), q(Grupo.TRICEPS), q(Grupo.BICEPS), q(Grupo.TRICEPS),
                            q(Grupo.BICEPS), q(Grupo.TRICEPS), q(Grupo.ABDOMEN), q(Grupo.BICEPS))),
                    new Molde("Treino E: Pernas", List.of(c(Grupo.QUADRICEPS), c(Grupo.POSTERIOR), q(Grupo.QUADRICEPS),
                            q(Grupo.GLUTEOS), i(Grupo.POSTERIOR), i(Grupo.QUADRICEPS), q(Grupo.PANTURRILHA), q(Grupo.PANTURRILHA)))));

    private static final Map<Divisao, String> COMO_E = Map.of(
            Divisao.CORPO_TODO, "duas fichas de corpo todo, A e B",
            Divisao.SUPERIOR_INFERIOR, "duas fichas, A para os membros superiores e B para os inferiores",
            Divisao.ABC, "três fichas (A para peito, ombros e tríceps; B para costas e bíceps; C para pernas)",
            Divisao.ABCD, "quatro fichas (A para peito e tríceps; B para costas e bíceps; C para pernas; D para ombros e abdômen)",
            Divisao.ABCDE, "cinco fichas (A para peito, B para costas, C para ombros, D para braços e E para pernas)");

    // ---------- gerar ----------

    /** Gera a sugestão. As respostas já passaram por `validar`, e "Meus dados" está completo (`faltaEmMeusDados`). */
    public Sugestao gerar(Respostas r, Usuario aluno) {
        Map<String, Exercicio> catalogo = exercicioRepository.findAll().stream()
                .collect(Collectors.toMap(Exercicio::getNome, Function.identity(), (a, b) -> a));
        String experiencia = r.experiencia();
        String local = r.local();
        String objetivo = aluno.getObjetivo();
        boolean iniciante = "INICIANTE".equals(experiencia);
        boolean avancado = "AVANCADO".equals(experiencia);
        int idade = aluno.getIdade();
        double imc = aluno.getPeso() / Math.pow(aluno.getAlturaCm() / 100.0, 2);
        boolean semImpacto = idade >= 60 || imc >= 30;
        boolean semTecnicos = iniciante || idade >= 60;
        boolean sedentario = "SEDENTARIO".equals(aluno.getNivelAtividade());
        boolean poucasSeries = iniciante && sedentario;
        boolean perder = "PERDER".equals(objetivo);
        boolean ganhar = "GANHAR".equals(objetivo);
        boolean ateAFalha = avancado && ganhar;

        Divisao divisao = divisao(r.dias(), experiencia, local);
        int exercicios = switch (r.minutos()) { case 30 -> 4; case 45 -> 5; case 60 -> 6; default -> 8; };
        int cardioMin = perder ? switch (r.minutos()) { case 30 -> 10; case 45 -> 15; case 60 -> 20; default -> 25; } : 0;
        int deForca = perder ? exercicios - 1 : exercicios;

        // Séries, repetições e descanso: dependem da experiência, do objetivo e de o exercício ser composto.
        int seriesComposto = poucasSeries ? 2 : iniciante ? 3 : 4;
        int seriesIsolado = poucasSeries ? 2 : avancado ? 4 : 3;
        int repsComposto = iniciante ? (perder ? 15 : 12) : perder ? 12 : ganhar ? 8 : 10;
        int repsIsolado = iniciante ? (perder ? 15 : 12) : perder ? 15 : 12;
        int descansoComposto = perder ? 60 : ganhar && !iniciante ? 120 : 90;
        int descansoIsolado = perder ? 45 : 60;
        int prancha = iniciante ? 30 : avancado ? 60 : 45;

        List<String> cardios = local.startsWith("CASA") ? List.of(CARDIO_EM_CASA) : semImpacto ? CARDIO_SEM_IMPACTO : CARDIO_ACADEMIA;
        boolean emCasa = local.startsWith("CASA");

        Set<String> usados = new HashSet<>();
        List<FichaRequest> fichas = new ArrayList<>();
        List<Molde> moldes = MOLDES.get(divisao);
        for (int f = 0; f < moldes.size(); f++) {
            Molde molde = moldes.get(f);
            List<Opcao> escolhidas = new ArrayList<>();
            for (Vaga vaga : molde.vagas()) {
                if (escolhidas.size() >= deForca) break;
                Opcao opcao = escolher(vaga, local, semImpacto, semTecnicos, escolhidas, usados, catalogo);
                if (opcao == null) continue;
                escolhidas.add(opcao);
                usados.add(opcao.nome());
            }
            // O abdômen fica para o fim, depois dos outros grupos.
            escolhidas.sort(Comparator.comparing(o -> o.grupo() == Grupo.ABDOMEN));

            List<ItemRequest> itens = new ArrayList<>();
            for (int n = 0; n < escolhidas.size(); n++) {
                Opcao opcao = escolhidas.get(n);
                Exercicio ex = catalogo.get(opcao.nome());
                List<SerieAlvoRequest> series = new ArrayList<>();
                boolean abdomenOuPanturrilha = opcao.grupo() == Grupo.ABDOMEN || opcao.grupo() == Grupo.PANTURRILHA;
                int quantas = opcao.composto() ? seriesComposto : seriesIsolado;
                int reps = ex.deTempo() ? prancha : abdomenOuPanturrilha ? 15 : opcao.composto() ? repsComposto : repsIsolado;
                if (n == 0) series.add(new SerieAlvoRequest(FichaSerie.AQUECIMENTO, ex.deTempo() ? prancha : 15, 0.0));
                for (int s = 0; s < quantas; s++) {
                    boolean ultima = s == quantas - 1;
                    String tipo = ateAFalha && ultima && !opcao.composto() && !abdomenOuPanturrilha ? FichaSerie.FALHA : FichaSerie.NORMAL;
                    series.add(new SerieAlvoRequest(tipo, reps, 0.0));
                }
                int descanso = abdomenOuPanturrilha ? 45 : opcao.composto() ? descansoComposto : descansoIsolado;
                itens.add(new ItemRequest(ex.getId(), descanso, emCasa ? opcao.emCasa() : null, series));
            }
            if (cardioMin > 0) {
                String nomeDoCardio = cardios.get(f % cardios.size());
                Exercicio cardio = catalogo.get(nomeDoCardio);
                if (cardio != null) {
                    String obs = emCasa ? "Na rua ou numa esteira. " + RITMO : RITMO;
                    itens.add(new ItemRequest(cardio.getId(), 0, obs, List.of(new SerieAlvoRequest(FichaSerie.NORMAL, cardioMin * 60, 0.0))));
                }
            }
            if (!itens.isEmpty()) fichas.add(new FichaRequest(molde.nome(), itens));
        }

        List<String> motivos = motivos(r, divisao, exercicios, cardioMin, seriesComposto, seriesIsolado, repsComposto, repsIsolado,
                descansoComposto, descansoIsolado, idade, imc, semImpacto, sedentario, poucasSeries, ateAFalha, aluno);
        return new Sugestao(fichas, motivos);
    }

    /** Quantos dias e quanta experiência pedem qual divisão; em casa, os exercícios disponíveis limitam. */
    private static Divisao divisao(int dias, String experiencia, String local) {
        boolean iniciante = "INICIANTE".equals(experiencia);
        boolean avancado = "AVANCADO".equals(experiencia);
        Divisao d = switch (dias) {
            case 2 -> Divisao.CORPO_TODO;
            case 3 -> iniciante ? Divisao.CORPO_TODO : Divisao.ABC;
            case 4 -> avancado ? Divisao.ABCD : Divisao.SUPERIOR_INFERIOR;
            case 5 -> iniciante ? Divisao.SUPERIOR_INFERIOR : avancado ? Divisao.ABCDE : Divisao.ABC;
            default -> Divisao.ABC;
        };
        if ("CASA".equals(local)) return dias <= 3 ? Divisao.CORPO_TODO : Divisao.SUPERIOR_INFERIOR;
        if ("CASA_HALTERES".equals(local) && d == Divisao.ABCDE) return Divisao.ABCD;
        return d;
    }

    /**
     * O exercício para a vaga: o primeiro do grupo que dá para fazer ali, que não está nesta ficha e, se possível,
     * que ainda não apareceu nas outras (para as fichas não ficarem iguais). Sem exercício do papel pedido (composto
     * ou isolado), vale outro do mesmo grupo. Nenhum serve, a vaga fica vazia.
     */
    private static Opcao escolher(Vaga vaga, String local, boolean semImpacto, boolean semTecnicos, List<Opcao> nestaFicha,
                                  Set<String> usados, Map<String, Exercicio> catalogo) {
        List<Opcao> servem = OPCOES.stream()
                .filter(o -> o.grupo() == vaga.grupo())
                .filter(o -> catalogo.containsKey(o.nome()))
                .filter(o -> cabe(o.onde(), local))
                .filter(o -> !(semImpacto && o.impacto()))
                .filter(o -> !(semTecnicos && o.tecnico()))
                .filter(o -> !nestaFicha.contains(o))
                .toList();
        List<Opcao> doPapel = servem.stream()
                .filter(o -> vaga.papel() == Papel.QUALQUER || o.composto() == (vaga.papel() == Papel.COMPOSTO))
                .toList();
        List<Opcao> candidatas = doPapel.isEmpty() ? servem : doPapel;
        return candidatas.stream().filter(o -> !usados.contains(o.nome())).findFirst()
                .orElse(candidatas.isEmpty() ? null : candidatas.get(0));
    }

    private static boolean cabe(Onde onde, String local) {
        return switch (local) {
            case "CASA" -> onde == Onde.CORPO;
            case "CASA_HALTERES" -> onde != Onde.ACADEMIA;
            default -> true;
        };
    }

    // ---------- os motivos, em frases para a tela ----------

    private static List<String> motivos(Respostas r, Divisao divisao, int exercicios, int cardioMin, int seriesComposto,
                                        int seriesIsolado, int repsComposto, int repsIsolado, int descansoComposto,
                                        int descansoIsolado, int idade, double imc, boolean semImpacto, boolean sedentario,
                                        boolean poucasSeries, boolean ateAFalha, Usuario aluno) {
        List<String> motivos = new ArrayList<>();
        String limiteDeCasa = "CASA".equals(r.local()) && divisao(r.dias(), r.experiencia(), "ACADEMIA") != divisao
                ? " Em casa, sem equipamento, não há exercícios suficientes para dividir mais que isso."
                : "CASA_HALTERES".equals(r.local()) && divisao(r.dias(), r.experiencia(), "ACADEMIA") != divisao
                ? " Em casa, com halteres, não há exercícios suficientes para uma ficha só de costas."
                : "";
        motivos.add(r.dias() + " dias por semana: " + COMO_E.get(divisao)
                + ". Faça na ordem e, depois da última ficha, volte para a primeira." + limiteDeCasa);

        motivos.add(switch (r.experiencia()) {
            case "INICIANTE" -> "Começando agora: " + (poucasSeries ? "" : seriesComposto + " séries por exercício e ")
                    + "exercícios mais fáceis de aprender. Ficam de fora o levantamento terra, a barra fixa e outros que pedem"
                    + " mais técnica.";
            case "INTERMEDIARIO" -> "De 6 meses a 2 anos de treino: " + seriesComposto + " séries nos exercícios principais e "
                    + seriesIsolado + " nos outros.";
            default -> "Mais de 2 anos de treino: " + seriesIsolado + " séries por exercício"
                    + (ateAFalha ? ", e a última série dos exercícios isolados vai até a falha." : ".");
        });

        String objetivo = switch (aluno.getObjetivo()) {
            case "PERDER" -> "Objetivo perder peso";
            case "GANHAR" -> "Objetivo ganhar massa";
            default -> "Objetivo manter o peso";
        };
        String repeticoes = repsComposto == repsIsolado
                ? repsComposto + " repetições"
                : repsComposto + " repetições nos exercícios principais e " + repsIsolado + " nos outros";
        String descanso = descansoComposto == descansoIsolado
                ? "descanso de " + tempo(descansoComposto)
                : "descanso de " + tempo(descansoComposto) + " e de " + tempo(descansoIsolado);
        motivos.add(objetivo + ": " + repeticoes + ", com " + descanso
                + (cardioMin > 0 ? ", e " + cardioMin + " min de cardio no fim de cada ficha." : "."));

        motivos.add(r.minutos() + " min por treino: até " + exercicios + " exercícios por ficha" + (cardioMin > 0 ? ", contando o cardio." : "."));

        NumberFormat umaCasa = NumberFormat.getNumberInstance(Locale.forLanguageTag("pt-BR"));
        umaCasa.setMaximumFractionDigits(1);
        umaCasa.setMinimumFractionDigits(1);
        String imcTexto = umaCasa.format(imc);
        List<String> porque = new ArrayList<>();
        if (idade >= 60) porque.add("idade de " + idade + " anos");
        if (imc >= 30) porque.add("IMC de " + imcTexto + ", pelo seu peso e altura");
        if (semImpacto) {
            motivos.add(maiuscula(String.join(" e ", porque)) + ": sem exercícios de impacto, como corrida, saltos e burpee"
                    + (idade >= 60 ? ", e sem os levantamentos com barra que pedem mais técnica." : "."));
        }
        if (poucasSeries) {
            motivos.add("Nível de atividade sedentário: " + seriesComposto + " séries por exercício, para começar com menos volume.");
        }
        if (!semImpacto && !poucasSeries) {
            motivos.add("Seus dados (idade de " + idade + " anos, IMC de " + imcTexto + " e nível de atividade "
                    + NIVEL.getOrDefault(aluno.getNivelAtividade(), "informado") + ") não pedem nenhuma restrição de exercício.");
        } else if (sedentario && !poucasSeries) {
            motivos.add("Nível de atividade sedentário: como você já tem experiência com musculação, as séries não mudam.");
        }

        motivos.add(switch (r.local()) {
            case "CASA" -> "Em casa, sem equipamento: só exercícios com o peso do corpo"
                    + (cardioMin > 0 ? ", e uma caminhada como cardio." : ".");
            case "CASA_HALTERES" -> "Em casa, com halteres: exercícios com um par de halteres e com o peso do corpo. Onde precisar"
                    + " de banco, a observação do exercício diz como adaptar.";
            default -> "Na academia: aparelhos, halteres e barras.";
        });
        motivos.add("O primeiro exercício de cada ficha começa com uma série de aquecimento, mais leve.");
        motivos.add("A carga fica em branco: comece leve e aumente aos poucos, quando fizer todas as repetições com boa técnica.");
        return motivos;
    }

    private static final Map<String, String> NIVEL = Map.of(
            "SEDENTARIO", "sedentário", "LEVE", "leve", "MODERADO", "moderado", "INTENSO", "intenso", "MUITO_INTENSO", "muito intenso");

    /** "2 min", "1 min 30 s", "45 s". */
    private static String tempo(int segundos) {
        int min = segundos / 60;
        int s = segundos % 60;
        if (min == 0) return s + " s";
        return s == 0 ? min + " min" : min + " min " + s + " s";
    }

    private static String maiuscula(String texto) {
        return texto.isEmpty() ? texto : Character.toUpperCase(texto.charAt(0)) + texto.substring(1);
    }
}
