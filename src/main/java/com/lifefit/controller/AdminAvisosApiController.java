package com.lifefit.controller;

import com.lifefit.model.Aviso;
import com.lifefit.model.Usuario;
import com.lifefit.repository.AvisoEnviadoRepository;
import com.lifefit.repository.AvisoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.AvisosPorEmail;
import com.lifefit.service.Emails;
import com.lifefit.service.LimiteDeTentativas;
import com.lifefit.service.RegistroDeAcessos;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Avisos da equipe por email a todas as contas, em Aprovações (ex.: um incidente de segurança, que a LGPD, art. 48,
 * manda comunicar). Só ROLE_ADMIN chega aqui (SecurityConfig, /api/admin/**). O envio é aos poucos, dentro do limite
 * diário (service/AvisosPorEmail); quem criou e quem parou cada aviso fica nos registros de acesso.
 */
@RestController
@RequestMapping("/api/admin/avisos")
@RequiredArgsConstructor
public class AdminAvisosApiController {

    static final int ASSUNTO_MINIMO = 3;
    static final int ASSUNTO_MAXIMO = 120;
    static final int TEXTO_MINIMO = 10;
    static final int TEXTO_MAXIMO = 5000;
    /** Testes por admin numa hora (cada um gasta um email do limite do dia). */
    static final int TESTES_POR_HORA = 10;

    private final AvisoRepository avisoRepository;
    private final AvisoEnviadoRepository enviadoRepository;
    private final UsuarioRepository usuarioRepository;
    private final AvisosPorEmail avisosPorEmail;
    private final Emails emails;
    private final LimiteDeTentativas limite;
    private final RegistroDeAcessos registros;

    public record AvisoRequest(String assunto, String texto) {}

    /** enviados: emails que foram; recusados: endereços que o serviço recusou de vez. */
    public record AvisoDto(Long id, String assunto, LocalDateTime criadoEm, int total, long enviados, long recusados,
                           LocalDateTime concluidoEm, LocalDateTime paradoEm) {}

    /** porDia: quantos avisos cabem por dia no limite de emails; contas: quantas receberiam um aviso criado agora. */
    public record Situacao(boolean emailLigado, int porDia, long contas, List<AvisoDto> avisos) {}

    @GetMapping
    public Situacao situacao() {
        List<AvisoDto> avisos = avisoRepository.findTop10ByOrderByIdDesc().stream().map(this::dto).toList();
        return new Situacao(emails.ligado(), emails.avisosPorDia(), usuarioRepository.count(), avisos);
    }

    /** Manda o aviso só para quem está escrevendo, para conferir antes de mandar a todos. */
    @PostMapping("/teste")
    public ResponseEntity<?> teste(@RequestBody AvisoRequest dados, @AuthenticationPrincipal UserDetails admin) {
        if (!emails.ligado()) return erro(HttpStatus.SERVICE_UNAVAILABLE, EmailApiController.SEM_EMAIL);
        String problema = problema(dados);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        Usuario eu = usuarioRepository.findByEmail(admin.getUsername()).orElseThrow();
        long espera = limite.tentar("aviso-teste:" + eu.getId(), TESTES_POR_HORA, Duration.ofHours(1));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        return switch (avisosPorEmail.mandarTeste(eu.getEmail(), dados.assunto().trim(), dados.texto().trim())) {
            case ENVIADO -> ResponseEntity.ok(Map.of("mensagem", "Mandamos o teste para " + eu.getEmail() + "."));
            case LIMITE -> erro(HttpStatus.TOO_MANY_REQUESTS,
                    "O limite de emails de hoje acabou. Ele recomeça às 21h (horário de Brasília).");
            case RECUSADO -> erro(HttpStatus.BAD_GATEWAY, "O serviço de email recusou o teste.");
            case FALHOU -> erro(HttpStatus.BAD_GATEWAY, "O serviço de email não mandou o teste. Confira a chave, o "
                    + "remetente e o domínio no Resend (o log do servidor diz o motivo).");
        };
    }

    /** Cria o aviso para todas as contas que existem agora. O envio começa em até meio minuto. */
    @PostMapping
    public ResponseEntity<?> criar(@RequestBody AvisoRequest dados, @AuthenticationPrincipal UserDetails admin,
                                   HttpServletRequest request) {
        if (!emails.ligado()) return erro(HttpStatus.SERVICE_UNAVAILABLE, EmailApiController.SEM_EMAIL);
        String problema = problema(dados);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        if (avisoRepository.findFirstByConcluidoEmIsNullAndParadoEmIsNullOrderByIdAsc().isPresent()) {
            return erro(HttpStatus.CONFLICT, "Um aviso ainda está sendo enviado. Espere ele terminar ou pare o envio dele.");
        }
        Long ate = usuarioRepository.maiorId();
        if (ate == null) return erro(HttpStatus.CONFLICT, "Não há contas para avisar.");

        Aviso aviso = new Aviso();
        aviso.setAssunto(dados.assunto().trim());
        aviso.setTexto(dados.texto().trim());
        aviso.setCriadoEm(LocalDateTime.now());
        aviso.setAteUsuarioId(ate);
        aviso.setTotal((int) usuarioRepository.countByIdLessThanEqual(ate));
        avisoRepository.save(aviso);
        registros.registrar(adminId(admin), RegistroDeAcessos.AVISO_CRIADO, request,
                "aviso " + aviso.getId() + ", " + aviso.getTotal() + " contas");
        return ResponseEntity.status(HttpStatus.CREATED).body(dto(aviso));
    }

    /** Para o envio. Quem já recebeu, recebeu; o resto não recebe mais este aviso. */
    @PostMapping("/{id}/parar")
    public ResponseEntity<?> parar(@PathVariable Long id, @AuthenticationPrincipal UserDetails admin,
                                   HttpServletRequest request) {
        if (avisoRepository.findById(id).isEmpty()) return erro(HttpStatus.NOT_FOUND, "Aviso não encontrado.");
        if (avisoRepository.parar(id, LocalDateTime.now()) == 0) {
            return erro(HttpStatus.CONFLICT, "Este aviso já não está sendo enviado.");
        }
        registros.registrar(adminId(admin), RegistroDeAcessos.AVISO_PARADO, request, "aviso " + id);
        return ResponseEntity.ok(dto(avisoRepository.findById(id).orElseThrow()));
    }

    private static String problema(AvisoRequest dados) {
        String assunto = dados.assunto() == null ? "" : dados.assunto().trim();
        String texto = dados.texto() == null ? "" : dados.texto().trim();
        if (assunto.length() < ASSUNTO_MINIMO || assunto.length() > ASSUNTO_MAXIMO) {
            return "Escreva um assunto de " + ASSUNTO_MINIMO + " a " + ASSUNTO_MAXIMO + " caracteres.";
        }
        if (texto.length() < TEXTO_MINIMO || texto.length() > TEXTO_MAXIMO) {
            return "Escreva um texto de " + TEXTO_MINIMO + " a 5.000 caracteres.";
        }
        return null;
    }

    private AvisoDto dto(Aviso a) {
        return new AvisoDto(a.getId(), a.getAssunto(), a.getCriadoEm(), a.getTotal() == null ? 0 : a.getTotal(),
                enviadoRepository.countByAvisoIdAndErroIsNull(a.getId()),
                enviadoRepository.countByAvisoIdAndErroIsNotNull(a.getId()),
                a.getConcluidoEm(), a.getParadoEm());
    }

    private Long adminId(UserDetails admin) {
        return usuarioRepository.findByEmail(admin.getUsername()).map(Usuario::getId).orElse(null);
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
