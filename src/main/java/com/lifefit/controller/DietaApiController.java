package com.lifefit.controller;

import com.lifefit.model.Refeicao;
import com.lifefit.model.RefeicaoItem;
import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.RefeicaoItemRepository;
import com.lifefit.repository.RefeicaoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import com.lifefit.service.CatalogoDeAlimentos;
import com.lifefit.service.PlanoAlimentar;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Plano alimentar por refeições, com alimentos da tabela em gramas e uma observação livre.
 * O nutricionista com acompanhamento ATIVO monta o plano do aluno; o aluno só lê o próprio.
 */
@RestController
@RequiredArgsConstructor
public class DietaApiController {

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;
    private final RefeicaoRepository refeicaoRepository;
    private final RefeicaoItemRepository itemRepository;
    private final CatalogoDeAlimentos catalogo;
    private final PlanoAlimentar planoAlimentar;

    public record ItemRequest(Long alimentoId, Double gramas) {}
    public record RefeicaoRequest(String nome, String horario, String observacao, List<ItemRequest> alimentos) {}
    public record DietaRequest(List<RefeicaoRequest> refeicoes) {}

    /** Aluno: as refeições do seu plano, na ordem do dia. */
    @GetMapping("/api/dieta")
    public List<PlanoAlimentar.RefeicaoDto> minhaDieta(@AuthenticationPrincipal UserDetails userDetails) {
        return planoAlimentar.doAluno(logado(userDetails).getId());
    }

    @GetMapping("/api/alunos/{alunoId}/dieta")
    public ResponseEntity<?> dietaDoAluno(@PathVariable Long alunoId, @AuthenticationPrincipal UserDetails userDetails) {
        if (!atendeEste(logado(userDetails), alunoId)) return naoEhSeuAluno();
        return ResponseEntity.ok(planoAlimentar.doAluno(alunoId));
    }

    /** Substitui o plano inteiro do aluno pelas refeições enviadas. */
    @PutMapping("/api/alunos/{alunoId}/dieta")
    @Transactional
    public ResponseEntity<?> salvar(@PathVariable Long alunoId, @RequestBody DietaRequest dados,
                                    @AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = logado(userDetails);
        if (!atendeEste(eu, alunoId)) return naoEhSeuAluno();
        if (dados == null || dados.refeicoes() == null || dados.refeicoes().size() > 12) {
            return erro(HttpStatus.BAD_REQUEST, "Um plano pode ter até 12 refeições.");
        }
        Set<String> nomes = new HashSet<>();
        for (RefeicaoRequest r : dados.refeicoes()) {
            if (r.nome() == null || r.nome().isBlank() || r.nome().trim().length() > 40) {
                return erro(HttpStatus.BAD_REQUEST, "Dê um nome de até 40 caracteres a cada refeição.");
            }
            String nome = r.nome().trim();
            if (!nomes.add(nome.toLowerCase(Locale.ROOT))) {
                return erro(HttpStatus.BAD_REQUEST, "Há duas refeições chamadas \"" + nome + "\". Cada uma precisa de um nome diferente.");
            }
            if (r.horario() != null && !r.horario().isBlank() && !r.horario().matches("([01][0-9]|2[0-3]):[0-5][0-9]")) {
                return erro(HttpStatus.BAD_REQUEST, "Escreva o horário como 07:30.");
            }
            List<ItemRequest> alimentos = r.alimentos() == null ? List.of() : r.alimentos();
            boolean semObservacao = r.observacao() == null || r.observacao().isBlank();
            if (alimentos.isEmpty() && semObservacao) {
                return erro(HttpStatus.BAD_REQUEST, "A refeição \"" + nome + "\" está sem alimentos.");
            }
            if (alimentos.size() > 30) {
                return erro(HttpStatus.BAD_REQUEST, "Cada refeição pode ter até 30 alimentos.");
            }
            for (ItemRequest item : alimentos) {
                if (item == null || catalogo.porId(item.alimentoId()).isEmpty()) {
                    return erro(HttpStatus.BAD_REQUEST, "Um dos alimentos de \"" + nome + "\" não está na tabela.");
                }
                if (item.gramas() == null || item.gramas() < 1 || item.gramas() > 5000) {
                    return erro(HttpStatus.BAD_REQUEST, "A quantidade de cada alimento vai em gramas, de 1 a 5000.");
                }
            }
            if (!semObservacao && r.observacao().length() > 1500) {
                return erro(HttpStatus.BAD_REQUEST, "A observação de cada refeição pode ter até 1500 caracteres.");
            }
        }

        List<Long> antigas = refeicaoRepository.findByAlunoIdOrderByOrdemAsc(alunoId).stream().map(Refeicao::getId).toList();
        if (!antigas.isEmpty()) itemRepository.deleteByRefeicaoIdIn(antigas);
        refeicaoRepository.deleteByAlunoId(alunoId);
        refeicaoRepository.flush();
        int ordem = 0;
        for (RefeicaoRequest r : dados.refeicoes()) {
            Refeicao refeicao = new Refeicao();
            refeicao.setAlunoId(alunoId);
            refeicao.setNutricionistaId(eu.getId());
            refeicao.setNome(r.nome().trim());
            refeicao.setHorario(r.horario() == null || r.horario().isBlank() ? null : r.horario());
            refeicao.setItens(r.observacao() == null || r.observacao().isBlank() ? null : r.observacao().trim());
            refeicao.setOrdem(ordem++);
            refeicaoRepository.save(refeicao);

            int posicao = 0;
            for (ItemRequest pedido : r.alimentos() == null ? List.<ItemRequest>of() : r.alimentos()) {
                RefeicaoItem item = new RefeicaoItem();
                item.setRefeicaoId(refeicao.getId());
                item.setAlimentoId(pedido.alimentoId());
                item.setGramas(Math.round(pedido.gramas() * 10) / 10.0);
                item.setOrdem(posicao++);
                itemRepository.save(item);
            }
        }
        return ResponseEntity.ok(planoAlimentar.doAluno(alunoId));
    }

    private Usuario logado(UserDetails userDetails) {
        return usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
    }

    /** Só o nutricionista APROVADO (recusado depois perde o acesso) com acompanhamento ATIVO mexe na dieta do aluno. */
    private boolean atendeEste(Usuario eu, Long alunoId) {
        return "nutricionista".equals(eu.getTipo()) && eu.ehProfissionalAprovado()
                && vinculoRepository.existsByAlunoIdAndProfissionalIdAndStatus(alunoId, eu.getId(), Vinculo.Status.ATIVO);
    }

    private static ResponseEntity<Map<String, String>> naoEhSeuAluno() {
        return erro(HttpStatus.FORBIDDEN, "Você só mexe na dieta de alunos com acompanhamento ativo com você.");
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }
}
