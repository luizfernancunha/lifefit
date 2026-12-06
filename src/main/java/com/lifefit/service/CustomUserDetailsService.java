package com.lifefit.service;

import com.lifefit.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return usuarioRepository.findByEmail(email)
                .map(u -> {
                    String papel = u.getTipo().toUpperCase();
                    String[] papeis = Boolean.TRUE.equals(u.getAdmin()) ? new String[]{papel, "ADMIN"} : new String[]{papel};
                    return User.builder()
                            .username(u.getEmail())
                            .password(u.getSenha())
                            .roles(papeis)
                            .build();
                })
                .orElseThrow(() -> new UsernameNotFoundException("Email não encontrado: " + email));
    }
}
