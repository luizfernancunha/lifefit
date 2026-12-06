package com.lifefit.repository;

import com.lifefit.model.Refeicao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RefeicaoRepository extends JpaRepository<Refeicao, Long> {
    List<Refeicao> findByAlunoIdOrderByOrdemAsc(Long alunoId);
    void deleteByAlunoId(Long alunoId);
}
