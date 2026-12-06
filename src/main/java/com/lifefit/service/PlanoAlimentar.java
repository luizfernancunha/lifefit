package com.lifefit.service;

import com.lifefit.model.Alimento;
import com.lifefit.model.Refeicao;
import com.lifefit.model.RefeicaoItem;
import com.lifefit.repository.RefeicaoItemRepository;
import com.lifefit.repository.RefeicaoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Lê o plano alimentar de um aluno: refeições com alimentos em gramas e os valores de cada um. */
@Component
@RequiredArgsConstructor
public class PlanoAlimentar {

    private final RefeicaoRepository refeicaoRepository;
    private final RefeicaoItemRepository itemRepository;
    private final CatalogoDeAlimentos catalogo;

    /** Valores da quantidade do plano; `por100` são os do alimento em 100 g, para a tela recalcular ao mudar a quantidade. */
    public record ItemDto(Long alimentoId, String nome, double gramas, double kcal, double proteina, double carboidrato, double gordura,
                          CatalogoDeAlimentos.Valores por100) {}

    /** `observacao` é o texto livre da refeição (era a lista de alimentos antes da V3). */
    public record RefeicaoDto(String nome, String horario, String observacao, List<ItemDto> alimentos,
                              double kcal, double proteina, double carboidrato, double gordura) {}

    public List<RefeicaoDto> doAluno(Long alunoId) {
        List<Refeicao> refeicoes = refeicaoRepository.findByAlunoIdOrderByOrdemAsc(alunoId);
        if (refeicoes.isEmpty()) return List.of();

        List<RefeicaoItem> itens = itemRepository.findByRefeicaoIdInOrderByOrdemAsc(refeicoes.stream().map(Refeicao::getId).toList());
        Map<Long, Alimento> alimentos = catalogo.porIds(itens.stream().map(RefeicaoItem::getAlimentoId).toList());
        Map<Long, List<RefeicaoItem>> porRefeicao = itens.stream().collect(Collectors.groupingBy(RefeicaoItem::getRefeicaoId));

        List<RefeicaoDto> resultado = new ArrayList<>();
        for (Refeicao refeicao : refeicoes) {
            List<ItemDto> dtos = new ArrayList<>();
            CatalogoDeAlimentos.Valores soma = CatalogoDeAlimentos.Valores.ZERO;
            for (RefeicaoItem item : porRefeicao.getOrDefault(refeicao.getId(), List.of())) {
                Alimento alimento = alimentos.get(item.getAlimentoId());
                if (alimento == null) continue;
                CatalogoDeAlimentos.Valores v = CatalogoDeAlimentos.porcao(alimento, item.getGramas());
                soma = soma.mais(v);
                dtos.add(new ItemDto(alimento.getId(), alimento.getNome(), item.getGramas(), v.kcal(), v.proteina(), v.carboidrato(), v.gordura(),
                        CatalogoDeAlimentos.porcao(alimento, 100)));
            }
            CatalogoDeAlimentos.Valores total = soma.arredondado();
            resultado.add(new RefeicaoDto(refeicao.getNome(), refeicao.getHorario(), refeicao.getItens(), dtos,
                    total.kcal(), total.proteina(), total.carboidrato(), total.gordura()));
        }
        return resultado;
    }
}
