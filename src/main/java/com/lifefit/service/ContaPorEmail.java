package com.lifefit.service;

import com.lifefit.model.CodigoPorEmail;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * O que a conta faz pelo email: "Esqueci minha senha" e a confirmação do email. Os links levam um código de uso único
 * (CodigosPorEmail) e apontam para lifefit.site-url (Emails), nunca para o endereço que veio no pedido.
 */
@Service
@RequiredArgsConstructor
public class ContaPorEmail {

    private static final Logger log = LoggerFactory.getLogger(ContaPorEmail.class);

    private final Emails emails;
    private final CodigosPorEmail codigos;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final CustomUserDetailsService detalhes;
    private final SessionRegistry sessoes;
    private final LimiteDeTentativas limite;
    private final RegistroDeAcessos registros;

    /**
     * "Esqueci minha senha". Tudo acontece na fila dos emails, depois da resposta: quem pede recebe a mesma resposta,
     * no mesmo tempo, exista a conta ou não. Se existe, o email da conta recebe um link que vale 1 hora.
     */
    public void pedirSenhaNova(String email, String ip) {
        if (!emails.ligado()) return;
        emails.naFila(() -> usuarioRepository.findByEmail(email).ifPresent(conta -> {
            String codigo = codigos.criar(conta, CodigosPorEmail.Tipo.SENHA);
            registros.registrarPorIp(conta.getId(), RegistroDeAcessos.SENHA_PEDIDA, ip, null);
            Emails.Resultado r = emails.enviar(Emails.Tipo.SENHA,
                    ModelosDeEmail.senhaNova(conta.getEmail(), emails.link("/redefinir-senha", codigo)), null);
            if (r != Emails.Resultado.ENVIADO) log.warn("O email de senha nova da conta {} não foi enviado: {}.", conta.getId(), r);
        }));
    }

    /**
     * Cria a senha nova com o código do link. Vazio se o link não vale (vencido, já usado, ou a conta mudou de email).
     * Daí em diante a senha antiga não serve, todas as sessões da conta terminam (quem tinha pegado uma perde o
     * acesso), os outros links de senha deixam de valer e o limite de erros do login zera. Como o link provou que o
     * email é da pessoa, ele fica confirmado.
     */
    @Transactional
    public Optional<Usuario> criarSenha(String codigo, String senha, HttpServletRequest request) {
        LocalDateTime agora = LocalDateTime.now();
        CodigoPorEmail c = codigos.achar(codigo, CodigosPorEmail.Tipo.SENHA)
                .filter(achado -> CodigosPorEmail.vale(achado, agora))
                .orElse(null);
        if (c == null) return Optional.empty();
        Usuario conta = usuarioRepository.findById(c.getUsuarioId())
                .filter(dono -> CodigosPorEmail.ehDaConta(c, dono))
                .orElse(null);
        if (conta == null || !codigos.usar(c)) return Optional.empty();

        conta.setSenha(passwordEncoder.encode(senha));
        conta.setSemSenha(null);
        if (conta.getEmailConfirmadoEm() == null) conta.setEmailConfirmadoEm(agora);
        usuarioRepository.save(conta);
        codigos.invalidar(conta.getId(), CodigosPorEmail.Tipo.SENHA);
        limite.zerar("login-email:" + conta.getEmail().toLowerCase());
        sairDeTodosOsAparelhos(conta);
        registros.registrar(conta.getId(), RegistroDeAcessos.SENHA_REDEFINIDA, request);
        return Optional.of(conta);
    }

    /** Manda, na fila, o link que confirma o email (vale 48 horas): no cadastro com senha e no "Reenviar o link". */
    public void enviarConfirmacao(Long usuarioId) {
        if (!emails.ligado()) return;
        emails.naFila(() -> usuarioRepository.findById(usuarioId).filter(u -> !u.emailConfirmado()).ifPresent(conta -> {
            String codigo = codigos.criar(conta, CodigosPorEmail.Tipo.EMAIL);
            Emails.Resultado r = emails.enviar(Emails.Tipo.EMAIL,
                    ModelosDeEmail.confirmarEmail(conta.getEmail(), emails.link("/confirmar-email", codigo)), null);
            if (r != Emails.Resultado.ENVIADO) log.warn("O email de confirmação da conta {} não foi enviado: {}.", conta.getId(), r);
        }));
    }

    /**
     * Confirma o email com o código do link. Vazio se o link não vale. Abrir de novo o link de um email que já está
     * confirmado também dá certo: ninguém precisa ver erro por tocar duas vezes.
     */
    @Transactional
    public Optional<Usuario> confirmarEmail(String codigo, HttpServletRequest request) {
        LocalDateTime agora = LocalDateTime.now();
        CodigoPorEmail c = codigos.achar(codigo, CodigosPorEmail.Tipo.EMAIL).orElse(null);
        if (c == null) return Optional.empty();
        Usuario conta = usuarioRepository.findById(c.getUsuarioId())
                .filter(dono -> CodigosPorEmail.ehDaConta(c, dono))
                .orElse(null);
        if (conta == null) return Optional.empty();
        if (conta.emailConfirmado()) return Optional.of(conta);
        if (!CodigosPorEmail.vale(c, agora) || !codigos.usar(c)) return Optional.empty();

        conta.setEmailConfirmadoEm(agora);
        usuarioRepository.save(conta);
        registros.registrar(conta.getId(), RegistroDeAcessos.EMAIL_CONFIRMADO, request);
        return Optional.of(conta);
    }

    /** Encerra todas as sessões da conta; cada uma termina no próximo pedido dela (SecurityConfig). */
    private void sairDeTodosOsAparelhos(Usuario conta) {
        try {
            UserDetails principal = detalhes.loadUserByUsername(conta.getEmail());
            sessoes.getAllSessions(principal, false).forEach(SessionInformation::expireNow);
        } catch (UsernameNotFoundException e) {
            // A conta foi apagada no meio do caminho: não há sessão para encerrar.
        }
    }
}
