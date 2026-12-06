package com.lifefit.repository;

import com.lifefit.model.Usuario;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findByGoogleId(String googleId);
    List<Usuario> findByTipoAndMeuTreinadorIdOrderByNomeAsc(String tipo, Long treinadorId);
    List<Usuario> findByTipoAndMeuNutricionistaIdOrderByNomeAsc(String tipo, Long nutricionistaId);
    List<Usuario> findByTipoInOrderByTipoDesc(List<String> tipos);
    List<Usuario> findByTipoInOrderByNomeAsc(List<String> tipos);

    @Query("SELECT MAX(u.id) FROM Usuario u")
    Long maiorId();

    long countByIdLessThanEqual(Long id);

    /** As próximas contas, em ordem, que ainda não receberam o aviso, entre as que existiam quando ele foi criado. */
    @Query("SELECT u FROM Usuario u WHERE u.id <= :ate AND NOT EXISTS "
            + "(SELECT e.id FROM AvisoEnviado e WHERE e.avisoId = :aviso AND e.usuarioId = u.id) ORDER BY u.id")
    List<Usuario> semOAviso(@Param("aviso") Long avisoId, @Param("ate") Long ateUsuarioId, Pageable pagina);
}