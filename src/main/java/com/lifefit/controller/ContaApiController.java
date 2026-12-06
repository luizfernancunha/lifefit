package com.lifefit.controller;

import com.lifefit.dto.UsuarioDto;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.ApagarConta;
import com.lifefit.service.CodigosPorEmail;
import com.lifefit.service.ExportarDados;
import com.lifefit.service.FotoSemMetadados;
import com.lifefit.service.LimiteDeTentativas;
import com.lifefit.service.RegistroDeAcessos;
import java.time.Duration;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

/** A própria conta: nome, senha (pedindo a atual), foto de perfil, aceite dos termos, cópia dos dados e apagar a conta. */
@RestController
@RequestMapping("/api/conta")
@RequiredArgsConstructor
public class ContaApiController {

    private static final Logger log = LoggerFactory.getLogger(ContaApiController.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final ApagarConta apagarConta;
    private final ExportarDados exportarDados;
    private final LimiteDeTentativas limite;
    private final RegistroDeAcessos registros;
    private final CodigosPorEmail codigos;

    /** Senhas erradas seguidas (trocar a senha, apagar a conta) antes de esperar: quem pegou a sessão não adivinha a senha. */
    private static final int ERROS_DE_SENHA = 5;
    private static final Duration JANELA_DA_SENHA = Duration.ofMinutes(15);
    private final SessionRegistry sessoes;

    private final SecurityContextLogoutHandler encerrarSessao = new SecurityContextLogoutHandler();

    @Value("${lifefit.uploads-dir:uploads}")
    private String pastaUploads;

    public record NomeRequest(String nome) {}
    public record SenhaRequest(String senhaAtual, String novaSenha) {}
    /** termos: aceita os Termos de uso e a Política de privacidade. dadosDeSaude: só conta para aluno. */
    public record AceiteRequest(Boolean termos, Boolean dadosDeSaude) {}
    /** senha: a da conta. email: no lugar da senha, para a conta criada pelo Google que ainda não tem senha. */
    public record ApagarRequest(String senha, String email) {}

    /** Aceite dos termos em vigor por quem já tem conta. Quem se cadastra aceita no cadastro. */
    @PostMapping("/aceite")
    public ResponseEntity<?> aceitar(@RequestBody AceiteRequest dados, @AuthenticationPrincipal UserDetails userDetails,
                                     HttpServletRequest request) {
        Usuario eu = logado(userDetails);
        if (!Boolean.TRUE.equals(dados.termos())) {
            return erro(HttpStatus.BAD_REQUEST, "Para continuar, aceite os Termos de uso e a Política de privacidade.");
        }
        if ("aluno".equals(eu.getTipo()) && !Boolean.TRUE.equals(dados.dadosDeSaude())) {
            return erro(HttpStatus.BAD_REQUEST, "Para continuar como aluno, autorize o uso dos seus dados de saúde.");
        }
        eu.aceitarTermos(LocalDateTime.now());
        usuarioRepository.save(eu);
        registros.registrar(eu.getId(), RegistroDeAcessos.TERMOS_ACEITOS, request, "versão " + Usuario.VERSAO_DOS_TERMOS);
        return ResponseEntity.ok(UsuarioDto.de(eu));
    }

    /**
     * A cópia de tudo o que o app guarda da pessoa (service/ExportarDados), num arquivo JSON para baixar. Liberada
     * também para quem ainda não aceitou os termos novos (FiltroDeTermos), que pode querer os dados antes de apagar a conta.
     */
    @GetMapping("/exportar")
    public ResponseEntity<?> exportar(@AuthenticationPrincipal UserDetails userDetails, HttpServletRequest request) {
        Usuario eu = logado(userDetails);
        long espera = limite.tentar("exportar:" + eu.getId(), 10, Duration.ofHours(1));
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        registros.registrar(eu.getId(), RegistroDeAcessos.DADOS_BAIXADOS, request);
        Map<String, Object> copia = exportarDados.de(eu);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"lifefit-meus-dados-" + LocalDate.now() + ".json\"")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(copia);
    }

    /**
     * Apaga a conta e tudo o que é dela (service/ApagarConta), pedindo a senha. Depois sai em todos os aparelhos:
     * esta sessão agora; as outras no próximo pedido de cada uma (SecurityConfig).
     */
    @PostMapping("/apagar")
    public ResponseEntity<?> apagar(@RequestBody ApagarRequest dados,
                                    @AuthenticationPrincipal UserDetails userDetails,
                                    Authentication autenticacao,
                                    HttpServletRequest request,
                                    HttpServletResponse response) {
        Usuario eu = logado(userDetails);
        ResponseEntity<?> senhaErrada = eu.temSenha()
                ? conferirSenha(eu, dados.senha(), "A senha não confere.")
                : conferirEmail(eu, dados.email());
        if (senhaErrada != null) return senhaErrada;
        String bloqueio = apagarConta.bloqueio(eu);
        if (bloqueio != null) return erro(HttpStatus.CONFLICT, bloqueio);

        String foto = eu.getFoto();
        // O registro fica depois da conta apagada, até completar os 6 meses (Marco Civil, art. 15).
        registros.registrar(eu.getId(), RegistroDeAcessos.CONTA_APAGADA, request);
        apagarConta.apagar(eu);
        apagarArquivoDaFoto(foto);

        sessoes.getAllSessions(userDetails, false).forEach(SessionInformation::expireNow);
        encerrarSessao.logout(request, response, autenticacao);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/nome")
    public ResponseEntity<?> trocarNome(@RequestBody NomeRequest dados, @AuthenticationPrincipal UserDetails userDetails) {
        String nome = dados.nome() == null ? "" : dados.nome().trim();
        if (nome.isEmpty() || nome.length() > 80) return erro(HttpStatus.BAD_REQUEST, "Escreva um nome de até 80 caracteres.");
        Usuario eu = logado(userDetails);
        eu.setNome(nome);
        usuarioRepository.save(eu);
        return ResponseEntity.ok(UsuarioDto.de(eu));
    }

    /**
     * Troca a senha pedindo a atual. Na conta criada pelo Google que ainda não tem senha, cria a primeira sem pedir
     * nada (senhaAtual é ignorada): quem está logado já provou que é dono da conta Google.
     */
    @PutMapping("/senha")
    public ResponseEntity<?> trocarSenha(@RequestBody SenhaRequest dados, @AuthenticationPrincipal UserDetails userDetails,
                                         HttpServletRequest request) {
        Usuario eu = logado(userDetails);
        boolean criando = !eu.temSenha();
        if (!criando) {
            ResponseEntity<?> senhaErrada = conferirSenha(eu, dados.senhaAtual(), "A senha atual não confere.");
            if (senhaErrada != null) return senhaErrada;
        }
        String problema = AuthApiController.problemaDaSenha(dados.novaSenha());
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema.replace("A senha", "A nova senha"));
        if (!criando && passwordEncoder.matches(dados.novaSenha(), eu.getSenha())) {
            return erro(HttpStatus.BAD_REQUEST, "A nova senha precisa ser diferente da atual.");
        }
        eu.setSenha(passwordEncoder.encode(dados.novaSenha()));
        eu.setSemSenha(null);
        usuarioRepository.save(eu);
        // Um link de "Esqueci minha senha" que ainda valia deixa de valer.
        codigos.invalidar(eu.getId(), CodigosPorEmail.Tipo.SENHA);
        registros.registrar(eu.getId(), RegistroDeAcessos.SENHA_TROCADA, request, criando ? "senha criada" : null);
        sairDosOutrosAparelhos(userDetails, request);
        return ResponseEntity.ok(UsuarioDto.de(eu));
    }

    /**
     * Encerra as outras sessões desta conta (cada uma termina no próximo pedido dela, ver SecurityConfig) e mantém
     * esta. Quem trocou a senha porque alguém pegou a sessão tira essa pessoa da conta.
     */
    private void sairDosOutrosAparelhos(UserDetails userDetails, HttpServletRequest request) {
        jakarta.servlet.http.HttpSession atual = request.getSession(false);
        String idAtual = atual == null ? null : atual.getId();
        sessoes.getAllSessions(userDetails, false).stream()
                .filter(s -> !s.getSessionId().equals(idAtual))
                .forEach(SessionInformation::expireNow);
    }

    /**
     * Desliga o Google da conta: daí em diante só entra com email e senha. Só para quem tem senha, senão ficaria
     * sem jeito de entrar.
     */
    @PostMapping("/google/desligar")
    public ResponseEntity<?> desligarGoogle(@AuthenticationPrincipal UserDetails userDetails, HttpServletRequest request) {
        Usuario eu = logado(userDetails);
        if (!eu.temSenha()) {
            return erro(HttpStatus.CONFLICT, "Crie uma senha antes de desligar o Google, senão você fica sem como entrar.");
        }
        if (eu.getGoogleId() != null) {
            eu.setGoogleId(null);
            usuarioRepository.save(eu);
            registros.registrar(eu.getId(), RegistroDeAcessos.GOOGLE_DESLIGADO, request);
        }
        return ResponseEntity.ok(UsuarioDto.de(eu));
    }

    /**
     * Foto de perfil em JPG ou PNG, até 5 MB (limite do multipart). O tipo é conferido pelo conteúdo do arquivo,
     * não pelo nome. A foto é pública em /uploads, então é gravada sem o EXIF (lugar, aparelho, data), o XMP, os
     * comentários e as miniaturas ({@link FotoSemMetadados}). Cada envio ganha um nome novo, para o navegador não
     * mostrar a foto antiga do cache.
     */
    @PostMapping("/foto")
    public ResponseEntity<?> trocarFoto(@RequestParam("foto") MultipartFile arquivo,
                                        @AuthenticationPrincipal UserDetails userDetails) throws IOException {
        if (arquivo.isEmpty()) return erro(HttpStatus.BAD_REQUEST, "Escolha uma foto.");
        FotoSemMetadados.Foto foto;
        try {
            foto = FotoSemMetadados.limpar(arquivo.getBytes());
        } catch (FotoSemMetadados.FotoInvalida e) {
            return erro(HttpStatus.BAD_REQUEST, e.getMessage());
        }

        Usuario eu = logado(userDetails);
        Path pasta = Path.of(pastaUploads).toAbsolutePath();
        Files.createDirectories(pasta);
        String nome = "perfil_" + eu.getId() + "_" + UUID.randomUUID().toString().substring(0, 8) + "." + foto.extensao();
        Files.write(pasta.resolve(nome), foto.bytes());

        String antiga = eu.getFoto();
        eu.setFoto(nome);
        usuarioRepository.save(eu);
        apagarArquivoDaFoto(antiga);
        return ResponseEntity.ok(UsuarioDto.de(eu));
    }

    /**
     * Apaga o arquivo de uma foto de perfil, se o nome for de foto (nunca sai da pasta de uploads).
     * Uma falha não desfaz o que já foi gravado: fica no log, para alguém apagar o arquivo à mão.
     */
    private void apagarArquivoDaFoto(String nome) {
        if (nome == null || !nome.matches("perfil_[0-9A-Za-z_]+\\.(jpg|jpeg|png)")) return;
        try {
            Files.deleteIfExists(Path.of(pastaUploads).toAbsolutePath().resolve(nome));
        } catch (IOException e) {
            log.warn("Não foi possível apagar a foto {}: {}", nome, e.getMessage());
        }
    }

    /**
     * Confere a senha da própria conta, com limite de erros seguidos. null se confere; senão a resposta de erro
     * (400 com a mensagem, ou 429 depois de muitos erros).
     */
    private ResponseEntity<?> conferirSenha(Usuario eu, String senha, String mensagem) {
        String chave = "senha-usuario:" + eu.getId();
        // Conta antes de conferir (como no login), para pedidos ao mesmo tempo não passarem do limite.
        long espera = limite.tentar(chave, ERROS_DE_SENHA, JANELA_DA_SENHA);
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        if (senha == null || !passwordEncoder.matches(senha, eu.getSenha())) {
            return erro(HttpStatus.BAD_REQUEST, mensagem);
        }
        limite.zerar(chave);
        return null;
    }

    /**
     * Para a conta sem senha (criada pelo Google), apagar pede o email da conta escrito de novo, com o mesmo limite
     * de erros da senha: confirma que não foi um toque por engano.
     */
    private ResponseEntity<?> conferirEmail(Usuario eu, String email) {
        String chave = "senha-usuario:" + eu.getId();
        long espera = limite.tentar(chave, ERROS_DE_SENHA, JANELA_DA_SENHA);
        if (espera > 0) return AuthApiController.muitasTentativas(espera);
        if (email == null || !email.trim().equalsIgnoreCase(eu.getEmail())) {
            return erro(HttpStatus.BAD_REQUEST, "O email não confere com o da sua conta.");
        }
        limite.zerar(chave);
        return null;
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
