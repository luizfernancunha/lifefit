package com.lifefit.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Troca endereço, CEP ou ponto por lugar no mapa, e o contrário. Usa o Nominatim (a busca de endereços do
 * OpenStreetMap) e, para o CEP, o ViaCEP. Nada do que passa por aqui é guardado no banco nem nos registros: o
 * profissional grava só o local que escolher, e o CEP do aluno serve só para achar o que está perto.
 *
 * O Nominatim aceita no máximo um pedido por segundo: os pedidos esperam a vez aqui. As respostas ficam numa memória
 * curta (as 500 últimas), para não perguntar duas vezes a mesma coisa.
 */
@Service
public class Enderecos {

    /** Um lugar achado. `nome` é o do próprio lugar, quando o mapa tem (ex.: "Parque Ibirapuera"). */
    public record Endereco(String nome, String descricao, String endereco, String bairro, String cidade, String uf,
                           double latitude, double longitude) {}

    /** O serviço de endereços não respondeu ou está cheio. A mensagem já serve para a tela. */
    public static class Indisponivel extends RuntimeException {
        public Indisponivel(String mensagem) {
            super(mensagem);
        }
    }

    private static final String NAO_RESPONDEU = "A busca de endereços não respondeu agora. Tente de novo em instantes.";
    private static final long INTERVALO = Duration.ofMillis(1100).toNanos();
    private static final long ESPERA_MAXIMA = Duration.ofSeconds(8).toNanos();

    private final JsonMapper json;
    private final String nominatim;
    private final String viacep;
    private final String agente;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final Object vez = new Object();
    private long proximoPedido = 0;
    private final Map<String, List<Endereco>> memoria = Collections.synchronizedMap(new LinkedHashMap<>(64, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, List<Endereco>> maisAntiga) {
            return size() > 500;
        }
    });

    public Enderecos(JsonMapper json,
                     @Value("${lifefit.mapas.nominatim:https://nominatim.openstreetmap.org}") String nominatim,
                     @Value("${lifefit.mapas.viacep:https://viacep.com.br}") String viacep,
                     @Value("${lifefit.mapas.agente:LifeFit/1.0}") String agente) {
        this.json = json;
        this.nominatim = nominatim;
        this.viacep = viacep;
        this.agente = agente;
    }

    /** Até 5 lugares no Brasil para um texto livre ("Parque da Cidade, Brasília", "Rua X, 100, Campinas"). */
    public List<Endereco> procurar(String texto) {
        String chave = "q:" + normalizar(texto);
        List<Endereco> guardado = memoria.get(chave);
        if (guardado != null) return guardado;
        List<Endereco> achados = Arrays.stream(nominatim("/search", Map.of("q", texto.trim(), "limit", "5"), Lugar[].class))
                .map(Enderecos::endereco).filter(Objects::nonNull).toList();
        memoria.put(chave, achados);
        return achados;
    }

    /** O lugar de um CEP (8 números): rua, bairro e cidade pelo ViaCEP; o ponto, pelo Nominatim. */
    public Optional<Endereco> doCep(String cep) {
        String chave = "cep:" + cep;
        List<Endereco> guardado = memoria.get(chave);
        if (guardado != null) return guardado.stream().findFirst();

        Cep dados = pedir(viacep + "/ws/" + cep + "/json/", Cep.class, false);
        Optional<Endereco> achado = Optional.empty();
        if (dados != null && !dados.naoExiste() && dados.localidade() != null && dados.uf() != null) {
            Lugar ponto = null;
            if (dados.logradouro() != null && !dados.logradouro().isBlank()) {
                ponto = primeiro(nominatim("/search", Map.of("street", dados.logradouro(), "city", dados.localidade(),
                        "state", dados.uf(), "limit", "1"), Lugar[].class));
            }
            if (ponto == null) {
                ponto = primeiro(nominatim("/search", Map.of("city", dados.localidade(), "state", dados.uf(),
                        "limit", "1"), Lugar[].class));
            }
            if (ponto != null && ponto.lat() != null && ponto.lon() != null) {
                String rua = vazio(dados.logradouro()) ? null : dados.logradouro();
                String bairro = vazio(dados.bairro()) ? null : dados.bairro();
                achado = Optional.of(new Endereco(null, juntar(rua, bairro, dados.localidade() + " - " + dados.uf()),
                        rua, bairro, dados.localidade(), dados.uf(), Double.parseDouble(ponto.lat()),
                        Double.parseDouble(ponto.lon())));
            }
        }
        memoria.put(chave, achado.map(List::of).orElse(List.of()));
        return achado;
    }

    /** O endereço de um ponto (o profissional marcando o lugar onde está). */
    public Optional<Endereco> doPonto(double latitude, double longitude) {
        Lugar lugar = nominatim("/reverse", Map.of("lat", String.valueOf(latitude), "lon", String.valueOf(longitude),
                "zoom", "18"), Lugar.class);
        if (lugar == null || lugar.lat() == null) return Optional.empty();
        Endereco e = endereco(lugar);
        // O ponto que vale é o marcado, não o do endereço mais perto.
        return Optional.ofNullable(e).map(x -> new Endereco(x.nome(), x.descricao(), x.endereco(), x.bairro(),
                x.cidade(), x.uf(), latitude, longitude));
    }

    private <T> T nominatim(String caminho, Map<String, String> parametros, Class<T> tipo) {
        String consulta = Stream.concat(parametros.entrySet().stream(), Stream.of(
                        Map.entry("format", "jsonv2"), Map.entry("addressdetails", "1"),
                        Map.entry("countrycodes", "br"), Map.entry("accept-language", "pt-BR")))
                .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
        esperarVez();
        return pedir(nominatim + caminho + "?" + consulta, tipo, true);
    }

    private void esperarVez() {
        synchronized (vez) {
            long agora = System.nanoTime();
            long espera = proximoPedido - agora;
            if (espera > ESPERA_MAXIMA) throw new Indisponivel("Muita gente procurando endereço agora. Tente de novo em instantes.");
            if (espera > 0) {
                try {
                    Thread.sleep(Duration.ofNanos(espera));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new Indisponivel(NAO_RESPONDEU);
                }
            }
            proximoPedido = Math.max(agora, proximoPedido) + INTERVALO;
        }
    }

    /** null quando o serviço responde "não achei" (404 do ViaCEP para CEP inválido, por exemplo). */
    private <T> T pedir(String endereco, Class<T> tipo, boolean nominatim) {
        HttpRequest pedido = HttpRequest.newBuilder(URI.create(endereco))
                .timeout(Duration.ofSeconds(10))
                .header("User-Agent", agente)
                .header("Accept", "application/json")
                .GET()
                .build();
        try {
            HttpResponse<String> resposta = http.send(pedido, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (!nominatim && (resposta.statusCode() == 400 || resposta.statusCode() == 404)) return null;
            if (resposta.statusCode() != 200) throw new Indisponivel(NAO_RESPONDEU);
            return json.readValue(resposta.body(), tipo);
        } catch (IOException | JacksonException e) {
            throw new Indisponivel(NAO_RESPONDEU);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Indisponivel(NAO_RESPONDEU);
        }
    }

    private static Endereco endereco(Lugar l) {
        if (l == null || l.lat() == null || l.lon() == null || l.error() != null) return null;
        Map<String, String> a = l.address() == null ? Map.of() : l.address();
        String rua = primeiroDe(a, "road", "pedestrian", "footway");
        String numero = a.get("house_number");
        String endereco = rua == null ? null : numero == null ? rua : rua + ", " + numero;
        String bairro = primeiroDe(a, "suburb", "neighbourhood", "quarter", "city_district");
        String cidade = primeiroDe(a, "city", "town", "village", "municipality");
        String iso = a.get("ISO3166-2-lvl4");
        String uf = iso != null && iso.startsWith("BR-") && ImportarAcademias.UFS.contains(iso.substring(3))
                ? iso.substring(3) : null;
        String nome = vazio(l.name()) || l.name().equals(rua) ? null : l.name();
        String descricao = juntar(nome, endereco, bairro, cidade == null ? null : uf == null ? cidade : cidade + " - " + uf);
        return new Endereco(nome, descricao == null ? l.display_name() : descricao, endereco, bairro, cidade, uf,
                Double.parseDouble(l.lat()), Double.parseDouble(l.lon()));
    }

    private static String primeiroDe(Map<String, String> a, String... chaves) {
        for (String c : chaves) {
            if (!vazio(a.get(c))) return a.get(c);
        }
        return null;
    }

    private static Lugar primeiro(Lugar[] lugares) {
        return lugares == null || lugares.length == 0 ? null : lugares[0];
    }

    private static String juntar(String... partes) {
        String junto = Arrays.stream(partes).filter(p -> !vazio(p)).collect(Collectors.joining(", "));
        return junto.isEmpty() ? null : junto;
    }

    private static boolean vazio(String texto) {
        return texto == null || texto.isBlank();
    }

    private static String normalizar(String texto) {
        return Normalizer.normalize(texto.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replaceAll("\\s+", " ");
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Lugar(String lat, String lon, String name, String display_name, Map<String, String> address, String error) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    /** `erro` vem como true (ou "true", nas versões novas) quando o CEP não existe. */
    record Cep(String logradouro, String bairro, String localidade, String uf, Object erro) {
        boolean naoExiste() {
            return erro != null && !Boolean.FALSE.equals(erro) && !"false".equals(String.valueOf(erro));
        }
    }
}
