package com.lifefit.controller;

import com.lifefit.model.Mensagem;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.MensagemRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Conversas entre aluno e profissional. Só conversa quem tem acompanhamento em andamento
 * (aguardando pagamento ou ativo).
 * Quem enviou pode editar a mensagem e apagá-la para todos, cada coisa dentro do seu prazo
 * (`lifefit.conversas.*`); cada um dos dois apaga para si a qualquer hora. O texto fica cifrado no banco
 * (ver CifraDeMensagens).
 */
@RestController
public class ConversasApiController {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final Set<Vinculo.Status> EM_ANDAMENTO = EnumSet.of(Vinculo.Status.AGUARDANDO_PAGAMENTO, Vinculo.Status.ATIVO);
    private static final int MAXIMO = 2000;

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final MensagemRepository mensagemRepository;
    private final Duration prazoParaEditar;
    private final Duration prazoParaApagar;

    public ConversasApiController(UsuarioRepository usuarioRepository, VinculoRepository vinculoRepository,
                                  MensagemRepository mensagemRepository,
                                  @Value("${lifefit.conversas.prazo-para-editar:15m}") Duration prazoParaEditar,
                                  @Value("${lifefit.conversas.prazo-para-apagar:1h}") Duration prazoParaApagar) {
        this.usuarioRepository = usuarioRepository;
        this.vinculoRepository = vinculoRepository;
        this.mensagemRepository = mensagemRepository;
        this.prazoParaEditar = prazoParaEditar;
        this.prazoParaApagar = prazoParaApagar;
    }

    public record ContatoDto(Long id, String nome, String tipo, String foto) {}

    /**
     * Uma mensagem como a tela mostra. Apagada para todos, vem sem texto.
     * `segundosParaEditar` e `segundosParaApagar`: quanto falta para acabar cada prazo (0 quando não dá mais
     * ou quando a mensagem não é minha). A tela conta a partir de quando recebeu, sem depender do relógio do aparelho.
     */
    public record MensagemDto(Long id, String texto, LocalDateTime enviadaEm, boolean minha, boolean editada,
                              boolean apagada, LocalDateTime alteradaEm, long segundosParaEditar, long segundosParaApagar) {}

    public record ConversaDto(ContatoDto contato, MensagemDto ultima, long naoLidas) {}
    public record PrazosDto(long editarEmSegundos, long apagarEmSegundos) {}
    public record TextoRequest(String texto) {}

    /** Uma linha por pessoa com quem posso conversar, as com mensagem mais recente primeiro. */
    @GetMapping("/api/conversas")
    public List<ConversaDto> conversas(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        LocalDateTime agora = agora();
        List<ConversaDto> lista = new ArrayList<>();
        for (Usuario ele : contatos(eu).values()) {
            MensagemDto ultima = mensagemRepository.recentes(eu.getId(), ele.getId(), PageRequest.of(0, 1)).stream()
                    .findFirst().map(m -> paraDto(m, eu, agora)).orElse(null);
            long naoLidas = mensagemRepository.naoLidas(eu.getId(), ele.getId());
            lista.add(new ConversaDto(contato(ele), ultima, naoLidas));
        }
        lista.sort(Comparator.comparing((ConversaDto c) -> c.ultima() == null ? 0L : c.ultima().id()).reversed());
        return lista;
    }

    /**
     * As 100 últimas mensagens com um contato. Com `depois` (id da última que a tela tem), só as que chegaram
     * depois dela; com `alteradas` também, junta as que a tela já tem e foram editadas ou apagadas depois desse
     * momento (a tela manda o `alteradaEm` ou `enviadaEm` mais recente que já recebeu).
     * Abrir a conversa marca como lidas as que ele mandou.
     */
    @GetMapping("/api/conversas/{contatoId}")
    @Transactional
    public ResponseEntity<?> conversa(@PathVariable Long contatoId,
                                      @RequestParam(required = false) Long depois,
                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime alteradas,
                                      @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Usuario ele = contatos(eu).get(contatoId);
        if (ele == null) return semAcesso();

        List<Mensagem> mensagens = new ArrayList<>();
        if (depois != null) {
            if (alteradas != null) mensagens.addAll(mensagemRepository.alteradasDesde(eu.getId(), contatoId, alteradas, depois));
            mensagens.addAll(mensagemRepository.depoisDe(eu.getId(), contatoId, depois));
        } else {
            mensagens.addAll(mensagemRepository.recentes(eu.getId(), contatoId, PageRequest.of(0, 100)));
            Collections.reverse(mensagens);
        }
        mensagemRepository.marcarLidas(eu.getId(), contatoId);
        LocalDateTime agora = agora();
        return ResponseEntity.ok(Map.of(
                "contato", contato(ele),
                "mensagens", mensagens.stream().map(m -> paraDto(m, eu, agora)).toList(),
                "prazos", new PrazosDto(prazoParaEditar.toSeconds(), prazoParaApagar.toSeconds())));
    }

    @PostMapping("/api/conversas/{contatoId}")
    public ResponseEntity<?> enviar(@PathVariable Long contatoId, @RequestBody TextoRequest dados,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!contatos(eu).containsKey(contatoId)) return semAcesso();
        String texto = limpo(dados.texto());
        ResponseEntity<?> problema = problemaNoTexto(texto);
        if (problema != null) return problema;

        LocalDateTime agora = agora();
        Mensagem m = new Mensagem();
        m.setIdRemetente(eu.getId());
        m.setIdDestinatario(contatoId);
        m.setMensagem(texto);
        m.setDataEnvio(agora);
        m.setLida(false);
        mensagemRepository.save(m);
        return ResponseEntity.status(HttpStatus.CREATED).body(paraDto(m, eu, agora));
    }

    /** Quem enviou troca o texto, dentro do prazo. A mensagem passa a mostrar "editada". */
    @PutMapping("/api/conversas/{contatoId}/mensagens/{mensagemId}")
    @Transactional
    public ResponseEntity<?> editar(@PathVariable Long contatoId, @PathVariable Long mensagemId,
                                    @RequestBody TextoRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!contatos(eu).containsKey(contatoId)) return semAcesso();
        Mensagem m = daConversa(mensagemId, eu, contatoId);
        if (m == null) return naoEncontrada();
        if (!m.getIdRemetente().equals(eu.getId())) return erro(HttpStatus.FORBIDDEN, "Só quem enviou pode editar a mensagem.");
        if (m.getApagadaEm() != null) return erro(HttpStatus.CONFLICT, "Esta mensagem foi apagada.");
        LocalDateTime agora = agora();
        if (passou(m, prazoParaEditar, agora)) {
            return erro(HttpStatus.CONFLICT, "Já passou o prazo de " + legivel(prazoParaEditar) + " para editar esta mensagem.");
        }
        String texto = limpo(dados.texto());
        ResponseEntity<?> problema = problemaNoTexto(texto);
        if (problema != null) return problema;

        if (!texto.equals(m.getMensagem())) {
            m.setMensagem(texto);
            m.setEditadaEm(agora);
            m.setAlteradaEm(agora);
        }
        return ResponseEntity.ok(paraDto(m, eu, agora));
    }

    /**
     * `para=todos`: quem enviou apaga dos dois lados, dentro do prazo. O texto sai do banco e fica o aviso.
     * `para=mim`: qualquer um dos dois tira a mensagem só da própria tela, a qualquer hora.
     */
    @DeleteMapping("/api/conversas/{contatoId}/mensagens/{mensagemId}")
    @Transactional
    public ResponseEntity<?> apagar(@PathVariable Long contatoId, @PathVariable Long mensagemId,
                                    @RequestParam(required = false) String para,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!contatos(eu).containsKey(contatoId)) return semAcesso();
        if (!"todos".equals(para) && !"mim".equals(para)) {
            return erro(HttpStatus.BAD_REQUEST, "Diga se é para apagar para todos ou só para você.");
        }
        Mensagem m = daConversa(mensagemId, eu, contatoId);
        if (m == null) return naoEncontrada();
        boolean minha = m.getIdRemetente().equals(eu.getId());

        if ("mim".equals(para)) {
            if (minha) m.setOcultaRemetente(true);
            else m.setOcultaDestinatario(true);
            return ResponseEntity.noContent().build();
        }

        if (!minha) return erro(HttpStatus.FORBIDDEN, "Só quem enviou pode apagar para todos. Você pode apagar só para você.");
        LocalDateTime agora = agora();
        if (m.getApagadaEm() == null) {
            if (passou(m, prazoParaApagar, agora)) {
                return erro(HttpStatus.CONFLICT, "Já passou o prazo de " + legivel(prazoParaApagar)
                        + " para apagar para todos. Você ainda pode apagar só para você.");
            }
            m.setMensagem(null);
            m.setApagadaEm(agora);
            m.setAlteradaEm(agora);
        }
        return ResponseEntity.ok(paraDto(m, eu, agora));
    }

    /** Quem está do outro lado de cada acompanhamento em andamento, por id. */
    private Map<Long, Usuario> contatos(Usuario eu) {
        List<Vinculo> vinculos = "aluno".equals(eu.getTipo())
                ? vinculoRepository.findByAlunoIdOrderByCriadoEmDesc(eu.getId())
                : vinculoRepository.findByProfissionalIdOrderByCriadoEmDesc(eu.getId());
        Set<Long> ids = new LinkedHashSet<>();
        for (Vinculo v : vinculos) {
            if (EM_ANDAMENTO.contains(v.getStatus())) {
                ids.add("aluno".equals(eu.getTipo()) ? v.getProfissionalId() : v.getAlunoId());
            }
        }
        Map<Long, Usuario> porId = new LinkedHashMap<>();
        usuarioRepository.findAllById(ids).forEach(u -> porId.put(u.getId(), u));
        return porId;
    }

    /** A mensagem, se é desta conversa e eu ainda a vejo (não apaguei só para mim). */
    private Mensagem daConversa(Long mensagemId, Usuario eu, Long contatoId) {
        return mensagemRepository.findById(mensagemId).filter(m ->
                (eu.getId().equals(m.getIdRemetente()) && contatoId.equals(m.getIdDestinatario()) && !m.isOcultaRemetente())
                        || (contatoId.equals(m.getIdRemetente()) && eu.getId().equals(m.getIdDestinatario()) && !m.isOcultaDestinatario()))
                .orElse(null);
    }

    private static ContatoDto contato(Usuario u) {
        String foto = u.getFoto() == null || u.getFoto().isBlank() ? null : "/uploads/" + u.getFoto();
        return new ContatoDto(u.getId(), u.getNome(), u.getTipo(), foto);
    }

    private MensagemDto paraDto(Mensagem m, Usuario eu, LocalDateTime agora) {
        boolean minha = m.getIdRemetente().equals(eu.getId());
        boolean apagada = m.getApagadaEm() != null;
        boolean daParaMudar = minha && !apagada;
        return new MensagemDto(m.getId(), apagada ? null : m.getMensagem(), m.getDataEnvio(), minha,
                !apagada && m.getEditadaEm() != null, apagada, m.getAlteradaEm(),
                daParaMudar ? falta(m, prazoParaEditar, agora) : 0,
                daParaMudar ? falta(m, prazoParaApagar, agora) : 0);
    }

    private static boolean passou(Mensagem m, Duration prazo, LocalDateTime agora) {
        return m.getDataEnvio() == null || !agora.isBefore(m.getDataEnvio().plus(prazo));
    }

    /** Segundos inteiros até acabar o prazo, arredondados para baixo: a tela nunca promete mais do que o servidor aceita. */
    private static long falta(Mensagem m, Duration prazo, LocalDateTime agora) {
        if (m.getDataEnvio() == null) return 0;
        return Math.max(0, Duration.between(agora, m.getDataEnvio().plus(prazo)).toSeconds());
    }

    /** "15 minutos", "1 hora", "30 segundos". */
    private static String legivel(Duration prazo) {
        long s = prazo.toSeconds();
        if (s % 3600 == 0) return quantos(s / 3600, "hora", "horas");
        if (s % 60 == 0) return quantos(s / 60, "minuto", "minutos");
        return quantos(s, "segundo", "segundos");
    }

    private static String quantos(long n, String um, String varios) {
        return n + " " + (n == 1 ? um : varios);
    }

    private static String limpo(String texto) {
        return texto == null ? "" : texto.strip();
    }

    private static ResponseEntity<?> problemaNoTexto(String texto) {
        if (texto.isEmpty()) return erro(HttpStatus.BAD_REQUEST, "Escreva uma mensagem.");
        if (texto.length() > MAXIMO) return erro(HttpStatus.BAD_REQUEST, "A mensagem pode ter até " + MAXIMO + " caracteres.");
        return null;
    }

    /** Hora de São Paulo, como as mensagens sempre foram gravadas, sem passar dos microssegundos que o banco guarda. */
    private static LocalDateTime agora() {
        return LocalDateTime.now(FUSO).truncatedTo(ChronoUnit.MICROS);
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> semAcesso() {
        return erro(HttpStatus.FORBIDDEN, "Você só conversa com quem tem acompanhamento em andamento com você.");
    }

    private static ResponseEntity<Map<String, String>> naoEncontrada() {
        return erro(HttpStatus.NOT_FOUND, "Mensagem não encontrada.");
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
