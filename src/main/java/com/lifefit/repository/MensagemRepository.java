package com.lifefit.repository;

import com.lifefit.model.Mensagem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MensagemRepository extends JpaRepository<Mensagem, Long> {

    /** As mensagens entre mim e ele, nos dois sentidos. */
    String DA_CONVERSA = "((m.idRemetente = :eu AND m.idDestinatario = :ele) OR (m.idRemetente = :ele AND m.idDestinatario = :eu))";

    /** Sem as que eu apaguei só para mim. */
    String QUE_EU_VEJO = "(m.idRemetente <> :eu OR m.ocultaRemetente = false) AND (m.idDestinatario <> :eu OR m.ocultaDestinatario = false)";

    /** As mais recentes primeiro; o Pageable limita quantas. */
    @Query("SELECT m FROM Mensagem m WHERE " + DA_CONVERSA + " AND " + QUE_EU_VEJO + " ORDER BY m.id DESC")
    List<Mensagem> recentes(@Param("eu") Long eu, @Param("ele") Long ele, Pageable limite);

    /** As que chegaram depois de um id, em ordem. Usado pela atualização periódica da tela. */
    @Query("SELECT m FROM Mensagem m WHERE m.id > :depois AND " + DA_CONVERSA + " AND " + QUE_EU_VEJO + " ORDER BY m.id ASC")
    List<Mensagem> depoisDe(@Param("eu") Long eu, @Param("ele") Long ele, @Param("depois") Long depois);

    /** As que a tela já tem (até o id `ate`) e foram editadas ou apagadas depois de `desde`. */
    @Query("SELECT m FROM Mensagem m WHERE m.alteradaEm > :desde AND m.id <= :ate AND " + DA_CONVERSA + " AND " + QUE_EU_VEJO + " ORDER BY m.id ASC")
    List<Mensagem> alteradasDesde(@Param("eu") Long eu, @Param("ele") Long ele,
                                  @Param("desde") LocalDateTime desde, @Param("ate") Long ate);

    /** Quantas ele mandou que eu ainda não li, sem as apagadas (para todos ou só para mim). */
    @Query("SELECT COUNT(m) FROM Mensagem m WHERE m.idRemetente = :ele AND m.idDestinatario = :eu AND m.lida = false " +
            "AND m.apagadaEm IS NULL AND m.ocultaDestinatario = false")
    long naoLidas(@Param("eu") Long eu, @Param("ele") Long ele);

    @Modifying
    @Query("UPDATE Mensagem m SET m.lida = true WHERE m.idRemetente = :ele AND m.idDestinatario = :eu AND m.lida = false")
    int marcarLidas(@Param("eu") Long eu, @Param("ele") Long ele);

    /** Usado ao apagar a conta (service/ApagarConta). */
    void deleteByIdRemetenteOrIdDestinatario(Long remetente, Long destinatario);

    /** Todas as mensagens em que a pessoa enviou ou recebeu, para a cópia dos dados (ExportarDados). */
    List<Mensagem> findByIdRemetenteOrIdDestinatarioOrderByIdAsc(Long remetente, Long destinatario);
}
