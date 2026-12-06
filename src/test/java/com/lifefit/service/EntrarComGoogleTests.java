package com.lifefit.service;

import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** O que acontece quando o Google devolve a pessoa (EntrarComGoogle). Sem banco: o repositório é simulado. */
class EntrarComGoogleTests {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final CustomUserDetailsService detalhes = mock(CustomUserDetailsService.class);
    private final RegistroDeAcessos registros = mock(RegistroDeAcessos.class);
    private final SessionRegistryImpl sessoes = new SessionRegistryImpl();
    private final EntrarComGoogle entrar = new EntrarComGoogle(usuarios, detalhes, sessoes, registros);

    private MockHttpServletRequest request;
    private MockHttpServletResponse response;

    @BeforeEach
    void preparar() {
        SecurityContextHolder.clearContext();
        request = new MockHttpServletRequest();
        request.setSession(new MockHttpSession());
        response = new MockHttpServletResponse();
        when(usuarios.findByGoogleId(anyString())).thenReturn(Optional.empty());
        when(usuarios.findByEmail(anyString())).thenReturn(Optional.empty());
        when(detalhes.loadUserByUsername(anyString())).thenAnswer(i ->
                User.withUsername(i.getArgument(0)).password("x").roles("ALUNO").build());
    }

    @Test
    void contaLigadaEntra() {
        when(usuarios.findByGoogleId("g-1")).thenReturn(Optional.of(conta(7L, "ana@exemplo.test", "g-1")));

        assertThat(entrar.destino("g-1", "ana@exemplo.test", "Ana", request, response)).isEqualTo("/");

        SecurityContext salvo = (SecurityContext) request.getSession()
                .getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertThat(salvo.getAuthentication().getName()).isEqualTo("ana@exemplo.test");
        assertThat(salvo.getAuthentication().getPrincipal()).isInstanceOf(User.class);
        assertThat(sessoes.getAllSessions(salvo.getAuthentication().getPrincipal(), false)).hasSize(1);
        assertThat(entrar.pendente(request)).isEmpty();
        verify(registros).registrar(eq(7L), eq(RegistroDeAcessos.LOGIN), any(), eq("Google"));
    }

    @Test
    void contaComOMesmoEmailPedeASenhaParaLigar() {
        when(usuarios.findByEmail("ana@exemplo.test")).thenReturn(Optional.of(conta(7L, "ana@exemplo.test", null)));

        assertThat(entrar.destino("g-1", "ana@exemplo.test", "Ana", request, response)).isEqualTo("/login?google=ligar");

        assertThat(semLogin()).isTrue();
        EntrarComGoogle.Pendente p = entrar.pendente(request).orElseThrow();
        assertThat(p.ligar()).isTrue();
        assertThat(p.usuarioId()).isEqualTo(7L);
        assertThat(p.googleId()).isEqualTo("g-1");
    }

    @Test
    void emailLigadoAOutroGoogleNaoTrocaALigacao() {
        when(usuarios.findByEmail("ana@exemplo.test")).thenReturn(Optional.of(conta(7L, "ana@exemplo.test", "g-outro")));

        assertThat(entrar.destino("g-1", "ana@exemplo.test", "Ana", request, response)).isEqualTo("/login?google=outra");

        assertThat(semLogin()).isTrue();
        assertThat(entrar.pendente(request)).isEmpty();
    }

    @Test
    void emailNovoVaiParaOCadastro() {
        assertThat(entrar.destino("g-1", "novo@exemplo.test", "Pessoa Nova", request, response)).isEqualTo("/login?google=novo");

        assertThat(semLogin()).isTrue();
        EntrarComGoogle.Pendente p = entrar.pendente(request).orElseThrow();
        assertThat(p.ligar()).isFalse();
        assertThat(p.email()).isEqualTo("novo@exemplo.test");
        assertThat(p.nome()).isEqualTo("Pessoa Nova");
    }

    @Test
    void emailNaoConfirmadoPeloGoogleNaoEntra() throws Exception {
        entrar.onAuthenticationSuccess(request, response, doGoogle("g-1", "ana@exemplo.test", false));

        assertThat(response.getRedirectedUrl()).isEqualTo("/login?google=erro");
        assertThat(semLogin()).isTrue();
        assertThat(entrar.pendente(request)).isEmpty();
    }

    @Test
    void identidadeDoGoogleNaoFicaComoLogin() throws Exception {
        when(usuarios.findByGoogleId("g-1")).thenReturn(Optional.of(conta(7L, "ana@exemplo.test", "g-1")));

        entrar.onAuthenticationSuccess(request, response, doGoogle("g-1", "ana@exemplo.test", true));

        assertThat(response.getRedirectedUrl()).isEqualTo("/");
        SecurityContext salvo = (SecurityContext) request.getSession()
                .getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertThat(salvo.getAuthentication().getPrincipal()).isInstanceOf(User.class);
    }

    @Test
    void pendenteVencidoSome() {
        request.getSession().setAttribute(EntrarComGoogle.PENDENTE, new EntrarComGoogle.Pendente(
                "g-1", "novo@exemplo.test", "Nova", null, Instant.now().minus(EntrarComGoogle.VALIDADE).minusSeconds(1)));

        assertThat(entrar.pendente(request)).isEmpty();
        assertThat(request.getSession().getAttribute(EntrarComGoogle.PENDENTE)).isNull();
    }

    private boolean semLogin() {
        return request.getSession().getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY) == null
                && SecurityContextHolder.getContext().getAuthentication() == null;
    }

    private static Usuario conta(Long id, String email, String googleId) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setNome("Ana");
        u.setEmail(email);
        u.setTipo("aluno");
        u.setGoogleId(googleId);
        return u;
    }

    private static OAuth2AuthenticationToken doGoogle(String sub, String email, boolean verificado) {
        Instant agora = Instant.now();
        OidcIdToken token = OidcIdToken.withTokenValue("token")
                .subject(sub)
                .claim("email", email)
                .claim("email_verified", verificado)
                .claim("name", "Ana")
                .issuedAt(agora)
                .expiresAt(agora.plusSeconds(60))
                .build();
        DefaultOidcUser usuario = new DefaultOidcUser(AuthorityUtils.createAuthorityList("OIDC_USER"), token);
        return new OAuth2AuthenticationToken(usuario, usuario.getAuthorities(), "google");
    }
}
