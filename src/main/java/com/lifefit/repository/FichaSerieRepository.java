package com.lifefit.repository;

import com.lifefit.model.FichaSerie;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface FichaSerieRepository extends JpaRepository<FichaSerie, Long> {
    List<FichaSerie> findByFichaExercicioIdInOrderByNumeroAsc(Collection<Long> fichaExercicioIds);
    List<FichaSerie> findByFichaExercicioIdOrderByNumeroAsc(Long fichaExercicioId);
    void deleteByFichaExercicioIdIn(Collection<Long> fichaExercicioIds);
}
