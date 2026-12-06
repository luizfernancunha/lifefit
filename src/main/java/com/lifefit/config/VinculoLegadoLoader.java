package com.lifefit.config;

import com.lifefit.model.Usuario;
import com.lifefit.model.Vinculo;
import com.lifefit.repository.UsuarioRepository;
import com.lifefit.repository.VinculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Na subida, transforma em vínculo ATIVO cada escolha feita pelo front antigo
 * (campos meuTreinadorId e meuNutricionistaId do aluno) que ainda não tem vínculo.
 * Só acrescenta linhas; não altera nem apaga nada. Sai quando o front antigo sair.
 */
@Component
@RequiredArgsConstructor
public class VinculoLegadoLoader implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final VinculoRepository vinculoRepository;

    @Override
    public void run(String... args) {
        for (Usuario aluno : usuarioRepository.findAll()) {
            if (!"aluno".equals(aluno.getTipo())) continue;
            migrar(aluno, aluno.getMeuTreinadorId(), "treinador");
            migrar(aluno, aluno.getMeuNutricionistaId(), "nutricionista");
        }
    }

    private void migrar(Usuario aluno, Long profissionalId, String tipo) {
        if (profissionalId == null
                || !usuarioRepository.existsById(profissionalId)
                || vinculoRepository.existsByAlunoIdAndProfissionalId(aluno.getId(), profissionalId)) {
            return;
        }
        Vinculo vinculo = new Vinculo();
        vinculo.setAlunoId(aluno.getId());
        vinculo.setProfissionalId(profissionalId);
        vinculo.setTipoProfissional(tipo);
        vinculo.setStatus(Vinculo.Status.ATIVO);
        vinculo.setCriadoEm(LocalDateTime.now());
        vinculo.setAtualizadoEm(LocalDateTime.now());
        vinculoRepository.save(vinculo);
    }
}
