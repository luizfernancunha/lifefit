package com.lifefit.repository;

import com.lifefit.model.Aviso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AvisoRepository extends JpaRepository<Aviso, Long> {
    List<Aviso> findTop10ByOrderByIdDesc();

    /** O aviso que está sendo enviado (um por vez, o mais antigo primeiro). */
    Optional<Aviso> findFirstByConcluidoEmIsNullAndParadoEmIsNullOrderByIdAsc();

    boolean existsByIdAndConcluidoEmIsNullAndParadoEmIsNull(Long id);

    /** Conclui só se ainda estava em andamento (não apaga uma parada feita ao mesmo tempo). */
    @Modifying
    @Transactional
    @Query("UPDATE Aviso a SET a.concluidoEm = :agora WHERE a.id = :id AND a.concluidoEm IS NULL AND a.paradoEm IS NULL")
    int concluir(@Param("id") Long id, @Param("agora") LocalDateTime agora);

    /** Para só se ainda estava em andamento. */
    @Modifying
    @Transactional
    @Query("UPDATE Aviso a SET a.paradoEm = :agora WHERE a.id = :id AND a.concluidoEm IS NULL AND a.paradoEm IS NULL")
    int parar(@Param("id") Long id, @Param("agora") LocalDateTime agora);
}
