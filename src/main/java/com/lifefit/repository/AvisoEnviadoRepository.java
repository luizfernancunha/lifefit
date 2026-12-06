package com.lifefit.repository;

import com.lifefit.model.AvisoEnviado;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AvisoEnviadoRepository extends JpaRepository<AvisoEnviado, Long> {
    long countByAvisoIdAndErroIsNull(Long avisoId);

    long countByAvisoIdAndErroIsNotNull(Long avisoId);

    List<AvisoEnviado> findByUsuarioIdOrderByEnviadoEmAsc(Long usuarioId);

    void deleteByUsuarioId(Long usuarioId);
}
