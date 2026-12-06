package com.lifefit.repository;

import com.lifefit.model.FichaExercicio;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface FichaExercicioRepository extends JpaRepository<FichaExercicio, Long> {
    List<FichaExercicio> findByFichaIdOrderByOrdemAsc(Long fichaId);
    List<FichaExercicio> findByFichaIdInOrderByOrdemAsc(Collection<Long> fichaIds);
    void deleteByFichaId(Long fichaId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByFichaIdIn(Collection<Long> fichaIds);
}
