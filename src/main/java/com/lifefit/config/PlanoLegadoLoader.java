package com.lifefit.config;

import com.lifefit.model.Ficha;
import com.lifefit.model.Plano;
import com.lifefit.model.PlanoExercicio;
import com.lifefit.repository.FichaRepository;
import com.lifefit.repository.PlanoExercicioRepository;
import com.lifefit.repository.PlanoRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.FichasDeTreino;
import com.lifefit.service.FichasDeTreino.FichaRequest;
import com.lifefit.service.FichasDeTreino.ItemRequest;
import com.lifefit.service.FichasDeTreino.SerieAlvoRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * O front antigo guardava o treino como uma lista única por aluno (planos + plano_exercicios).
 * Na subida, cada uma dessas listas vira a ficha "Treino A" do aluno com aquele treinador,
 * se eles ainda não tiverem nenhuma ficha. Uma vez só: o plano convertido ganha convertidoEm e
 * não é olhado de novo, mesmo que o treinador apague a ficha. Só acrescenta; não apaga as tabelas antigas.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PlanoLegadoLoader implements CommandLineRunner {

    private final PlanoRepository planoRepository;
    private final PlanoExercicioRepository planoExercicioRepository;
    private final FichaRepository fichaRepository;
    private final UsuarioRepository usuarioRepository;
    private final FichasDeTreino fichas;

    @Override
    @Transactional
    public void run(String... args) {
        int criadas = 0;
        for (Plano plano : planoRepository.findAll()) {
            if (plano.getConvertidoEm() != null) continue;
            if (plano.getAlunoId() == null || plano.getProfissionalId() == null) continue;
            boolean doTreinador = usuarioRepository.findById(plano.getProfissionalId())
                    .map(u -> "treinador".equals(u.getTipo())).orElse(false);
            if (!doTreinador || fichaRepository.existsByAlunoIdAndTreinadorId(plano.getAlunoId(), plano.getProfissionalId())) continue;
            List<PlanoExercicio> itens = planoExercicioRepository.findByPlanoIdOrderByOrdemAsc(plano.getId());
            if (itens.isEmpty()) continue;

            // Cada exercício vira N séries iguais, nos limites de hoje; o mesmo exercício repetido entra uma vez.
            List<ItemRequest> exercicios = new ArrayList<>();
            Set<Long> vistos = new HashSet<>();
            for (PlanoExercicio item : itens) {
                if (item.getExercicioId() == null || !vistos.add(item.getExercicioId())) continue;
                int series = item.getSeries() == null || item.getSeries() < 1 ? 3 : Math.min(item.getSeries(), FichasDeTreino.MAX_SERIES);
                int repeticoes = item.getRepeticoes() == null || item.getRepeticoes() < 1 ? 10 : Math.min(item.getRepeticoes(), 200);
                double carga = item.getPeso() == null || item.getPeso() <= 0 ? 0 : Math.min(item.getPeso(), 1000);
                exercicios.add(new ItemRequest(item.getExercicioId(), null, null,
                        Collections.nCopies(series, new SerieAlvoRequest(null, repeticoes, carga))));
            }
            FichaRequest ficha = new FichaRequest("Treino A", exercicios.subList(0, Math.min(exercicios.size(), FichasDeTreino.MAX_EXERCICIOS)));
            String problema = fichas.validar(ficha);
            if (problema != null) {
                log.warn("Treino antigo do plano {} não convertido: {}", plano.getId(), problema);
                continue;
            }
            fichas.criar(plano.getAlunoId(), plano.getProfissionalId(), Ficha.DO_TREINADOR, ficha);
            plano.setConvertidoEm(LocalDateTime.now());
            planoRepository.save(plano);
            criadas++;
        }
        if (criadas > 0) log.info("Treinos do front antigo convertidos em fichas: {}", criadas);
    }
}
