package com.lifefit.repository;

import com.lifefit.model.SerieRealizada;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SerieRealizadaRepository extends JpaRepository<SerieRealizada, Long> {
    List<SerieRealizada> findByTreinoIdOrderByIdAsc(Long treinoId);
    List<SerieRealizada> findByTreinoIdInOrderByIdAsc(Collection<Long> treinoIds);
    Optional<SerieRealizada> findByTreinoIdAndExercicioIdAndNumero(Long treinoId, Long exercicioId, Integer numero);
    void deleteByTreinoId(Long treinoId);

    /** Tudo o que o aluno já fez nestes exercícios: base do "da última vez" e do recorde de carga. */
    List<SerieRealizada> findByAlunoIdAndExercicioIdIn(Long alunoId, Collection<Long> exercicioIds);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
