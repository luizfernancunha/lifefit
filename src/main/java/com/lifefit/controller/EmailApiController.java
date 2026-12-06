package com.lifefit.controller;

import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.ContaPorEmail;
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
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Map;

/**
 * Esqueci minha senha e a confirmação do email (service/ContaPorEmail). Os caminhos de /api/auth ficam abertos sem
 * login (o link do email pode ser aberto em outro aparelho); o "Reenviar o link" exige login. Sem o serviço de email
 * configurado (Emails.ligado), o front esconde tudo isso e os pedidos novos recebem 503. Link vencido, já usado ou
 * substituído por um mais novo: 410.
 */
@RestController
@RequiredArgsConstructor
public class EmailApiController {

    static final String SEM_EMAIL = "Por enquanto o Life Fit não manda emails.";
    static final String PEDIDO_RECEBIDO = "Se houver uma conta do Life Fit com esse email, mandamos para ele um link "
            + "para criar uma senha nova. O link vale por 1 hora.";
    static final String LINK_DE_SENHA_NAO_VALE = "Este link não vale mais: ele dura 1 hora e funciona uma vez só. "
            + "Peça outro em \"Esqueci minha senha\".";
    static final String LINK_DE_EMAIL_NAO_VALE = "Este link não vale mais: ele dura 48 horas, e um link novo substitui o "
            + "anterior. Entre no Life Fit e peça outro.";

    /** Pedidos de senha nova: por email e por IP, numa hora. */
    static final int PEDIDOS_POR_EMAIL = 3;
    static final int PEDIDOS_POR_IP = 10;
    /** Links abertos (senha nova e confirmação) por IP em 15 minutos. */
    static final int CODIGOS_POR_IP = 20;
    /** "Reenviar o link" por conta, numa hora. */
    static final int REENVIOS_POR_CONTA = 3;

    private final Emails emails;
    private final ContaPorEmail contaPorEmail;
    private final UsuarioRepository usuarioRepository;
    private final LimiteDeTentativas limite;

    public record EsqueciRequest(String email) {}
    public record SenhaNovaRequest(String codigo, String senha) {}
    public record CodigoRequest(String codigo) {}

    /** Se o site manda emails: o front mostra "Esqueci minha senha" e o aviso de email não confirmado só assim. */
    @GetMapping("/api/auth/email")
    public Map<String, Boolean> situacao() {
        return Map.of("ativo", emails.ligado());
    }

    /**
     * Pede o link para criar uma senha nova. A resposta é sempre a mesma, e o email sai depois, na fila: quem pede
     * não fica sabendo se a conta existe.
     */
    @PostMapping("/api/auth/senha/esqueci")
    public ResponseEntity<?> esqueci(@RequestBody EsqueciRequest dados, HttpServletRequest request) {
        if (!emails.ligado()) return erro(HttpStatus.SERVICE_UNAVAILABLE, SEM_EMAIL);
        String email = dados.email() == null ? "" : dados.email().trim();
        if (email.length() > 120 || !AuthApiController.emailValido(email)) {
            return erro(HttpStatus.BAD_REQUEST, "Escreva um email válido.");
        }
        String ip = RegistroDeAcessos.ip(request);
        String chaveDoIp = "senha-nova-ip:" + ip;
        long espera = limite.tentar(chaveDoIp, PEDIDOS_POR_IP, Duration.ofHours(1));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        espera = limite.tentar("senha-nova-email:" + email.toLowerCase(), PEDIDOS_POR_EMAIL, Duration.ofHours(1));
        if (espera > 0) {
            limite.devolver(chaveDoIp);
            return AuthApiController.muitasTentativas(espera);
        }
        contaPorEmail.pedirSenhaNova(email, ip);
        return ResponseEntity.accepted().body(Map.of("mensagem", PEDIDO_RECEBIDO));
    }

    /** Cria a senha nova com o código do link. Devolve o email da conta, para a tela de entrar já vir preenchida. */
    @PostMapping("/api/auth/senha/nova")
    public ResponseEntity<?> senhaNova(@RequestBody SenhaNovaRequest dados, HttpServletRequest request) {
        long espera = limite.tentar("codigo-ip:" + RegistroDeAcessos.ip(request), CODIGOS_POR_IP, Duration.ofMinutes(15));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        String problema = AuthApiController.problemaDaSenha(dados.senha());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        return contaPorEmail.criarSenha(dados.codigo(), dados.senha(), request)
                .<ResponseEntity<?>>map(conta -> ResponseEntity.ok(Map.of("email", conta.getEmail())))
                .orElseGet(() -> erro(HttpStatus.GONE, LINK_DE_SENHA_NAO_VALE));
    }

    /** Confirma o email com o código do link (não precisa estar logado). */
    @PostMapping("/api/auth/email/confirmar")
    public ResponseEntity<?> confirmar(@RequestBody CodigoRequest dados, HttpServletRequest request) {
        long espera = limite.tentar("codigo-ip:" + RegistroDeAcessos.ip(request), CODIGOS_POR_IP, Duration.ofMinutes(15));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        return contaPorEmail.confirmarEmail(dados.codigo(), request)
                .<ResponseEntity<?>>map(conta -> ResponseEntity.ok(Map.of("email", conta.getEmail())))
                .orElseGet(() -> erro(HttpStatus.GONE, LINK_DE_EMAIL_NAO_VALE));
    }

    /** Manda de novo o link de confirmação para o email da conta logada (o anterior deixa de valer). */
    @PostMapping("/api/conta/email/reenviar")
    public ResponseEntity<?> reenviar(@AuthenticationPrincipal UserDetails userDetails) {
        if (!emails.ligado()) return erro(HttpStatus.SERVICE_UNAVAILABLE, SEM_EMAIL);
        Usuario eu = usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        if (eu.emailConfirmado()) return erro(HttpStatus.CONFLICT, "Seu email já está confirmado.");
        long espera = limite.tentar("reenviar-email:" + eu.getId(), REENVIOS_POR_CONTA, Duration.ofHours(1));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        contaPorEmail.enviarConfirmacao(eu.getId());
        return ResponseEntity.accepted().body(Map.of("mensagem",
                "Mandamos um link novo para " + eu.getEmail() + ". Ele vale por 48 horas."));
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
