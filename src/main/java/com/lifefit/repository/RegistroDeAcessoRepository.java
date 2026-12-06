package com.lifefit.repository;

import com.lifefit.model.RegistroDeAcesso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface RegistroDeAcessoRepository extends JpaRepository<RegistroDeAcesso, Long> {
    List<RegistroDeAcesso> findByUsuarioIdOrderByMomentoAsc(Long usuarioId);

    @Modifying
    @Query("DELETE FROM RegistroDeAcesso r WHERE r.momento < :antes")
    int apagarAntesDe(@Param("antes") LocalDateTime antes);
}
