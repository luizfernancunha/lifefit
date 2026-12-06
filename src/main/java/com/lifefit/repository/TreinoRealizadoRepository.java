package com.lifefit.repository;

import com.lifefit.model.TreinoRealizado;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TreinoRealizadoRepository extends JpaRepository<TreinoRealizado, Long> {
    Optional<TreinoRealizado> findFirstByAlunoIdAndConcluidoEmIsNull(Long alunoId);
    List<TreinoRealizado> findTop30ByAlunoIdAndConcluidoEmIsNotNullOrderByConcluidoEmDesc(Long alunoId);
    List<TreinoRealizado> findByFichaIdAndConcluidoEmIsNull(Long fichaId);
    /** Todos os treinos do aluno, para a cópia dos dados (ExportarDados). */
    List<TreinoRealizado> findByAlunoIdOrderByIniciadoEmAsc(Long alunoId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoId(Long alunoId);
}
