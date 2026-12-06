package com.lifefit.controller;

import com.lifefit.service.ContaPorEmail;
import com.lifefit.service.LimiteDeTentativas;
import com.lifefit.service.RegistroDeAcessos;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.regex.Pattern;
import com.lifefit.dto.UsuarioDto;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;

/**
 * Autenticação para o front em React (pasta frontend/).
 * Usa a mesma sessão por cookie do login antigo; erros saem com o status HTTP certo
 * e o corpo {"mensagem": "..."}.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthApiController {

    private static final Set<String> TIPOS = Set.of("aluno", "treinador", "nutricionista");
    static final String EMAIL_JA_CADASTRADO = "Este email já está cadastrado.";
    /**
     * Um formato simples de email: algo@algo.algo, sem espaço. A confirmação de verdade é o link que vai para ele
     * (service/ContaPorEmail), quando o serviço de email está ligado.
     */
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    /** Erros de senha seguidos para um email e para um IP antes de esperar (contra adivinhar senha). */
    static final int ERROS_POR_EMAIL = 5;
    private static final int ERROS_POR_IP = 20;
    static final Duration JANELA_DO_LOGIN = Duration.ofMinutes(15);
    /** Contas novas por IP numa hora (contra cadastro em massa por robô). */
    static final int CADASTROS_POR_IP = 10;

    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionRegistry sessoes;
    private final LimiteDeTentativas limite;
    private final RegistroDeAcessos registros;
    private final ContaPorEmail contaPorEmail;

    private final SecurityContextRepository contextoDaSessao = new HttpSessionSecurityContextRepository();
    private final SecurityContextLogoutHandler encerrarSessao = new SecurityContextLogoutHandler();

    public record LoginRequest(String email, String senha) {}

    /**
     * aceitaTermos: marcou "aceito os Termos de uso e a Política de privacidade" (obrigatório para todos).
     * aceitaDadosDeSaude: autorizou o uso dos dados de saúde (obrigatório para aluno; LGPD, art. 11).
     */
    public record RegistroRequest(String nome, String email, String senha, String tipo, String registroProfissional,
                                  Boolean aceitaTermos, Boolean aceitaDadosDeSaude) {}

    /** O front busca o token aqui e o devolve no header em todo POST. */
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    /** Quem está logado. Sem sessão responde 204 (e não 401), para o front perguntar sem gerar erro. */
    @GetMapping("/me")
    public ResponseEntity<UsuarioDto> me(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.noContent().build();
        }
        return usuarioRepository.findByEmail(userDetails.getUsername())
                .map(u -> ResponseEntity.ok(UsuarioDto.de(u)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest dados,
                                   HttpServletRequest request,
                                   HttpServletResponse response) {
        if (vazio(dados.email()) || vazio(dados.senha())) {
            return erro(HttpStatus.BAD_REQUEST, "Informe email e senha.");
        }

        String email = dados.email().trim();
        String chaveDoEmail = "login-email:" + email.toLowerCase();
        String chaveDoIp = "login-ip:" + RegistroDeAcessos.ip(request);
        // A tentativa conta ANTES de conferir a senha, numa operação só (tentar): assim muitos pedidos ao mesmo tempo
        // não passam todos pela conferência antes de o primeiro erro ser contado. Senha certa devolve a vaga.
        long espera = limite.tentar(chaveDoEmail, ERROS_POR_EMAIL, JANELA_DO_LOGIN);
        if (espera > 0) return muitasTentativas(espera);
        espera = limite.tentar(chaveDoIp, ERROS_POR_IP, JANELA_DO_LOGIN);
        if (espera > 0) {
            limite.devolver(chaveDoEmail);
            return muitasTentativas(espera);
        }

        Authentication autenticacao;
        try {
            autenticacao = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, dados.senha()));
        } catch (AuthenticationException e) {
            // Só registra quando a conta existe: o email digitado errado de quem não tem conta não é guardado.
            usuarioRepository.findByEmail(email)
                    .ifPresent(u -> registros.registrar(u.getId(), RegistroDeAcessos.LOGIN_RECUSADO, request));
            return erro(HttpStatus.UNAUTHORIZED, "Email ou senha incorretos.");
        }
        limite.zerar(chaveDoEmail);
        limite.devolver(chaveDoIp);

        // Troca o id da sessão ao entrar, como o login por formulário faz.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext contexto = SecurityContextHolder.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        SecurityContextHolder.setContext(contexto);
        contextoDaSessao.saveContext(contexto, request, response);
        // Para encerrar esta sessão se a conta for apagada em outro aparelho (SecurityConfig).
        sessoes.registerNewSession(request.getSession().getId(), autenticacao.getPrincipal());

        Usuario usuario = usuarioRepository.findByEmail(autenticacao.getName()).orElseThrow();
        registros.registrar(usuario.getId(), RegistroDeAcessos.LOGIN, request);
        return ResponseEntity.ok(UsuarioDto.de(usuario));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(Authentication autenticacao,
                                       HttpServletRequest request,
                                       HttpServletResponse response) {
        if (autenticacao != null) {
            usuarioRepository.findByEmail(autenticacao.getName())
                    .ifPresent(u -> registros.registrar(u.getId(), RegistroDeAcessos.LOGOUT, request));
        }
        encerrarSessao.logout(request, response, autenticacao);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/registrar")
    public ResponseEntity<?> registrar(@RequestBody RegistroRequest dados, HttpServletRequest request) {
        if (vazio(dados.nome()) || vazio(dados.email()) || vazio(dados.senha())) {
            return erro(HttpStatus.BAD_REQUEST, "Preencha nome, email e senha.");
        }
        if (dados.nome().trim().length() > 80) {
            return erro(HttpStatus.BAD_REQUEST, "Escreva um nome de até 80 caracteres.");
        }
        if (dados.email().trim().length() > 120 || !emailValido(dados.email().trim())) {
            return erro(HttpStatus.BAD_REQUEST, "Escreva um email válido.");
        }
        String problemaDaSenha = problemaDaSenha(dados.senha());
        if (problemaDaSenha != null) return erro(HttpStatus.BAD_REQUEST, problemaDaSenha);
        long espera = limite.tentar("cadastro-ip:" + RegistroDeAcessos.ip(request), CADASTROS_POR_IP, Duration.ofHours(1));
        if (espera > 0) return muitasTentativas(espera);
        String tipo = tipoDe(dados.tipo());
        if (!TIPOS.contains(tipo)) {
            return erro(HttpStatus.BAD_REQUEST, "Tipo de conta inválido.");
        }
        String email = dados.email().trim();
        if (usuarioRepository.findByEmail(email).isPresent()) {
            return erro(HttpStatus.CONFLICT, EMAIL_JA_CADASTRADO);
        }
        String problema = problemaDoCadastro(tipo, dados.registroProfissional(), dados.aceitaTermos(), dados.aceitaDadosDeSaude());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);

        Usuario usuario = novaConta(dados.nome(), email, tipo, dados.registroProfissional());
        usuario.setSenha(passwordEncoder.encode(dados.senha()));
        try {
            usuarioRepository.save(usuario);
        } catch (DataIntegrityViolationException e) {
            // Dois cadastros com o mesmo email ao mesmo tempo passam juntos pela conferência acima,
            // e o índice único do banco (migração V4) barra o segundo. Outra falha segue como erro.
            if (usuarioRepository.findByEmail(email).isPresent()) {
                return erro(HttpStatus.CONFLICT, EMAIL_JA_CADASTRADO);
            }
            throw e;
        }

        registros.registrar(usuario.getId(), RegistroDeAcessos.CADASTRO, request);
        // O link que confirma o email sai depois, na fila (só com o serviço de email ligado). Não bloqueia nada.
        contaPorEmail.enviarConfirmacao(usuario.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(UsuarioDto.de(usuario));
    }

    /** Formato simples de email (algo@algo.algo, sem espaço), igual no cadastro e no "Esqueci minha senha". */
    static boolean emailValido(String email) {
        return email != null && EMAIL.matcher(email).matches();
    }

    /** O tipo de conta escrito pelo front, em minúsculas; vazio é aluno. Confira com TIPOS depois. */
    static String tipoDe(String tipo) {
        return vazio(tipo) ? "aluno" : tipo.trim().toLowerCase();
    }

    static boolean tipoValido(String tipo) {
        return TIPOS.contains(tipo);
    }

    /**
     * O que o cadastro exige além de nome, email e senha, igual no cadastro com senha e no do Google: CREF ou CRN do
     * profissional e os aceites (termos para todos; dados de saúde para aluno, LGPD art. 11). null se está tudo certo.
     */
    static String problemaDoCadastro(String tipo, String registroProfissional, Boolean aceitaTermos, Boolean aceitaDadosDeSaude) {
        String registro = vazio(registroProfissional) ? null : registroProfissional.trim();
        if (!"aluno".equals(tipo) && (registro == null || registro.length() < 3 || registro.length() > 30)) {
            return "treinador".equals(tipo)
                    ? "Informe seu CREF para criar a conta de treinador."
                    : "Informe seu CRN para criar a conta de nutricionista.";
        }
        if (!Boolean.TRUE.equals(aceitaTermos)) {
            return "Para criar a conta, aceite os Termos de uso e a Política de privacidade.";
        }
        if ("aluno".equals(tipo) && !Boolean.TRUE.equals(aceitaDadosDeSaude)) {
            return "Para criar a conta de aluno, autorize o uso dos seus dados de saúde.";
        }
        return null;
    }

    /** Conta nova já conferida por problemaDoCadastro, ainda sem senha e sem gravar. */
    static Usuario novaConta(String nome, String email, String tipo, String registroProfissional) {
        Usuario usuario = new Usuario();
        usuario.setNome(nome.trim());
        usuario.setEmail(email);
        usuario.setTipo(tipo);
        // Guarda a versão aceita e o momento (a LGPD pede que se possa provar o consentimento).
        usuario.aceitarTermos(LocalDateTime.now());
        if (!"aluno".equals(tipo)) {
            // Profissional só aparece na lista pública e recebe pedidos depois que um admin aprova.
            usuario.setRegistroProfissional(registroProfissional.trim());
            usuario.setAprovacao("PENDENTE");
        }
        return usuario;
    }

    /**
     * Regras da senha nova, usadas no cadastro e na troca de senha: de 8 caracteres até 72 bytes (o BCrypt ignora o
     * que passa de 72 bytes, então uma senha maior teria uma parte que não conta). null se está boa.
     */
    public static String problemaDaSenha(String senha) {
        if (senha == null || senha.length() < 8) return "A senha precisa ter pelo menos 8 caracteres.";
        if (senha.getBytes(StandardCharsets.UTF_8).length > 72) return "A senha pode ter no máximo 72 caracteres.";
        return null;
    }

    static ResponseEntity<Map<String, String>> muitasTentativas(long segundos) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(segundos))
                .body(Map.of("mensagem", LimiteDeTentativas.tenteDeNovo(segundos)));
    }

    private static boolean vazio(String texto) {
        return texto == null || texto.isBlank();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
