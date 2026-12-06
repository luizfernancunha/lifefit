package com.lifefit.repository;

import com.lifefit.model.Ficha;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface FichaRepository extends JpaRepository<Ficha, Long> {
    List<Ficha> findByAlunoIdOrderByOrdemAscIdAsc(Long alunoId);
    List<Ficha> findByAlunoIdAndOrigemInOrderByOrdemAscIdAsc(Long alunoId, Collection<String> origens);
    boolean existsByAlunoIdAndTreinadorId(Long alunoId, Long treinadorId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
