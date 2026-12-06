package com.lifefit.repository;

import com.lifefit.model.MetaDieta;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface MetaDietaRepository extends JpaRepository<MetaDieta, Long> {
    Optional<MetaDieta> findByAlunoId(Long alunoId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
