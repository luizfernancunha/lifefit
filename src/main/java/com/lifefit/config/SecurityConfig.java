package com.lifefit.config;

import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.CustomUserDetailsService;
import com.lifefit.service.EntrarComGoogle;
import com.lifefit.service.LimiteDeTentativas;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.session.HttpSessionEventPublisher;

import java.io.IOException;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final UsuarioRepository usuarioRepository;
    private final LimiteDeTentativas limite;

    /**
     * O que o navegador pode carregar nas páginas do app (Content-Security-Policy): só arquivos do próprio site,
     * nada de script escrito dentro da página (por isso o tema inicial fica em /tema-inicial.js) e o site não abre
     * dentro de outro (frame-ancestors). Os estilos aceitam 'unsafe-inline' por causa dos style={{...}} do React.
     * Mudou o que o site carrega (fonte, imagem de outro domínio)? Libere aqui, senão o navegador bloqueia.
     */
    static final String POLITICA_DE_CONTEUDO = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; "
            + "form-action 'self'; frame-ancestors 'none'";

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    /** Usado pelo login em JSON do AuthApiController. */
    @Bean
    public AuthenticationManager authenticationManager() {
        return new ProviderManager(authProvider());
    }

    /**
     * Sessões abertas de cada pessoa, para encerrar todas quando a conta é apagada (ContaApiController).
     * O login em JSON registra cada sessão aqui (AuthApiController), porque não passa pelos filtros do Spring.
     */
    @Bean
    public SessionRegistry sessionRegistry() {
        return new SessionRegistryImpl();
    }

    /** Avisa o registro quando uma sessão acaba (sair, expirar) ou troca de id (ao entrar). */
    @Bean
    public HttpSessionEventPublisher httpSessionEventPublisher() {
        return new HttpSessionEventPublisher();
    }

    /**
     * O app é uma página React servida pelo próprio Spring (SpaController): qualquer caminho fora de /api é público
     * e só carrega a página. Os dados ficam em /api, que exige login, menos o que o visitante pode ver.
     * Login e logout são os do AuthApiController (JSON); não há mais formulário do Spring.
     */
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, ConfiguracaoDoGoogle google,
                                           EntrarComGoogle entrarComGoogle) throws Exception {
        http
                .authenticationProvider(authProvider())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**", "/api/profissionais", "/api/profissionais/*", "/api/legal").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll()
                )
                // Sem login, a API responde 401 (o front decide para onde mandar).
                .exceptionHandling(ex -> ex.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                // Sem limite de aparelhos. Uma sessão encerrada de fora (conta apagada em outro aparelho) termina
                // no próximo pedido dela: o Spring a invalida e chama sessaoEncerrada.
                .sessionManagement(sessao -> sessao
                        .maximumSessions(-1)
                        .sessionRegistry(sessionRegistry())
                        .expiredSessionStrategy(evento -> sessaoEncerrada(evento.getRequest(), evento.getResponse())))
                // Depois da autorização: sem login já respondeu 401; com termos pendentes, 403 (FiltroDeTermos).
                .addFilterAfter(new FiltroDeTermos(usuarioRepository), AuthorizationFilter.class)
                // Limite geral de pedidos por IP, antes de qualquer outra coisa (FiltroDeLimite).
                .addFilterBefore(new FiltroDeLimite(limite), SecurityContextHolderFilter.class)
                // Cabeçalhos de segurança. Os padrões do Spring continuam (nosniff, X-Frame-Options, sem cache na
                // API); o HSTS só vai em HTTPS, que em produção o Tomcat reconhece pelo X-Forwarded-Proto do proxy
                // interno (forward-headers-strategy=native).
                .headers(cabecalhos -> cabecalhos
                        .contentSecurityPolicy(csp -> csp.policyDirectives(POLITICA_DE_CONTEUDO))
                        .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31_536_000))
                        .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy",
                                "camera=(), microphone=(), geolocation=(self), payment=(), usb=()")))
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout.disable());

        // Entrar com o Google, só com as credenciais configuradas (ConfiguracaoDoGoogle). /oauth2/authorization/google
        // leva ao Google, que volta em /login/oauth2/code/google; o que acontece depois está em EntrarComGoogle.
        // loginPage("/login") é a tela do React: sem isso o Spring geraria a própria página de login nesse endereço.
        // O 401 da API continua (o authenticationEntryPoint acima vale mais que o do oauth2Login).
        if (google.ativo()) {
            http.oauth2Login(oauth -> oauth
                    .clientRegistrationRepository(google.registros())
                    .loginPage("/login")
                    .successHandler(entrarComGoogle)
                    .failureHandler(entrarComGoogle));
        }

        return http.build();
    }

    /**
     * A sessão foi encerrada de fora e o Spring já a invalidou. Na API, 401 como qualquer pedido sem login;
     * numa página, recarrega o mesmo endereço, agora sem login.
     */
    private static void sessaoEncerrada(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (request.getRequestURI().startsWith("/api/")) {
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"mensagem\":\"Sua sessão terminou. Entre de novo.\"}");
        } else {
            String consulta = request.getQueryString();
            response.sendRedirect(request.getRequestURI() + (consulta == null ? "" : "?" + consulta));
        }
    }
}