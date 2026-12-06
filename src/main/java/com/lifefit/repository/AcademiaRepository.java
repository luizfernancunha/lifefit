package com.lifefit.repository;

import com.lifefit.model.Academia;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface AcademiaRepository extends JpaRepository<Academia, Long> {
    /** As academias dentro de um retângulo (a área pedida pela tela "Perto de você"). */
    List<Academia> findByLatitudeBetweenAndLongitudeBetween(BigDecimal sul, BigDecimal norte, BigDecimal oeste,
                                                            BigDecimal leste, Limit limite);

    List<Academia> findByOsmIdIn(Collection<String> osmIds);

    List<Academia> findByUf(String uf);
}
