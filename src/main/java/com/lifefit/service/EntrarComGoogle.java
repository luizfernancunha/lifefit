package com.lifefit.service;

import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.Serializable;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * O que acontece quando o Google devolve a pessoa ao site (/login/oauth2/code/google), já com a identidade conferida
 * pelo Spring (assinatura do id_token, emissor, validade):
 * <ul>
 *   <li>conta já ligada a este Google: entra;</li>
 *   <li>conta com o mesmo email, ainda sem Google: pede a senha do Life Fit uma vez, para ligar (sem isso, quem
 *   criasse antes uma conta com o email de outra pessoa ganharia acesso quando ela entrasse pelo Google, já que o
 *   cadastro não confirma o email);</li>
 *   <li>email sem conta: guarda a identidade na sessão e manda para "Falta pouco" no /login, que escolhe o tipo de
 *   conta e aceita os termos (GoogleApiController).</li>
 * </ul>
 * Em todos os casos a sessão termina com o mesmo tipo de login do email e senha (UserDetails), que é o que os
 * controllers esperam; a identidade do Google não fica como login.
 */
@Service
@RequiredArgsConstructor
public class EntrarComGoogle implements AuthenticationSuccessHandler, AuthenticationFailureHandler {

    private static final Logger log = LoggerFactory.getLogger(EntrarComGoogle.class);

    /** Atributo da sessão com a identidade do Google que ainda não virou login (conta nova ou conta a ligar). */
    static final String PENDENTE = "lifefit.google.pendente";
    /** Quanto tempo a pessoa tem para terminar o cadastro ou digitar a senha depois de voltar do Google. */
    static final Duration VALIDADE = Duration.ofMinutes(15);

    private final UsuarioRepository usuarioRepository;
    private final CustomUserDetailsService userDetailsService;
    private final SessionRegistry sessoes;
    private final RegistroDeAcessos registros;

    private final SecurityContextRepository contextoDaSessao = new HttpSessionSecurityContextRepository();

    /**
     * Identidade do Google esperando a pessoa terminar. usuarioId preenchido: conta existente a ligar (pede a senha);
     * nulo: conta nova.
     */
    public record Pendente(String googleId, String email, String nome, Long usuarioId, Instant criadoEm)
            implements Serializable {
        public boolean ligar() {
            return usuarioId != null;
        }
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication autenticacao) throws IOException {
        // O Spring já pôs a identidade do Google como login da sessão; ela sai, e só fica o login do Life Fit.
        sairDaSessao(request, response);

        if (!(autenticacao.getPrincipal() instanceof OidcUser google)
                || google.getSubject() == null || google.getEmail() == null
                || !Boolean.TRUE.equals(google.getEmailVerified())) {
            // Sem email confirmado pelo Google não dá para saber de quem é a conta.
            response.sendRedirect("/login?google=erro");
            return;
        }
        response.sendRedirect(destino(google.getSubject(), google.getEmail().trim(), google.getFullName(), request, response));
    }

    /** Decide o que fazer com a identidade do Google e devolve para onde mandar a pessoa. */
    String destino(String googleId, String email, String nome, HttpServletRequest request, HttpServletResponse response) {
        Optional<Usuario> ligada = usuarioRepository.findByGoogleId(googleId);
        if (ligada.isPresent()) {
            iniciarSessao(ligada.get(), request, response);
            registros.registrar(ligada.get().getId(), RegistroDeAcessos.LOGIN, request, "Google");
            return "/";
        }
        Optional<Usuario> mesmoEmail = usuarioRepository.findByEmail(email);
        if (mesmoEmail.isPresent()) {
            Usuario u = mesmoEmail.get();
            if (u.getGoogleId() != null) {
                // O email é de uma conta já ligada a outro Google: não troca a ligação sozinho.
                return "/login?google=outra";
            }
            guardar(request, new Pendente(googleId, u.getEmail(), u.getNome(), u.getId(), Instant.now()));
            return "/login?google=ligar";
        }
        guardar(request, new Pendente(googleId, email, nome, null, Instant.now()));
        return "/login?google=novo";
    }

    /** O Google não confirmou (a pessoa cancelou na tela dele, ou houve erro): volta ao /login com um aviso. */
    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException erro) throws IOException {
        log.info("Entrar com o Google não deu certo: {}", erro.getMessage());
        response.sendRedirect("/login?google=erro");
    }

    /** A identidade guardada nesta sessão, se ainda vale. */
    public Optional<Pendente> pendente(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao == null || !(sessao.getAttribute(PENDENTE) instanceof Pendente p)) return Optional.empty();
        if (p.criadoEm().plus(VALIDADE).isBefore(Instant.now())) {
            sessao.removeAttribute(PENDENTE);
            return Optional.empty();
        }
        return Optional.of(p);
    }

    public void esquecerPendente(HttpServletRequest request) {
        HttpSession sessao = request.getSession(false);
        if (sessao != null) sessao.removeAttribute(PENDENTE);
    }

    /**
     * Login de sessão igual ao do email e senha (AuthApiController): troca o id da sessão, guarda o login nela e a
     * registra, para sair em todos os aparelhos quando a conta for apagada.
     */
    public void iniciarSessao(Usuario usuario, HttpServletRequest request, HttpServletResponse response) {
        UserDetails detalhes = userDetailsService.loadUserByUsername(usuario.getEmail());
        Authentication login = UsernamePasswordAuthenticationToken.authenticated(detalhes, null, detalhes.getAuthorities());
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(login);
        SecurityContextHolder.setContext(contexto);
        contextoDaSessao.saveContext(contexto, request, response);
        sessoes.registerNewSession(request.getSession().getId(), detalhes);
    }

    private void sairDaSessao(HttpServletRequest request, HttpServletResponse response) {
        SecurityContextHolder.clearContext();
        contextoDaSessao.saveContext(SecurityContextHolder.createEmptyContext(), request, response);
        HttpSession sessao = request.getSession(false);
        if (sessao != null) sessoes.removeSessionInformation(sessao.getId());
    }

    private static void guardar(HttpServletRequest request, Pendente pendente) {
        request.getSession().setAttribute(PENDENTE, pendente);
    }
}
