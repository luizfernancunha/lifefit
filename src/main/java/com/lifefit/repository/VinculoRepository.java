package com.lifefit.repository;

import com.lifefit.model.Vinculo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface VinculoRepository extends JpaRepository<Vinculo, Long> {
    List<Vinculo> findByAlunoIdOrderByCriadoEmDesc(Long alunoId);
    List<Vinculo> findByProfissionalIdOrderByCriadoEmDesc(Long profissionalId);
    boolean existsByAlunoIdAndTipoProfissionalAndStatusIn(Long alunoId, String tipoProfissional, Collection<Vinculo.Status> status);
    boolean existsByAlunoIdAndProfissionalId(Long alunoId, Long profissionalId);
    boolean existsByAlunoIdAndProfissionalIdAndStatus(Long alunoId, Long profissionalId, Vinculo.Status status);

    /** Os acompanhamentos ativos no mês pago, para a equipe liberar o encerramento (AdminAcompanhamentosApiController). */
    List<Vinculo> findByStatusAndPagoAteAfterOrderByPagoAteAsc(Vinculo.Status status, LocalDateTime depoisDe);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByAlunoIdOrProfissionalId(Long alunoId, Long profissionalId);
}
