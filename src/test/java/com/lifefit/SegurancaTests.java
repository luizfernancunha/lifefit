package com.lifefit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * As proteções básicas da API. Nenhum teste grava no banco: os logins usam um email que não existe e os cadastros
 * param na validação, antes de salvar. Cada teste usa um IP próprio, para o limite de um não atrapalhar o outro.
 */
// A importação das academias grava no banco: fica desligada nos testes.
@SpringBootTest(properties = "lifefit.academias.importar=false")
@AutoConfigureMockMvc
class SegurancaTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void apiSemLoginRecebe401() throws Exception {
        mvc.perform(get("/api/vinculos").with(ip("10.0.0.1"))).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/conta/exportar").with(ip("10.0.0.1"))).andExpect(status().isUnauthorized());
    }

    @Test
    void escritaSemTokenCsrfRecebe403() throws Exception {
        mvc.perform(post("/api/auth/login").with(ip("10.0.0.2")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ninguem@teste.invalid\",\"senha\":\"qualquer1\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void alunoNaoEntraNaAreaDoAdmin() throws Exception {
        mvc.perform(get("/api/admin/profissionais").with(ip("10.0.0.3")).with(user("aluno@teste.invalid").roles("ALUNO")))
                .andExpect(status().isForbidden());
    }

    @Test
    void respostasLevamOsCabecalhosDeSeguranca() throws Exception {
        mvc.perform(get("/api/auth/me").with(ip("10.0.0.4")))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("frame-ancestors 'none'")))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("script-src 'self'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().exists("Permissions-Policy"));
    }

    @Test
    void muitasSenhasErradasBloqueiamOLogin() throws Exception {
        String corpo = "{\"email\":\"bloqueio@teste.invalid\",\"senha\":\"errada123\"}";
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(ip("10.0.0.5")).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON).content(corpo))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login").with(ip("10.0.0.5")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.mensagem").exists());
    }

    @Test
    void cadastroConfereEmailESenha() throws Exception {
        String base = "{\"nome\":\"Teste\",\"tipo\":\"aluno\",\"aceitaTermos\":true,\"aceitaDadosDeSaude\":true,";
        mvc.perform(post("/api/auth/registrar").with(ip("10.0.0.6")).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(base + "\"email\":\"sem-arroba\",\"senha\":\"senhaboa123\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/registrar").with(ip("10.0.0.6")).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(base + "\"email\":\"curta@teste.invalid\",\"senha\":\"curta\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/auth/registrar").with(ip("10.0.0.6")).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(base + "\"email\":\"longa@teste.invalid\",\"senha\":\"" + "a".repeat(73) + "\"}"))
                .andExpect(status().isBadRequest());
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor ip(String endereco) {
        return pedido -> {
            pedido.setRemoteAddr(endereco);
            return pedido;
        };
    }
}
