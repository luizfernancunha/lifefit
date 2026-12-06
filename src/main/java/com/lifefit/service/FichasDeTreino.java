package com.lifefit.service;

import com.lifefit.model.Exercicio;
import com.lifefit.model.Ficha;
import com.lifefit.model.FichaExercicio;
import com.lifefit.model.FichaSerie;
import com.lifefit.model.SerieRealizada;
import com.lifefit.model.TreinoRealizado;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.ExercicioRepository;
import com.lifefit.repository.FichaExercicioRepository;
import com.lifefit.repository.FichaRepository;
import com.lifefit.repository.FichaSerieRepository;
import com.lifefit.repository.SerieRealizadaRepository;
import com.lifefit.repository.TreinoRealizadoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * As fichas de treino: validar, gravar, apagar e montar para a tela. Quem monta é o treinador
 * (TreinoApiController), o próprio aluno (também lá) ou o gerador do app (GeradorDeTreino); as regras são as mesmas.
 * Cada exercício da ficha tem as séries previstas uma a uma (FichaSerie), com tipo, repetições e carga.
 */
@Service
@RequiredArgsConstructor
public class FichasDeTreino {

    /** Fichas por grupo: as do treinador, ou as do próprio aluno (dele e do app). */
    public static final int MAX_FICHAS = 20;
    public static final int MAX_EXERCICIOS = 30;
    public static final int MAX_SERIES = 20;
    /** Descanso máximo entre as séries, em segundos. */
    public static final int MAX_DESCANSO = 600;

    private final FichaRepository fichaRepository;
    private final FichaExercicioRepository itemRepository;
    private final FichaSerieRepository serieDaFichaRepository;
    private final ExercicioRepository exercicioRepository;
    private final SerieRealizadaRepository serieRepository;
    private final TreinoRealizadoRepository treinoRepository;
    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;

    // ---------- formatos de entrada e saída ----------

    /** Uma série prevista. `tipo` nulo vale NORMAL; `carga` nula vale 0. */
    public record SerieAlvoRequest(String tipo, Integer repeticoes, Double carga) {}
    /** Um exercício da ficha. `descanso` em segundos (nulo vale o padrão). */
    public record ItemRequest(Long exercicioId, Integer descanso, String observacao, List<SerieAlvoRequest> series) {}
    public record FichaRequest(String nome, List<ItemRequest> exercicios) {}

    public record SerieAlvoDto(String tipo, int repeticoes, double carga) {}
    /** Uma série feita pelo aluno. */
    public record SerieDto(Long id, Long exercicioId, Integer numero, String tipo, Double carga, Integer repeticoes) {}
    /**
     * Um exercício da ficha, pronto para a tela. `anteriores`: as séries que o aluno fez nele no último treino
     * (fora o que está em andamento). `recorde`: a maior carga que ele já registrou nele, ou nulo.
     * `aparelho`: o desenho que a tela mostra (nulo se não houver).
     */
    public record ItemDto(Long exercicioId, String nome, String categoria, String medida, String aparelho, int descanso,
                          String observacao, List<SerieAlvoDto> series, List<SerieDto> anteriores, Double recorde) {}
    /**
     * `autor`: o nome do treinador, nas fichas dele (nulo se a conta dele não existe mais). `id` nulo numa prévia.
     * `deTreinadorAnterior`: ficha de treinador que não acompanha mais o aluno (sem vínculo ATIVO). Ela fica com o
     * aluno até o treinador novo montar a primeira ficha dele, e o aluno pode apagá-la quando quiser.
     */
    public record FichaDto(Long id, String nome, String origem, String autor, List<ItemDto> exercicios,
                           boolean deTreinadorAnterior) {}

    // ---------- validação ----------

    /** O que há de errado nos dados da ficha, ou null se está tudo certo. */
    public String validar(FichaRequest dados) {
        if (dados == null || dados.nome() == null || dados.nome().isBlank()) return "Dê um nome à ficha.";
        if (dados.nome().trim().length() > 40) return "O nome da ficha pode ter até 40 caracteres.";
        if (dados.exercicios() == null || dados.exercicios().isEmpty()) return "Adicione ao menos um exercício.";
        if (dados.exercicios().size() > MAX_EXERCICIOS) return "Uma ficha pode ter até " + MAX_EXERCICIOS + " exercícios.";
        Map<Long, Exercicio> catalogo = catalogo();
        Set<Long> vistos = new HashSet<>();
        for (ItemRequest item : dados.exercicios()) {
            Exercicio ex = item == null || item.exercicioId() == null ? null : catalogo.get(item.exercicioId());
            if (ex == null) return "Exercício não encontrado.";
            if (!vistos.add(ex.getId())) return ex.getNome() + " aparece duas vezes na ficha.";
            if (item.descanso() != null && (item.descanso() < 0 || item.descanso() > MAX_DESCANSO)) {
                return "O descanso de " + ex.getNome() + " vai de 0 a 10 minutos.";
            }
            if (item.observacao() != null && item.observacao().trim().length() > 200) {
                return "A observação de " + ex.getNome() + " pode ter até 200 caracteres.";
            }
            List<SerieAlvoRequest> series = item.series();
            if (series == null || series.isEmpty()) return "Dê ao menos uma série a " + ex.getNome() + ".";
            if (series.size() > MAX_SERIES) return ex.getNome() + " pode ter até " + MAX_SERIES + " séries.";
            for (SerieAlvoRequest serie : series) {
                if (serie == null) return "Confira as séries de " + ex.getNome() + ".";
                if (serie.tipo() != null && !FichaSerie.TIPOS.contains(serie.tipo())) return "Tipo de série desconhecido.";
                String limite = limiteDaSerie(ex, serie.repeticoes());
                if (limite != null) return limite;
                if (serie.carga() != null && (serie.carga() < 0 || serie.carga() > 1000)) {
                    return "A carga de " + ex.getNome() + " vai de 0 a 1000 kg.";
                }
            }
        }
        return null;
    }

    /** As repetições (ou o tempo, em segundos) de uma série estão fora do limite? Vale na ficha e no registro do treino. */
    public static String limiteDaSerie(Exercicio ex, Integer repeticoes) {
        if (ex.deTempo()) {
            if (repeticoes == null || repeticoes < 1 || repeticoes > 7200) {
                return "O tempo de " + ex.getNome() + " vai de 1 segundo a 2 horas.";
            }
        } else if (repeticoes == null || repeticoes < 1 || repeticoes > 200) {
            return "As repetições de " + ex.getNome() + " vão de 1 a 200.";
        }
        return null;
    }

    // ---------- gravar e apagar ----------

    /** As origens que contam juntas na ordem e no limite: as do treinador, ou as do próprio aluno (dele e do app). */
    public static List<String> grupoDe(String origem) {
        return Ficha.DO_TREINADOR.equals(origem) ? List.of(Ficha.DO_TREINADOR) : List.of(Ficha.DO_ALUNO, Ficha.DO_APP);
    }

    public List<Ficha> doGrupo(Long alunoId, String origem) {
        return fichaRepository.findByAlunoIdAndOrigemInOrderByOrdemAscIdAsc(alunoId, grupoDe(origem));
    }

    /** Cria a ficha no fim do grupo dela. Os dados já passaram por `validar`. */
    @Transactional
    public Ficha criar(Long alunoId, Long treinadorId, String origem, FichaRequest dados) {
        Ficha ficha = new Ficha();
        ficha.setAlunoId(alunoId);
        ficha.setTreinadorId(treinadorId);
        ficha.setOrigem(origem);
        ficha.setNome(dados.nome().trim());
        ficha.setOrdem(doGrupo(alunoId, origem).stream()
                .mapToInt(f -> f.getOrdem() == null ? 0 : f.getOrdem() + 1).max().orElse(0));
        ficha.setCriadoEm(LocalDateTime.now());
        fichaRepository.save(ficha);
        gravarItens(ficha.getId(), dados.exercicios());
        return ficha;
    }

    /** Troca o nome e todo o conteúdo da ficha. Os dados já passaram por `validar`. */
    @Transactional
    public void trocarConteudo(Ficha ficha, FichaRequest dados) {
        ficha.setNome(dados.nome().trim());
        fichaRepository.save(ficha);
        apagarItens(List.of(ficha.getId()));
        gravarItens(ficha.getId(), dados.exercicios());
    }

    /** Apaga a ficha, com os exercícios e as séries dela, e o treino em andamento nela. Os concluídos ficam no histórico. */
    @Transactional
    public void apagar(Ficha ficha) {
        for (TreinoRealizado aberto : treinoRepository.findByFichaIdAndConcluidoEmIsNull(ficha.getId())) {
            serieRepository.deleteByTreinoId(aberto.getId());
            treinoRepository.delete(aberto);
        }
        apagarItens(List.of(ficha.getId()));
        fichaRepository.delete(ficha);
    }

    /** Ficha de treinador que não acompanha mais o aluno: sem vínculo ATIVO com ele (ou a conta dele não existe mais). */
    public boolean deTreinadorAnterior(Ficha ficha) {
        return Ficha.DO_TREINADOR.equals(ficha.getOrigem())
                && (ficha.getTreinadorId() == null || !vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(
                        ficha.getAlunoId(), ficha.getTreinadorId(), Vinculo.Status.ATIVO));
    }

    /**
     * O treinador novo assume o treino: quando ele monta uma ficha, saem as que outros treinadores montaram para o
     * aluno. Até lá elas ficam, para o aluno não ficar sem treino. A ficha com um treino em andamento fica, para não
     * perder o que o aluno está fazendo agora; ela sai na próxima ficha que o treinador montar, ou o aluno apaga.
     */
    @Transactional
    public void apagarDeOutrosTreinadores(Long alunoId, Long treinadorId) {
        for (Ficha ficha : doGrupo(alunoId, Ficha.DO_TREINADOR)) {
            if (treinadorId.equals(ficha.getTreinadorId())) continue;
            if (!treinoRepository.findByFichaIdAndConcluidoEmIsNull(ficha.getId()).isEmpty()) continue;
            apagar(ficha);
        }
    }

    /** Apaga todas as fichas do aluno, de todos os grupos (ao apagar a conta). Os treinos ficam com quem chama. */
    @Transactional
    public void apagarTodasDoAluno(Long alunoId) {
        List<Long> fichas = fichaRepository.findByAlunoIdOrderByOrdemAscIdAsc(alunoId).stream().map(Ficha::getId).toList();
        if (!fichas.isEmpty()) apagarItens(fichas);
        fichaRepository.deleteByAlunoId(alunoId);
    }

    private void apagarItens(Collection<Long> fichaIds) {
        List<Long> itens = itemRepository.findByFichaIdInOrderByOrdemAsc(fichaIds).stream().map(FichaExercicio::getId).toList();
        if (!itens.isEmpty()) serieDaFichaRepository.deleteByFichaExercicioIdIn(itens);
        itemRepository.deleteByFichaIdIn(fichaIds);
        // As remoções vão ao banco antes das inserções que vêm depois na mesma transação.
        itemRepository.flush();
    }

    private void gravarItens(Long fichaId, List<ItemRequest> itens) {
        int ordem = 0;
        for (ItemRequest item : itens) {
            FichaExercicio fe = new FichaExercicio();
            fe.setFichaId(fichaId);
            fe.setExercicioId(item.exercicioId());
            fe.setOrdem(ordem++);
            fe.setDescansoSeg(item.descanso() == null ? FichaExercicio.DESCANSO_PADRAO : item.descanso());
            String observacao = item.observacao() == null ? "" : item.observacao().trim();
            fe.setObservacao(observacao.isEmpty() ? null : observacao);
            itemRepository.save(fe);
            int numero = 1;
            for (SerieAlvoRequest alvo : item.series()) {
                FichaSerie serie = new FichaSerie();
                serie.setFichaExercicioId(fe.getId());
                serie.setNumero(numero++);
                serie.setTipo(alvo.tipo() == null ? FichaSerie.NORMAL : alvo.tipo());
                serie.setRepeticoes(alvo.repeticoes());
                serie.setCarga(alvo.carga() == null ? 0 : alvo.carga());
                serieDaFichaRepository.save(serie);
            }
        }
    }

    // ---------- montar para a tela ----------

    /** Todas as fichas do aluno, de todos os grupos, na ordem de cada grupo. */
    public List<FichaDto> montar(Long alunoId) {
        return montar(fichaRepository.findByAlunoIdOrderByOrdemAscIdAsc(alunoId), alunoId);
    }

    /**
     * As fichas prontas para a tela. O "da última vez" e o recorde vêm do histórico do aluno, sem o treino que está
     * em andamento (senão a série que ele acabou de registrar viraria a referência dela mesma).
     */
    public List<FichaDto> montar(List<Ficha> fichas, Long alunoId) {
        if (fichas.isEmpty()) return List.of();
        Map<Long, Exercicio> catalogo = catalogo();
        List<FichaExercicio> itens = itemRepository.findByFichaIdInOrderByOrdemAsc(fichas.stream().map(Ficha::getId).toList());
        Map<Long, List<FichaSerie>> seriesPorItem = itens.isEmpty() ? new HashMap<>()
                : serieDaFichaRepository.findByFichaExercicioIdInOrderByNumeroAsc(itens.stream().map(FichaExercicio::getId).toList())
                        .stream().collect(Collectors.groupingBy(FichaSerie::getFichaExercicioId));
        Long emAndamento = treinoRepository.findFirstByAlunoIdAndConcluidoEmIsNull(alunoId).map(TreinoRealizado::getId).orElse(null);
        Historico historico = historico(alunoId, itens.stream().map(FichaExercicio::getExercicioId).collect(Collectors.toSet()), emAndamento);
        Map<Long, String> autores = autores(fichas);
        Set<Long> treinadoresAtivos = vinculoRepository.findByAlunoIdOrderByCriadoEmDesc(alunoId).stream()
                .filter(v -> v.getStatus() == Vinculo.Status.ATIVO)
                .map(Vinculo::getProfissionalId)
                .collect(Collectors.toSet());
        Map<Long, List<FichaExercicio>> itensPorFicha = itens.stream().collect(Collectors.groupingBy(FichaExercicio::getFichaId));

        return fichas.stream().map(ficha -> {
            List<ItemDto> exercicios = itensPorFicha.getOrDefault(ficha.getId(), List.of()).stream()
                    .filter(item -> catalogo.containsKey(item.getExercicioId()))
                    .map(item -> {
                        Exercicio ex = catalogo.get(item.getExercicioId());
                        List<SerieAlvoDto> alvos = seriesPorItem.getOrDefault(item.getId(), List.of()).stream()
                                .map(s -> new SerieAlvoDto(tipoOuNormal(s.getTipo()), s.getRepeticoes(), s.getCarga() == null ? 0 : s.getCarga()))
                                .toList();
                        return new ItemDto(ex.getId(), ex.getNome(), ex.getCategoria(), medidaDe(ex), ex.getAparelho(), descansoDe(item.getDescansoSeg()),
                                item.getObservacao(), alvos, historico.anteriores().getOrDefault(ex.getId(), List.of()),
                                historico.recordes().get(ex.getId()));
                    })
                    .toList();
            String autor = ficha.getTreinadorId() == null ? null : autores.get(ficha.getTreinadorId());
            boolean anterior = Ficha.DO_TREINADOR.equals(ficha.getOrigem())
                    && (ficha.getTreinadorId() == null || !treinadoresAtivos.contains(ficha.getTreinadorId()));
            return new FichaDto(ficha.getId(), ficha.getNome(), ficha.getOrigem(), autor, exercicios, anterior);
        }).toList();
    }

    /** Uma ficha ainda não gravada (a prévia do gerador), no formato da tela. Os dados já passaram por `validar`. */
    public FichaDto previa(FichaRequest dados, String origem) {
        Map<Long, Exercicio> catalogo = catalogo();
        List<ItemDto> itens = dados.exercicios().stream().map(item -> {
            Exercicio ex = catalogo.get(item.exercicioId());
            List<SerieAlvoDto> alvos = item.series().stream()
                    .map(s -> new SerieAlvoDto(tipoOuNormal(s.tipo()), s.repeticoes(), s.carga() == null ? 0 : s.carga()))
                    .toList();
            return new ItemDto(ex.getId(), ex.getNome(), ex.getCategoria(), medidaDe(ex), ex.getAparelho(), descansoDe(item.descanso()),
                    item.observacao(), alvos, List.of(), null);
        }).toList();
        return new FichaDto(null, dados.nome().trim(), origem, null, itens, false);
    }

    public static SerieDto paraDto(SerieRealizada s) {
        return new SerieDto(s.getId(), s.getExercicioId(), s.getNumero(), tipoOuNormal(s.getTipo()), s.getCarga(), s.getRepeticoes());
    }

    public static String medidaDe(Exercicio ex) {
        return ex.deTempo() ? Exercicio.TEMPO : Exercicio.REPETICOES;
    }

    private static String tipoOuNormal(String tipo) {
        return tipo == null ? FichaSerie.NORMAL : tipo;
    }

    private static int descansoDe(Integer segundos) {
        return segundos == null ? FichaExercicio.DESCANSO_PADRAO : segundos;
    }

    private Map<Long, Exercicio> catalogo() {
        return exercicioRepository.findAll().stream().collect(Collectors.toMap(Exercicio::getId, Function.identity()));
    }

    /** O nome de cada treinador que montou alguma destas fichas. */
    private Map<Long, String> autores(List<Ficha> fichas) {
        Set<Long> ids = fichas.stream().map(Ficha::getTreinadorId).filter(id -> id != null).collect(Collectors.toSet());
        Map<Long, String> nomes = new HashMap<>();
        if (!ids.isEmpty()) usuarioRepository.findAllById(ids).forEach((Usuario u) -> nomes.put(u.getId(), u.getNome()));
        return nomes;
    }

    /** O que o aluno já fez em cada exercício: as séries do treino mais recente em que ele apareceu, e a maior carga. */
    private record Historico(Map<Long, List<SerieDto>> anteriores, Map<Long, Double> recordes) {}

    private Historico historico(Long alunoId, Set<Long> exercicioIds, Long foraDeste) {
        Map<Long, List<SerieDto>> anteriores = new HashMap<>();
        Map<Long, Double> recordes = new HashMap<>();
        if (exercicioIds.isEmpty()) return new Historico(anteriores, recordes);
        Map<Long, List<SerieRealizada>> porExercicio = serieRepository.findByAlunoIdAndExercicioIdIn(alunoId, exercicioIds).stream()
                .filter(s -> s.getTreinoId() != null && !s.getTreinoId().equals(foraDeste))
                .collect(Collectors.groupingBy(SerieRealizada::getExercicioId));
        porExercicio.forEach((exercicioId, series) -> {
            // O treino mais recente é o da série de id mais alto: os ids crescem com o tempo.
            Long ultimoTreino = series.stream().max(Comparator.comparing(SerieRealizada::getId)).orElseThrow().getTreinoId();
            anteriores.put(exercicioId, series.stream()
                    .filter(s -> s.getTreinoId().equals(ultimoTreino))
                    .sorted(Comparator.comparing(SerieRealizada::getNumero))
                    .map(FichasDeTreino::paraDto)
                    .toList());
            series.stream().map(SerieRealizada::getCarga).filter(c -> c != null && c > 0).max(Double::compare)
                    .ifPresent(maior -> recordes.put(exercicioId, maior));
        });
        return new Historico(anteriores, recordes);
    }
}
