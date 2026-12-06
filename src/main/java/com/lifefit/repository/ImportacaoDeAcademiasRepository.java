package com.lifefit.repository;

import com.lifefit.model.ImportacaoDeAcademias;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ImportacaoDeAcademiasRepository extends JpaRepository<ImportacaoDeAcademias, String> {
    /** Algum estado já tem lista: sem isso, a tela avisa que as academias ainda estão sendo preparadas. */
    boolean existsByImportadaEmIsNotNull();
}
