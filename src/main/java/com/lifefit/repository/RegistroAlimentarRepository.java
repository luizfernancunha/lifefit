package com.lifefit.repository;

import com.lifefit.model.RegistroAlimentar;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface RegistroAlimentarRepository extends JpaRepository<RegistroAlimentar, Long> {
    List<RegistroAlimentar> findByAlunoIdAndDataOrderByIdAsc(Long alunoId, LocalDate data);
    /** Todo o diário do aluno, para a cópia dos dados (ExportarDados). */
    List<RegistroAlimentar> findByAlunoIdOrderByDataAscIdAsc(Long alunoId);
    long countByAlunoIdAndData(Long alunoId, LocalDate data);
    /** Os últimos registros, para a lista de alimentos usados recentemente. */
    List<RegistroAlimentar> findTop200ByAlunoIdOrderByIdDesc(Long alunoId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
