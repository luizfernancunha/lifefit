package com.lifefit.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.lifefit.model.EmailEnviado;
import com.lifefit.repository.EmailEnviadoRepository;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/**
 * Manda os emails do site pelo Resend (resend.com), pela API HTTP: o Railway não deixa sair SMTP no plano Hobby.
 * Liga sozinho quando há chave, remetente e o endereço do site (lifefit.site-url: os links dos emails apontam para ele,
 * nunca para o endereço que veio num pedido). Desligado, as telas que dependem dele ("Esqueci minha senha", a
 * confirmação do email e os avisos da equipe) não aparecem, como o botão do Google.
 *
 * Para testar nesta máquina sem mandar nada: lifefit.email.pasta grava cada email como arquivo .html nessa pasta, com
 * o link e o código dentro (só para testes).
 *
 * Limite: conta os emails mandados desde a meia-noite UTC (quando o limite diário do Resend recomeça, 21h em Brasília)
 * e não passa de lifefit.email.limite-por-dia (100 no plano grátis). Os avisos da equipe deixam uma reserva para os
 * emails de senha e de confirmação. Um pedido por vez à API, com um intervalo curto entre eles (o Resend aceita 10 por
 * segundo).
 *
 * Nunca escreve no log o endereço, o link ou o código de um email.
 */
@Service
public class Emails {

    /** O que o email é. Fica, só o tipo e a hora, em emails_enviados. */
    public enum Tipo { SENHA, EMAIL, AVISO, TESTE }

    /** Um email pronto para mandar. */
    public record Email(String para, String assunto, String html, String texto) {}

    /**
     * ENVIADO: foi. LIMITE: passou do limite do dia (o nosso ou o do Resend); tente mais tarde. RECUSADO: o Resend
     * recusou este email (status 400, um campo inválido, como o endereço); não adianta tentar de novo. FALHOU: o
     * Resend não respondeu ou recusou a chave, o remetente ou o domínio (o log diz o motivo); vale tentar mais tarde.
     */
    public enum Resultado { ENVIADO, LIMITE, RECUSADO, FALHOU }

    /** A configuração: lifefit.email.* e lifefit.site-url. */
    record Configuracao(String chave, String remetente, String responderPara, String site, String pasta,
                        int limitePorDia, int reservaPorDia) {}

    /** Quem leva o pedido ao Resend; trocado nos testes. */
    interface Transporte {
        Resposta enviar(String json, String idempotencia) throws IOException, InterruptedException;
    }

    record Resposta(int status, String corpo) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ErroDoResend(String name) {}

    private static final Logger log = LoggerFactory.getLogger(Emails.class);
    private static final Pattern SITE = Pattern.compile(
            "^(https://[^\\s/?#]+|http://(([a-z0-9-]+\\.)*localhost|127\\.0\\.0\\.1|\\[::1\\])(:\\d+)?)(/[^\\s?#]*)?$");
    private static final Pattern NOME_DO_ERRO = Pattern.compile("^[a-z_]{1,40}$");
    private static final DateTimeFormatter NOME_DO_ARQUIVO = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS");

    private final EmailEnviadoRepository enviados;
    private final JsonMapper json;
    private final Configuracao config;
    private final Transporte transporte;
    private final Executor fila;
    private final long intervalo;
    private final String site;
    private final boolean ligado;
    private final Object vez = new Object();
    private long proximoPedido;

    @Autowired
    public Emails(EmailEnviadoRepository enviados, JsonMapper json,
                  @Value("${lifefit.email.chave:}") String chave,
                  @Value("${lifefit.email.remetente:}") String remetente,
                  @Value("${lifefit.email.responder-para:}") String responderPara,
                  @Value("${lifefit.site-url:}") String site,
                  @Value("${lifefit.email.pasta:}") String pasta,
                  @Value("${lifefit.email.limite-por-dia:100}") int limitePorDia,
                  @Value("${lifefit.email.reserva-por-dia:30}") int reservaPorDia,
                  @Value("${lifefit.email.api:https://api.resend.com/emails}") String api,
                  @Value("${lifefit.mapas.agente:LifeFit/1.0}") String agente) {
        this(enviados, json, new Configuracao(chave, remetente, responderPara, site, pasta, limitePorDia, reservaPorDia),
                resend(api, chave, agente), filaPropria(), Duration.ofMillis(250));
    }

    Emails(EmailEnviadoRepository enviados, JsonMapper json, Configuracao config, Transporte transporte,
           Executor fila, Duration intervalo) {
        this.enviados = enviados;
        this.json = json;
        this.config = new Configuracao(limpo(config.chave()), limpo(config.remetente()), limpo(config.responderPara()),
                limpo(config.site()), limpo(config.pasta()), Math.max(0, config.limitePorDia()),
                Math.max(0, Math.min(config.reservaPorDia(), config.limitePorDia())));
        this.transporte = transporte;
        this.fila = fila;
        this.intervalo = intervalo.toNanos();
        this.proximoPedido = System.nanoTime();
        this.site = enderecoDoSite(this.config.site());
        boolean comPasta = !this.config.pasta().isEmpty();
        boolean comResend = !this.config.chave().isEmpty() && !this.config.remetente().isEmpty();
        this.ligado = site != null && (comPasta || comResend);
        if (!this.config.site().isEmpty() && site == null) {
            log.warn("lifefit.site-url precisa começar com https:// (ou http://localhost nos testes): os emails ficam desligados.");
        } else if (site == null && (comPasta || comResend)) {
            log.warn("Falta lifefit.site-url (LIFEFIT_SITE_URL), o endereço do site para os links: os emails ficam desligados.");
        }
        if (ligado && comPasta) {
            log.info("Emails ligados em modo de teste: cada email vira um arquivo em {}, nada é enviado.",
                    Path.of(this.config.pasta()).toAbsolutePath());
        } else if (ligado) {
            log.info("Emails ligados, pelo Resend.");
        }
    }

    /** Se o site manda emails. Desligado, as telas que dependem deles não aparecem. */
    public boolean ligado() {
        return ligado;
    }

    /** Endereço de uma tela do site com o código no fim, depois do #: o código não vai ao servidor ao abrir a página. */
    public String link(String caminho, String codigo) {
        return site + caminho + "#codigo=" + codigo;
    }

    /** Quantos emails por dia cabem aos avisos da equipe: o limite menos a reserva para senha e confirmação. */
    public int avisosPorDia() {
        return config.limitePorDia() - config.reservaPorDia();
    }

    /** Quantos avisos ainda dá para mandar hoje (até a meia-noite UTC), deixando a reserva. */
    public int disponiveisParaAvisos() {
        if (!ligado) return 0;
        long sobra = avisosPorDia() - enviadosHoje();
        return (int) Math.max(0, sobra);
    }

    /**
     * Faz uma tarefa depois, na fila dos emails (uma por vez, fora do pedido): quem pede uma senha nova recebe a
     * resposta no mesmo tempo, exista a conta ou não.
     */
    public void naFila(Runnable tarefa) {
        fila.execute(() -> {
            try {
                tarefa.run();
            } catch (RuntimeException e) {
                log.error("Falha ao preparar ou mandar um email.", e);
            }
        });
    }

    /**
     * Manda um email agora, esperando a resposta (fica na vez dos outros emails). Não passa do limite do dia: os
     * avisos param antes, deixando a reserva para os emails de senha e de confirmação.
     */
    public Resultado enviar(Tipo tipo, Email email, String idempotencia) {
        if (!ligado) return Resultado.FALHOU;
        synchronized (vez) {
            long limite = tipo == Tipo.AVISO ? avisosPorDia() : config.limitePorDia();
            if (enviadosHoje() >= limite) {
                if (tipo != Tipo.AVISO) log.warn("Limite diário de emails alcançado: um email de {} não foi enviado.", tipo);
                return Resultado.LIMITE;
            }
            esperarAVez();
            Resultado resultado = config.pasta().isEmpty() ? mandarAoResend(email, idempotencia) : gravarNaPasta(tipo, email);
            if (resultado == Resultado.ENVIADO) {
                EmailEnviado e = new EmailEnviado();
                e.setTipo(tipo.name());
                e.setEnviadoEm(LocalDateTime.now());
                enviados.save(e);
            }
            return resultado;
        }
    }

    /** Uma vez por dia, às 3h25, esquece os emails com mais de 2 dias (só servem para a conta do limite). */
    @Scheduled(cron = "0 25 3 * * *")
    public void apagarAntigos() {
        enviados.apagarAntesDe(LocalDateTime.now().minusDays(2));
    }

    @PreDestroy
    void parar() {
        if (fila instanceof ExecutorService servico) servico.shutdown();
    }

    /** Emails mandados desde a meia-noite UTC, quando o limite diário do Resend recomeça. */
    long enviadosHoje() {
        LocalDateTime desde = ZonedDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.DAYS)
                .withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        return enviados.countByEnviadoEmGreaterThanEqual(desde);
    }

    private void esperarAVez() {
        long espera = proximoPedido - System.nanoTime();
        if (espera > 0) {
            try {
                TimeUnit.NANOSECONDS.sleep(espera);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        proximoPedido = System.nanoTime() + intervalo;
    }

    private Resultado mandarAoResend(Email email, String idempotencia) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("from", config.remetente());
        corpo.put("to", List.of(email.para()));
        corpo.put("subject", email.assunto());
        corpo.put("html", email.html());
        corpo.put("text", email.texto());
        if (!config.responderPara().isEmpty()) corpo.put("reply_to", config.responderPara());
        Resposta resposta;
        try {
            resposta = transporte.enviar(json.writeValueAsString(corpo), idempotencia);
        } catch (IOException e) {
            log.warn("O Resend não respondeu ({}).", e.getClass().getSimpleName());
            return Resultado.FALHOU;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Resultado.FALHOU;
        }
        int status = resposta.status();
        if (status >= 200 && status < 300) return Resultado.ENVIADO;
        String erro = nomeDoErro(resposta.corpo());
        if (status == 429) {
            log.warn("O Resend pediu para esperar: {} ({}).", status, erro);
            return Resultado.LIMITE;
        }
        if (status == 400) {
            log.warn("O Resend recusou um email: {} ({}).", status, erro);
            return Resultado.RECUSADO;
        }
        log.error("O Resend recusou o pedido: {} ({}). Confira a chave, o remetente e o domínio no Resend.", status, erro);
        return Resultado.FALHOU;
    }

    /** O nome do erro que o Resend devolve (ex.: validation_error), sem a mensagem, que pode trazer um endereço. */
    private String nomeDoErro(String corpo) {
        if (corpo == null || corpo.isBlank()) return "sem detalhe";
        try {
            String nome = json.readValue(corpo, ErroDoResend.class).name();
            return nome != null && NOME_DO_ERRO.matcher(nome).matches() ? nome : "sem detalhe";
        } catch (JacksonException e) {
            return "sem detalhe";
        }
    }

    private Resultado gravarNaPasta(Tipo tipo, Email email) {
        try {
            Path pasta = Path.of(config.pasta()).toAbsolutePath();
            Files.createDirectories(pasta);
            String nome = LocalDateTime.now().format(NOME_DO_ARQUIVO) + "-" + tipo.name().toLowerCase() + ".html";
            String cabecalho = "<!-- Para: " + semFimDeComentario(email.para())
                    + " | Assunto: " + semFimDeComentario(email.assunto()) + " -->\n";
            String texto = "\n<!-- Texto puro:\n" + semFimDeComentario(email.texto()) + "\n-->\n";
            Files.writeString(pasta.resolve(nome), cabecalho + email.html() + texto, StandardCharsets.UTF_8);
            return Resultado.ENVIADO;
        } catch (IOException e) {
            log.warn("Não foi possível gravar o email na pasta de teste: {}", e.getMessage());
            return Resultado.FALHOU;
        }
    }

    private static String semFimDeComentario(String texto) {
        return texto == null ? "" : texto.replace("--", "- -");
    }

    /** O endereço do site sem a barra do fim, ou null se não serve para links (precisa de https, menos no localhost). */
    static String enderecoDoSite(String valor) {
        if (valor == null) return null;
        String site = valor.trim();
        while (site.endsWith("/")) site = site.substring(0, site.length() - 1);
        return SITE.matcher(site).matches() ? site : null;
    }

    private static String limpo(String valor) {
        return valor == null ? "" : valor.trim();
    }

    private static Transporte resend(String api, String chave, String agente) {
        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
        return (corpo, idempotencia) -> {
            HttpRequest.Builder pedido = HttpRequest.newBuilder(URI.create(api))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + limpo(chave))
                    .header("Content-Type", "application/json")
                    .header("User-Agent", agente)
                    .POST(HttpRequest.BodyPublishers.ofString(corpo, StandardCharsets.UTF_8));
            if (idempotencia != null) pedido.header("Idempotency-Key", idempotencia);
            HttpResponse<String> resposta = http.send(pedido.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return new Resposta(resposta.statusCode(), resposta.body());
        };
    }

    /** Uma linha só para os emails, com até 1000 tarefas esperando (o resto é descartado, com aviso no log). */
    private static ExecutorService filaPropria() {
        return new ThreadPoolExecutor(1, 1, 0, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>(1000), tarefa -> {
            Thread linha = new Thread(tarefa, "emails");
            linha.setDaemon(true);
            return linha;
        }, (tarefa, executor) -> log.warn("Fila de emails cheia: um email foi descartado."));
    }
}
