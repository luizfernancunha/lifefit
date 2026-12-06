package com.lifefit.controller;

import com.lifefit.config.ConfiguracaoDoGoogle;
import com.lifefit.dto.UsuarioDto;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.EntrarComGoogle;
import com.lifefit.service.EntrarComGoogle.Pendente;
import com.lifefit.service.LimiteDeTentativas;
import com.lifefit.service.RegistroDeAcessos;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

/**
 * O fim do "Entrar com o Google", depois que o Google devolveu a pessoa (service/EntrarComGoogle): a conta nova
 * escolhe o tipo e aceita os termos; a conta que já existia com o mesmo email confirma a senha uma vez para ligar.
 * Fica em /api/auth, aberta sem login; o que vale é a identidade do Google guardada nesta sessão por até 15 minutos.
 */
@RestController
@RequestMapping("/api/auth/google")
@RequiredArgsConstructor
public class GoogleApiController {

    private static final String SEM_PENDENTE = "O tempo para terminar passou. Entre com o Google de novo.";

    private final ConfiguracaoDoGoogle google;
    private final EntrarComGoogle entrarComGoogle;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final LimiteDeTentativas limite;
    private final RegistroDeAcessos registros;

    private final SecureRandom aleatorio = new SecureRandom();

    public record CadastroRequest(String nome, String tipo, String registroProfissional,
                                  Boolean aceitaTermos, Boolean aceitaDadosDeSaude) {}

    public record LigarRequest(String senha) {}

    /** Se o botão do Google aparece (as credenciais estão configuradas). */
    @GetMapping
    public Map<String, Boolean> situacao() {
        return Map.of("ativo", google.ativo());
    }

    /**
     * A identidade do Google que espera nesta sessão: {email, nome, ligar} (ligar = já existe conta com esse email
     * e falta a senha), ou 204 se não há nenhuma.
     */
    @GetMapping("/pendente")
    public ResponseEntity<?> pendente(HttpServletRequest request) {
        return entrarComGoogle.pendente(request)
                .<ResponseEntity<?>>map(p -> ResponseEntity.ok(Map.of(
                        "email", p.email(),
                        "nome", p.nome() == null ? "" : p.nome(),
                        "ligar", p.ligar())))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /** Conta nova pelo Google: as mesmas regras do cadastro com senha, sem a senha. Entra na hora. */
    @PostMapping("/cadastro")
    public ResponseEntity<?> cadastro(@RequestBody CadastroRequest dados, HttpServletRequest request,
                                      HttpServletResponse response) {
        Optional<Pendente> guardado = entrarComGoogle.pendente(request);
        if (guardado.isEmpty() || guardado.get().ligar()) return erro(HttpStatus.CONFLICT, SEM_PENDENTE);
        Pendente p = guardado.get();

        String nome = dados.nome() == null ? "" : dados.nome().trim();
        if (nome.isEmpty() || nome.length() > 80) return erro(HttpStatus.BAD_REQUEST, "Escreva um nome de até 80 caracteres.");
        String tipo = AuthApiController.tipoDe(dados.tipo());
        if (!AuthApiController.tipoValido(tipo)) return erro(HttpStatus.BAD_REQUEST, "Tipo de conta inválido.");
        String problema = AuthApiController.problemaDoCadastro(tipo, dados.registroProfissional(),
                dados.aceitaTermos(), dados.aceitaDadosDeSaude());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        long espera = limite.tentar("cadastro-ip:" + RegistroDeAcessos.ip(request), AuthApiController.CADASTROS_POR_IP,
                Duration.ofHours(1));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        if (usuarioRepository.findByEmail(p.email()).isPresent() || usuarioRepository.findByGoogleId(p.googleId()).isPresent()) {
            // Alguém criou a conta enquanto esta tela estava aberta (outra aba, por exemplo).
            entrarComGoogle.esquecerPendente(request);
            return erro(HttpStatus.CONFLICT, AuthApiController.EMAIL_JA_CADASTRADO);
        }

        Usuario usuario = AuthApiController.novaConta(nome, p.email(), tipo, dados.registroProfissional());
        usuario.setGoogleId(p.googleId());
        usuario.setSemSenha(true);
        // O Google só devolve email confirmado (EntrarComGoogle confere): a conta já nasce com ele confirmado.
        usuario.setEmailConfirmadoEm(LocalDateTime.now());
        // A coluna senha não pode ficar vazia: um valor aleatório que ninguém conhece, então o login com senha
        // não funciona até a pessoa criar uma em Conta.
        usuario.setSenha(passwordEncoder.encode(senhaAleatoria()));
        try {
            usuarioRepository.save(usuario);
        } catch (DataIntegrityViolationException e) {
            // Os índices únicos de email e google_id (V4, V13) barram dois cadastros ao mesmo tempo.
            entrarComGoogle.esquecerPendente(request);
            return erro(HttpStatus.CONFLICT, AuthApiController.EMAIL_JA_CADASTRADO);
        }

        entrarComGoogle.esquecerPendente(request);
        registros.registrar(usuario.getId(), RegistroDeAcessos.CADASTRO, request, "Google");
        entrarComGoogle.iniciarSessao(usuario, request, response);
        return ResponseEntity.status(HttpStatus.CREATED).body(UsuarioDto.de(usuario));
    }

    /**
     * Liga o Google à conta que já existia com o mesmo email, depois de conferir a senha dela (com o mesmo limite de
     * erros do login). Daí em diante a pessoa entra pelo Google sem senha.
     */
    @PostMapping("/ligar")
    public ResponseEntity<?> ligar(@RequestBody LigarRequest dados, HttpServletRequest request,
                                   HttpServletResponse response) {
        Optional<Pendente> guardado = entrarComGoogle.pendente(request);
        if (guardado.isEmpty() || !guardado.get().ligar()) return erro(HttpStatus.CONFLICT, SEM_PENDENTE);
        Pendente p = guardado.get();
        Optional<Usuario> conta = usuarioRepository.findById(p.usuarioId());
        if (conta.isEmpty() || conta.get().getGoogleId() != null) {
            entrarComGoogle.esquecerPendente(request);
            return erro(HttpStatus.CONFLICT, SEM_PENDENTE);
        }
        Usuario usuario = conta.get();

        String chaveDoEmail = "login-email:" + usuario.getEmail().toLowerCase();
        // Conta antes de conferir (como no login), para pedidos ao mesmo tempo não passarem do limite.
        long espera = limite.tentar(chaveDoEmail, AuthApiController.ERROS_POR_EMAIL, AuthApiController.JANELA_DO_LOGIN);
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        if (dados.senha() == null || !passwordEncoder.matches(dados.senha(), usuario.getSenha())) {
            registros.registrar(usuario.getId(), RegistroDeAcessos.LOGIN_RECUSADO, request, "ligar ao Google");
            return erro(HttpStatus.UNAUTHORIZED, "A senha não confere.");
        }
        limite.zerar(chaveDoEmail);

        usuario.setGoogleId(p.googleId());
        // O Google confirmou que o email é desta pessoa.
        if (!usuario.emailConfirmado()) usuario.setEmailConfirmadoEm(LocalDateTime.now());
        try {
            usuarioRepository.save(usuario);
        } catch (DataIntegrityViolationException e) {
            // Este Google acabou de ser ligado a outra conta (índice único de google_id).
            entrarComGoogle.esquecerPendente(request);
            return erro(HttpStatus.CONFLICT, "Esta conta Google já está ligada a outra conta do Life Fit.");
        }
        entrarComGoogle.esquecerPendente(request);
        registros.registrar(usuario.getId(), RegistroDeAcessos.LOGIN, request, "Google, conta ligada");
        entrarComGoogle.iniciarSessao(usuario, request, response);
        return ResponseEntity.ok(UsuarioDto.de(usuario));
    }

    /** A pessoa desistiu na tela "Falta pouco" ou na de ligar: esquece a identidade do Google. */
    @PostMapping("/cancelar")
    public ResponseEntity<Void> cancelar(HttpServletRequest request) {
        entrarComGoogle.esquecerPendente(request);
        return ResponseEntity.noContent().build();
    }

    private String senhaAleatoria() {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        return Base64.getEncoder().encodeToString(bytes);
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
