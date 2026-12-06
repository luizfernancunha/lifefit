package com.lifefit.repository;

import com.lifefit.model.CodigoPorEmail;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CodigoPorEmailRepository extends JpaRepository<CodigoPorEmail, Long> {
    Optional<CodigoPorEmail> findByHash(String hash);

    List<CodigoPorEmail> findByUsuarioIdOrderByCriadoEmAsc(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);

    /** Marca como usado só se ninguém usou antes: 1 se este pedido ficou com ele, 0 se outro chegou primeiro. */
    @Modifying
    @Transactional
    @Query("UPDATE CodigoPorEmail c SET c.usadoEm = :agora WHERE c.id = :id AND c.usadoEm IS NULL")
    int usar(@Param("id") Long id, @Param("agora") LocalDateTime agora);

    /** Os códigos de um tipo de uma conta que ainda valiam deixam de valer. */
    @Modifying
    @Transactional
    @Query("UPDATE CodigoPorEmail c SET c.usadoEm = :agora WHERE c.usuarioId = :usuarioId AND c.tipo = :tipo AND c.usadoEm IS NULL")
    int invalidar(@Param("usuarioId") Long usuarioId, @Param("tipo") String tipo, @Param("agora") LocalDateTime agora);

    @Modifying
    @Transactional
    @Query("DELETE FROM CodigoPorEmail c WHERE c.valeAte < :antes")
    int apagarVencidosAntesDe(@Param("antes") LocalDateTime antes);
}
