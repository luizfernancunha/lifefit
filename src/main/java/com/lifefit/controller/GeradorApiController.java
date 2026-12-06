package com.lifefit.controller;

import com.lifefit.model.Ficha;
import com.lifefit.model.Usuario;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.FichasDeTreino;
import com.lifefit.service.FichasDeTreino.FichaDto;
import com.lifefit.service.FichasDeTreino.FichaRequest;
import com.lifefit.service.GeradorDeTreino;
import com.lifefit.service.GeradorDeTreino.Respostas;
import com.lifefit.service.GeradorDeTreino.Sugestao;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * O gerador de treino do app, para o aluno (com ou sem treinador): ele responde algumas perguntas, vê a sugestão
 * e, se quiser, salva as fichas, que passam a ser dele (origem APP) e que ele pode mudar. As fichas do treinador
 * nunca são tocadas. As regras estão em service/GeradorDeTreino.
 */
@RestController
@RequiredArgsConstructor
public class GeradorApiController {

    private final UsuarioRepository usuarioRepository;
    private final GeradorDeTreino gerador;
    private final FichasDeTreino fichas;

    /** As respostas salvas da última vez (nulas se nunca salvou) e o que falta em "Meus dados" para gerar. */
    public record EstadoDto(Respostas respostas, List<String> faltam) {}

    public record PreviaDto(List<FichaDto> fichas, List<String> motivos) {}

    /** `substituir`: tira antes as fichas do próprio aluno (as dele e as do app). */
    public record SalvarRequest(Integer dias, String experiencia, String local, Integer minutos, Boolean substituir) {}

    @GetMapping("/api/treino/gerador")
    public ResponseEntity<?> estado(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!"aluno".equals(eu.getTipo())) return soAluno();
        Respostas respostas = new Respostas(eu.getTreinoDias(), eu.getTreinoExperiencia(), eu.getTreinoLocal(), eu.getTreinoMinutos());
        return ResponseEntity.ok(new EstadoDto(respostas, GeradorDeTreino.faltaEmMeusDados(eu)));
    }

    /** A prévia: as fichas que seriam salvas e as regras que pesaram. Não grava nada. */
    @PostMapping("/api/treino/gerador")
    public ResponseEntity<?> previa(@RequestBody(required = false) Respostas respostas,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        ResponseEntity<?> recusa = recusa(eu, respostas);
        if (recusa != null) return recusa;
        Sugestao sugestao = gerador.gerar(respostas, eu);
        return ResponseEntity.ok(new PreviaDto(
                sugestao.fichas().stream().map(f -> fichas.previa(f, Ficha.DO_APP)).toList(), sugestao.motivos()));
    }

    /** Gera de novo (as mesmas respostas dão o mesmo treino), salva as fichas e guarda as respostas para a próxima vez. */
    @PostMapping("/api/treino/gerador/salvar")
    @Transactional
    public ResponseEntity<?> salvar(@RequestBody(required = false) SalvarRequest dados,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        Respostas respostas = dados == null ? null : new Respostas(dados.dias(), dados.experiencia(), dados.local(), dados.minutos());
        ResponseEntity<?> recusa = recusa(eu, respostas);
        if (recusa != null) return recusa;
        Sugestao sugestao = gerador.gerar(respostas, eu);
        for (FichaRequest ficha : sugestao.fichas()) {
            String problema = fichas.validar(ficha);
            if (problema != null) throw new IllegalStateException("O gerador montou uma ficha inválida: " + problema);
        }

        boolean substituir = Boolean.TRUE.equals(dados.substituir());
        List<Ficha> minhas = fichas.doGrupo(eu.getId(), Ficha.DO_ALUNO);
        int ficariam = (substituir ? 0 : minhas.size()) + sugestao.fichas().size();
        if (ficariam > FichasDeTreino.MAX_FICHAS) {
            return erro(HttpStatus.CONFLICT, "Você ficaria com mais de " + FichasDeTreino.MAX_FICHAS
                    + " fichas suas. Troque as suas pelas sugeridas, ou apague algumas antes.");
        }
        if (substituir) minhas.forEach(fichas::apagar);

        List<Ficha> criadas = new ArrayList<>();
        for (FichaRequest ficha : sugestao.fichas()) criadas.add(fichas.criar(eu.getId(), null, Ficha.DO_APP, ficha));

        eu.setTreinoDias(respostas.dias());
        eu.setTreinoExperiencia(respostas.experiencia());
        eu.setTreinoLocal(respostas.local());
        eu.setTreinoMinutos(respostas.minutos());
        usuarioRepository.save(eu);
        return ResponseEntity.status(HttpStatus.CREATED).body(fichas.montar(criadas, eu.getId()));
    }

    private ResponseEntity<?> recusa(Usuario eu, Respostas respostas) {
        if (!"aluno".equals(eu.getTipo())) return soAluno();
        String problema = GeradorDeTreino.validar(respostas);
        if (problema != null) return erro(HttpStatus.BAD_REQUEST, problema);
        List<String> faltam = GeradorDeTreino.faltaEmMeusDados(eu);
        if (!faltam.isEmpty()) {
            String quais = faltam.size() == 1 ? faltam.get(0)
                    : String.join(", ", faltam.subList(0, faltam.size() - 1)) + " e " + faltam.get(faltam.size() - 1);
            return erro(HttpStatus.CONFLICT, "Preencha seus dados antes: " + (faltam.size() == 1 ? "falta " : "faltam ") + quais + ".");
        }
        return null;
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    private static ResponseEntity<Map<String, String>> soAluno() {
        return erro(HttpStatus.FORBIDDEN, "O gerador de treino é só para o aluno.");
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
