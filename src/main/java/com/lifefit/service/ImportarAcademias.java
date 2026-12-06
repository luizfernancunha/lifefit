package com.lifefit.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.lifefit.model.Academia;
import com.lifefit.model.ImportacaoDeAcademias;
import com.lifefit.repository.AcademiaRepository;
import com.lifefit.repository.ImportacaoDeAcademiasRepository;
import com.lifefit.repository.LocalDeAtendimentoRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;

/**
 * Traz as academias do OpenStreetMap para a tabela `academias`, estado a estado, pelo Overpass (o serviço de consulta
 * do OpenStreetMap). Cada estado é refeito depois de `lifefit.academias.validade` (30 dias). Roda num fio próprio,
 * para não segurar os outros agendamentos: um minuto depois da subida (se faltar algum estado) e todo dia às 4h30.
 *
 * O servidor público do Overpass às vezes está cheio: cada estado tenta 3 vezes, com espera; se ainda falhar, a
 * importação para (guarda o erro em `importacoes_de_academias`) e continua no dia seguinte. A lista anterior do estado
 * continua valendo. Com poucos pedidos por mês, fica bem dentro do uso aceito; para mais, aponte
 * `lifefit.academias.overpass` para outro servidor.
 */
@Slf4j
@Service
public class ImportarAcademias {

    public static final List<String> UFS = List.of("AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS",
            "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO");

    /** Academias de musculação e de ginástica; ficam de fora as de condomínio e as fechadas ao público. */
    private static final String CONSULTA = """
            [out:json][timeout:180];
            area["ISO3166-2"="BR-%s"]["admin_level"="4"]->.estado;
            (
              nwr["leisure"="fitness_centre"](area.estado);
              nwr["amenity"="gym"](area.estado);
              nwr["leisure"="sports_centre"]["sport"~"fitness|crossfit"](area.estado);
            );
            out center tags qt;
            """;

    private static final List<Duration> ESPERAS = List.of(Duration.ofMinutes(1), Duration.ofMinutes(4));
    private static final Duration ENTRE_ESTADOS = Duration.ofSeconds(15);

    private final AcademiaRepository academiaRepository;
    private final ImportacaoDeAcademiasRepository importacaoRepository;
    private final LocalDeAtendimentoRepository localRepository;
    private final TransactionTemplate transacao;
    private final JsonMapper json;
    private final boolean ligada;
    private final List<String> ufs;
    private final String overpass;
    private final Duration validade;
    private final String agente;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    private final AtomicBoolean rodando = new AtomicBoolean(false);

    public ImportarAcademias(AcademiaRepository academiaRepository,
                             ImportacaoDeAcademiasRepository importacaoRepository,
                             LocalDeAtendimentoRepository localRepository,
                             TransactionTemplate transacao,
                             JsonMapper json,
                             @Value("${lifefit.academias.importar:true}") boolean ligada,
                             @Value("${lifefit.academias.ufs:}") String ufs,
                             @Value("${lifefit.academias.overpass:https://overpass-api.de/api/interpreter}") String overpass,
                             @Value("${lifefit.academias.validade:30d}") Duration validade,
                             @Value("${lifefit.mapas.agente:LifeFit/1.0}") String agente) {
        this.academiaRepository = academiaRepository;
        this.importacaoRepository = importacaoRepository;
        this.localRepository = localRepository;
        this.transacao = transacao;
        this.json = json;
        this.ligada = ligada;
        this.ufs = ufs.isBlank() ? UFS : Arrays.stream(ufs.split(",")).map(String::trim).map(String::toUpperCase)
                .filter(UFS::contains).toList();
        this.overpass = overpass;
        this.validade = validade;
        this.agente = agente;
    }

    @EventListener(ApplicationReadyEvent.class)
    void depoisDaSubida() {
        if (!ligada) return;
        Thread.ofVirtual().name("academias-subida").start(() -> {
            try {
                Thread.sleep(Duration.ofMinutes(1));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
            iniciar();
        });
    }

    @Scheduled(cron = "0 30 4 * * *")
    void todoDia() {
        if (ligada) iniciar();
    }

    /** Começa a importar os estados vencidos, se ainda não estiver importando. Não espera terminar. */
    public void iniciar() {
        if (!rodando.compareAndSet(false, true)) return;
        Thread.ofVirtual().name("academias").start(() -> {
            try {
                importarVencidos();
            } catch (RuntimeException e) {
                log.warn("Importação de academias parou: {}", e.getMessage());
            } finally {
                rodando.set(false);
            }
        });
    }

    private void importarVencidos() {
        LocalDateTime limite = LocalDateTime.now().minus(validade);
        Map<String, ImportacaoDeAcademias> feitas = importacaoRepository.findAllById(ufs).stream()
                .collect(Collectors.toMap(ImportacaoDeAcademias::getUf, i -> i));
        // Os que nunca vieram primeiro; depois os mais antigos.
        List<String> vencidos = ufs.stream()
                .filter(uf -> feitas.get(uf) == null || feitas.get(uf).getImportadaEm() == null
                        || feitas.get(uf).getImportadaEm().isBefore(limite))
                .sorted(Comparator.comparing(uf -> feitas.get(uf) == null || feitas.get(uf).getImportadaEm() == null
                        ? LocalDateTime.MIN : feitas.get(uf).getImportadaEm()))
                .toList();
        if (vencidos.isEmpty()) return;
        log.info("Importando academias do OpenStreetMap: {}", vencidos);

        for (int i = 0; i < vencidos.size(); i++) {
            String uf = vencidos.get(i);
            if (i > 0) dormir(ENTRE_ESTADOS);
            if (!importarComTentativas(uf)) {
                log.warn("Importação de academias parou em {}: o servidor não respondeu. Tenta de novo amanhã.", uf);
                return;
            }
        }
    }

    /** true se deu certo; false se o servidor não respondeu nas 3 tentativas. */
    private boolean importarComTentativas(String uf) {
        String erro = null;
        for (int tentativa = 0; tentativa <= ESPERAS.size(); tentativa++) {
            if (tentativa > 0) dormir(ESPERAS.get(tentativa - 1));
            try {
                List<Academia> academias = buscar(uf);
                int total = gravar(uf, academias);
                registrar(uf, total, null);
                log.info("Academias de {}: {}", uf, total);
                return true;
            } catch (ServidorOcupado | IOException e) {
                erro = e.getMessage();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                erro = "interrompida";
                break;
            } catch (RuntimeException e) {
                // Resposta que não deu para ler: não adianta repetir agora.
                erro = "resposta inválida: " + e.getMessage();
                break;
            }
        }
        registrar(uf, null, erro);
        return false;
    }

    private List<Academia> buscar(String uf) throws IOException, InterruptedException, ServidorOcupado {
        String corpo = "data=" + URLEncoder.encode(CONSULTA.formatted(uf), StandardCharsets.UTF_8);
        HttpRequest pedido = HttpRequest.newBuilder(URI.create(overpass))
                .timeout(Duration.ofMinutes(4))
                .header("User-Agent", agente)
                .header("Accept", "application/json")
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(corpo))
                .build();
        HttpResponse<String> resposta = http.send(pedido, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (resposta.statusCode() == 429 || resposta.statusCode() >= 500) {
            throw new ServidorOcupado("servidor respondeu " + resposta.statusCode());
        }
        if (resposta.statusCode() != 200) {
            throw new IllegalStateException("servidor respondeu " + resposta.statusCode());
        }
        Resposta dados = json.readValue(resposta.body(), Resposta.class);
        if (dados.elements() == null) throw new IllegalStateException("sem a lista de elementos");
        if (dados.remark() != null && dados.remark().contains("runtime error")) {
            // O Overpass responde 200 com um aviso quando estoura o tempo: tratar como servidor ocupado.
            throw new ServidorOcupado(dados.remark());
        }

        LocalDateTime agora = LocalDateTime.now().truncatedTo(ChronoUnit.MICROS);
        Map<String, Academia> porId = new LinkedHashMap<>();
        for (Elemento e : dados.elements()) {
            Academia a = academia(e, uf, agora);
            if (a != null) porId.putIfAbsent(a.getOsmId(), a);
        }
        return new ArrayList<>(porId.values());
    }

    private static Academia academia(Elemento e, String uf, LocalDateTime agora) {
        Double lat = e.lat() != null ? e.lat() : e.center() != null ? e.center().lat() : null;
        Double lon = e.lon() != null ? e.lon() : e.center() != null ? e.center().lon() : null;
        if (lat == null || lon == null || e.type() == null) return null;
        Map<String, String> t = e.tags() == null ? Map.of() : e.tags();
        String acesso = t.getOrDefault("access", "");
        if (acesso.equals("private") || acesso.equals("no")) return null;

        Academia a = new Academia();
        a.setOsmId(e.type() + "/" + e.id());
        a.setNome(cortar(primeiro(t.get("name"), t.get("brand")), 120));
        String rua = t.get("addr:street");
        String numero = t.get("addr:housenumber");
        a.setEndereco(cortar(rua == null ? null : numero == null ? rua : rua + ", " + numero, 160));
        a.setBairro(cortar(primeiro(t.get("addr:suburb"), t.get("addr:neighbourhood")), 80));
        a.setCidade(cortar(t.get("addr:city"), 80));
        a.setUf(uf);
        a.setLatitude(BigDecimal.valueOf(lat).setScale(6, RoundingMode.HALF_UP));
        a.setLongitude(BigDecimal.valueOf(lon).setScale(6, RoundingMode.HALF_UP));
        a.setAtualizadaEm(agora);
        return a;
    }

    /** Troca a lista do estado pela nova numa transação: atualiza as que continuam, cria as novas, tira as que sumiram. */
    private int gravar(String uf, List<Academia> novas) {
        Integer total = transacao.execute(status -> {
            Map<String, Academia> existentes = new HashMap<>();
            academiaRepository.findByUf(uf).forEach(a -> existentes.put(a.getOsmId(), a));
            // Uma academia na divisa pode ter vindo antes com o outro estado.
            List<String> ids = novas.stream().map(Academia::getOsmId).toList();
            for (int i = 0; i < ids.size(); i += 1000) {
                academiaRepository.findByOsmIdIn(ids.subList(i, Math.min(ids.size(), i + 1000)))
                        .forEach(a -> existentes.putIfAbsent(a.getOsmId(), a));
            }

            List<Academia> gravar = new ArrayList<>(novas.size());
            for (Academia nova : novas) {
                Academia a = existentes.remove(nova.getOsmId());
                if (a == null) {
                    gravar.add(nova);
                } else {
                    if (!mesma(a, nova)) {
                        a.setNome(nova.getNome());
                        a.setEndereco(nova.getEndereco());
                        a.setBairro(nova.getBairro());
                        a.setCidade(nova.getCidade());
                        a.setUf(uf);
                        a.setLatitude(nova.getLatitude());
                        a.setLongitude(nova.getLongitude());
                    }
                    a.setAtualizadaEm(nova.getAtualizadaEm());
                    gravar.add(a);
                }
            }
            academiaRepository.saveAll(gravar);

            // As que eram deste estado e não vieram mais saíram do mapa.
            List<Academia> sumiram = existentes.values().stream().filter(a -> uf.equals(a.getUf())).toList();
            if (!sumiram.isEmpty()) {
                localRepository.desligarDasAcademias(sumiram.stream().map(Academia::getId).toList());
                academiaRepository.deleteAll(sumiram);
            }
            return gravar.size();
        });
        return total == null ? 0 : total;
    }

    private static boolean mesma(Academia a, Academia b) {
        return Objects.equals(a.getNome(), b.getNome()) && Objects.equals(a.getEndereco(), b.getEndereco())
                && Objects.equals(a.getBairro(), b.getBairro()) && Objects.equals(a.getCidade(), b.getCidade())
                && Objects.equals(a.getUf(), b.getUf()) && a.getLatitude().compareTo(b.getLatitude()) == 0
                && a.getLongitude().compareTo(b.getLongitude()) == 0;
    }

    private void registrar(String uf, Integer total, String erro) {
        ImportacaoDeAcademias i = importacaoRepository.findById(uf).orElseGet(() -> {
            ImportacaoDeAcademias nova = new ImportacaoDeAcademias();
            nova.setUf(uf);
            return nova;
        });
        LocalDateTime agora = LocalDateTime.now().truncatedTo(ChronoUnit.MICROS);
        i.setTentadaEm(agora);
        if (erro == null) {
            i.setImportadaEm(agora);
            i.setTotal(total);
            i.setErro(null);
        } else {
            i.setErro(cortar(erro, 200));
        }
        importacaoRepository.save(i);
    }

    private static String primeiro(String a, String b) {
        return a != null && !a.isBlank() ? a.trim() : b != null && !b.isBlank() ? b.trim() : null;
    }

    private static String cortar(String texto, int maximo) {
        if (texto == null || texto.isBlank()) return null;
        String t = texto.trim();
        return t.length() <= maximo ? t : t.substring(0, maximo);
    }

    private static void dormir(Duration tempo) {
        try {
            Thread.sleep(tempo);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static class ServidorOcupado extends Exception {
        ServidorOcupado(String mensagem) {
            super(mensagem);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Resposta(List<Elemento> elements, String remark) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Elemento(String type, long id, Double lat, Double lon, Centro center, Map<String, String> tags) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Centro(Double lat, Double lon) {}
}
