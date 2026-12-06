package com.lifefit.repository;

import com.lifefit.model.LocalDeAtendimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface LocalDeAtendimentoRepository extends JpaRepository<LocalDeAtendimento, Long> {
    List<LocalDeAtendimento> findByProfissionalIdOrderByOrdemAsc(Long profissionalId);

    List<LocalDeAtendimento> findByProfissionalIdInOrderByOrdemAsc(Collection<Long> profissionalIds);

    /** Os locais dentro de um retângulo (a área pedida pela tela "Perto de você"). */
    List<LocalDeAtendimento> findByLatitudeBetweenAndLongitudeBetween(BigDecimal sul, BigDecimal norte,
                                                                      BigDecimal oeste, BigDecimal leste);

    /** Salvar troca a lista inteira; também usado ao apagar a conta (service/ApagarConta). */
    void deleteByProfissionalId(Long profissionalId);

    /** A academia saiu do OpenStreetMap: os locais ficam, com nome e ponto próprios, sem a ligação. */
    @Modifying
    @Query("update LocalDeAtendimento l set l.academiaId = null where l.academiaId in :ids")
    void desligarDasAcademias(@Param("ids") Collection<Long> ids);
}
