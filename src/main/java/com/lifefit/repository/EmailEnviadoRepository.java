package com.lifefit.repository;

import com.lifefit.model.EmailEnviado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

public interface EmailEnviadoRepository extends JpaRepository<EmailEnviado, Long> {
    long countByEnviadoEmGreaterThanEqual(LocalDateTime desde);

    @Modifying
    @Transactional
    @Query("DELETE FROM EmailEnviado e WHERE e.enviadoEm < :antes")
    int apagarAntesDe(@Param("antes") LocalDateTime antes);
}
