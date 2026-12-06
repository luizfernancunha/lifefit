package com.lifefit.controller;

import com.lifefit.dto.LocalDto;
import com.lifefit.dto.ProfissionalDto;
import com.lifefit.model.LocalDeAtendimento;
import com.lifefit.model.Usuario;
import com.lifefit.repository.LocalDeAtendimentoRepository;
import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Profissionais vistos de fora (lista e perfil, sem login) e o próprio perfil público (só o dono edita).
 * As rotas públicas estão liberadas no SecurityConfig e só devolvem o que está no ProfissionalDto.
 */
@RestController
@RequiredArgsConstructor
public class ProfissionaisApiController {

    private static final List<String> TIPOS = List.of("treinador", "nutricionista");
    private static final BigDecimal PRECO_MINIMO = new BigDecimal("10");
    private static final BigDecimal PRECO_MAXIMO = new BigDecimal("10000");

    private final UsuarioRepository usuarioRepository;
    private final LocalDeAtendimentoRepository localRepository;

    public record PerfilRequest(String especialidade, String bio, BigDecimal precoMensal) {}

    /**
     * Só quem aparece para os alunos (aprovado e com mensalidade), com os lugares onde cada um atende
     * presencialmente, para a lista poder filtrar "Presencial".
     */
    @GetMapping("/api/profissionais")
    public List<ProfissionalDto> listar() {
        List<Usuario> aprovados = usuarioRepository.findByTipoInOrderByNomeAsc(TIPOS).stream()
                .filter(Usuario::apareceParaAlunos)
                .toList();
        Map<Long, List<LocalDto>> locais = aprovados.isEmpty() ? Map.of() : localRepository
                .findByProfissionalIdInOrderByOrdemAsc(aprovados.stream().map(Usuario::getId).toList()).stream()
                .collect(Collectors.groupingBy(LocalDeAtendimento::getProfissionalId,
                        Collectors.mapping(LocalDto::de, Collectors.toList())));
        return aprovados.stream()
                .map(u -> ProfissionalDto.de(u, locais.getOrDefault(u.getId(), List.of())))
                .toList();
    }

    @GetMapping("/api/profissionais/{id}")
    public ResponseEntity<?> ver(@PathVariable Long id) {
        return usuarioRepository.findById(id)
                .filter(Usuario::ehProfissionalAprovado)
                .<ResponseEntity<?>>map(u -> ResponseEntity.ok(ProfissionalDto.de(u, localRepository
                        .findByProfissionalIdOrderByOrdemAsc(u.getId()).stream().map(LocalDto::de).toList())))
                .orElseGet(() -> erro(HttpStatus.NOT_FOUND, "Profissional não encontrado."));
    }

    /**
     * O perfil público do próprio profissional logado, aprovado ou não: quem está em análise ainda não
     * aparece na rota pública acima, mas já preenche a apresentação e a mensalidade em "Sua conta".
     */
    @GetMapping("/api/perfil-profissional")
    public ResponseEntity<?> meuPerfil(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        if (!TIPOS.contains(eu.getTipo())) {
            return erro(HttpStatus.FORBIDDEN, "Só treinadores e nutricionistas têm perfil público.");
        }
        return ResponseEntity.ok(ProfissionalDto.de(eu));
    }

    /** O profissional logado define o que aparece no seu perfil público e quanto cobra por mês. */
    @PutMapping("/api/perfil-profissional")
    public ResponseEntity<?> salvarPerfil(@RequestBody PerfilRequest dados,
                                          @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        if (!TIPOS.contains(eu.getTipo())) {
            return erro(HttpStatus.FORBIDDEN, "Só treinadores e nutricionistas têm perfil público.");
        }

        String especialidade = limpar(dados.especialidade());
        String bio = limpar(dados.bio());
        if (especialidade != null && especialidade.length() > 80) {
            return erro(HttpStatus.BAD_REQUEST, "A especialidade pode ter até 80 caracteres.");
        }
        if (bio != null && bio.length() > 600) {
            return erro(HttpStatus.BAD_REQUEST, "A apresentação pode ter até 600 caracteres.");
        }

        BigDecimal preco = dados.precoMensal();
        if (preco != null) {
            preco = preco.setScale(2, RoundingMode.HALF_UP);
            if (preco.compareTo(PRECO_MINIMO) < 0 || preco.compareTo(PRECO_MAXIMO) > 0) {
                return erro(HttpStatus.BAD_REQUEST, "A mensalidade precisa ficar entre R$ 10 e R$ 10.000.");
            }
        }

        eu.setEspecialidade(especialidade);
        eu.setBio(bio);
        eu.setPrecoMensal(preco);
        usuarioRepository.save(eu);
        return ResponseEntity.ok(ProfissionalDto.de(eu));
    }

    private static String limpar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
