package com.lifefit.repository;

import com.lifefit.model.Medida;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MedidaRepository extends JpaRepository<Medida, Long> {
    List<Medida> findByAlunoIdOrderByDataAsc(Long alunoId);
    Optional<Medida> findByAlunoIdAndData(Long alunoId, LocalDate data);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
