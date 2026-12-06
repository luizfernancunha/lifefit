package com.lifefit.controller;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.DatabindException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDate;
import java.util.Map;

/**
 * Erros que o Spring levanta antes de o controller rodar e que sairiam no formato padrão dele.
 * Aqui saem como os dos controllers: status HTTP certo e {"mensagem": "..."}.
 * Só trata o que está listado; o resto continua como era.
 */
@RestControllerAdvice
public class ErrosDaApi {

    /** Corpo que não dá para ler: JSON malformado, corpo vazio ou valor do tipo errado num campo. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> corpoIlegivel(HttpMessageNotReadableException e) {
        return erro(HttpStatus.BAD_REQUEST, mensagem(e));
    }

    /** Corpo em outro formato, como texto puro onde a rota espera JSON. Continua com o header Accept. */
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<Map<String, String>> tipoNaoAceito(HttpMediaTypeNotSupportedException e) {
        boolean aceitaJson = e.getSupportedMediaTypes().stream()
                .anyMatch(tipo -> tipo.equalsTypeAndSubtype(MediaType.APPLICATION_JSON));
        String mensagem = aceitaJson
                ? "Envie os dados em JSON (Content-Type: application/json)."
                : "Tipo de conteúdo não aceito nesta rota.";
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                .headers(e.getHeaders())
                .body(Map.of("mensagem", mensagem));
    }

    /** Valor na URL que não vira o tipo esperado, como /api/fichas/abc ou ?data=15-11-2026. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> parametroInvalido(MethodArgumentTypeMismatchException e) {
        String dica = LocalDate.class.equals(e.getRequiredType()) ? " Use o formato AAAA-MM-DD." : "";
        return erro(HttpStatus.BAD_REQUEST, "Valor inválido no parâmetro \"" + e.getName() + "\"." + dica);
    }

    private static ResponseEntity<Map<String, String>> erro(HttpStatus status, String mensagem) {
        return ResponseEntity.status(status).body(Map.of("mensagem", mensagem));
    }

    private static String mensagem(HttpMessageNotReadableException e) {
        // Sem causa é o corpo que faltou (vazio ou só "null").
        if (e.getCause() == null) {
            return "Envie os dados em JSON no corpo da requisição.";
        }
        if (e.getCause() instanceof DatabindException erro) {
            String campo = caminho(erro);
            if (!campo.isEmpty()) {
                return "Valor inválido no campo \"" + campo + "\".";
            }
        }
        return "O JSON enviado é inválido.";
    }

    /** Onde o Jackson parou, como "refeicoes[0].alimentos[1].gramas". Vazio se não foi num campo. */
    private static String caminho(DatabindException erro) {
        StringBuilder caminho = new StringBuilder();
        for (JacksonException.Reference parte : erro.getPath()) {
            if (parte.getPropertyName() != null) {
                if (!caminho.isEmpty()) caminho.append('.');
                caminho.append(parte.getPropertyName());
            } else if (parte.getIndex() >= 0) {
                caminho.append('[').append(parte.getIndex()).append(']');
            }
        }
        return caminho.toString();
    }
}
