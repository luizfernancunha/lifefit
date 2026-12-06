package com.lifefit.repository;

import com.lifefit.model.AguaDoDia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AguaDoDiaRepository extends JpaRepository<AguaDoDia, Long> {
    Optional<AguaDoDia> findByAlunoIdAndData(Long alunoId, LocalDate data);
    /** Toda a água registrada pelo aluno, para a cópia dos dados (ExportarDados). */
    List<AguaDoDia> findByAlunoIdOrderByDataAsc(Long alunoId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
