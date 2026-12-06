package com.lifefit.controller;

import com.lifefit.model.Alimento;
import com.lifefit.model.RegistroAlimentar;
import com.lifefit.model.Usuario;
import com.lifefit.repository.RegistroAlimentarRepository;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.service.CatalogoDeAlimentos;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Busca na tabela de alimentos (valores por 100 g), para o diário do aluno e o plano do nutricionista. */
@RestController
@RequiredArgsConstructor
public class AlimentosApiController {

    private final CatalogoDeAlimentos catalogo;
    private final UsuarioRepository usuarioRepository;
    private final RegistroAlimentarRepository registroRepository;

    public record AlimentoDto(Long id, String nome, String grupo, double kcal, double proteina, double carboidrato,
                              double gordura, Double fibra) {
        static AlimentoDto de(Alimento a) {
            return new AlimentoDto(a.getId(), a.getNome(), a.getGrupo(), a.getKcal(), a.getProteina(), a.getCarboidrato(),
                    a.getGordura(), a.getFibra());
        }
    }

    @GetMapping("/api/alimentos")
    public List<AlimentoDto> buscar(@RequestParam(defaultValue = "") String busca) {
        String texto = busca.length() > 80 ? busca.substring(0, 80) : busca;
        return catalogo.buscar(texto, 40).stream().map(AlimentoDto::de).toList();
    }

    /** Aluno: os alimentos que ele registrou por último, sem repetir. Profissional recebe lista vazia. */
    @GetMapping("/api/alimentos/recentes")
    public List<AlimentoDto> recentes(@AuthenticationPrincipal UserDetails userDetails) {
        Usuario eu = usuarioRepository.findByEmail(userDetails.getUsername()).orElseThrow();
        if (!"aluno".equals(eu.getTipo())) return List.of();
        Set<Long> ids = new LinkedHashSet<>();
        for (RegistroAlimentar r : registroRepository.findTop200ByAlunoIdOrderByIdDesc(eu.getId())) {
            if (r.getAlimentoId() != null) ids.add(r.getAlimentoId());
            if (ids.size() == 12) break;
        }
        Map<Long, Alimento> alimentos = catalogo.porIds(ids);
        return ids.stream().filter(alimentos::containsKey).map(id -> AlimentoDto.de(alimentos.get(id))).toList();
    }
}
