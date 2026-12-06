package com.lifefit.repository;

import com.lifefit.model.Mensalidade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MensalidadeRepository extends JpaRepository<Mensalidade, Long> {
    /** Da mais nova para a mais antiga. */
    List<Mensalidade> findByVinculoIdInOrderByIdDesc(Collection<Long> vinculoIds);

    /** A última que ainda vale: a única que pode ser desfeita. */
    Optional<Mensalidade> findFirstByVinculoIdAndDesfeitaEmIsNullOrderByIdDesc(Long vinculoId);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoIdOrProfissionalId(Long alunoId, Long profissionalId);
}
