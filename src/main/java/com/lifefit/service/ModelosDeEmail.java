package com.lifefit.service;

import org.springframework.web.util.HtmlUtils;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Os textos dos emails, em HTML e em texto puro. As cores são as do tema claro de frontend/src/styles/tokens.css
 * (email não lê variáveis de CSS): roxo-açaí no bloco da marca, amarelo-banana no botão, com contorno. Sem imagens e
 * sem nada de fora (nem para contar quem abriu). Os emails não levam o nome da pessoa: o serviço de email recebe só o
 * endereço e o texto (LGPD, art. 6º, III).
 */
final class ModelosDeEmail {

    private static final String FUNDO = "#f3edf7";
    private static final String SUPERFICIE = "#ffffff";
    private static final String TEXTO = "#2a0c3a";
    private static final String TEXTO_2 = "#6b5876";
    private static final String BLOCO = "#3a0f4f";
    private static final String DESTAQUE = "#ffd43b";
    private static final String LETRA = "Arial, Helvetica, sans-serif";

    private ModelosDeEmail() {}

    /** Esqueci minha senha: o link vale 1 hora e funciona uma vez. */
    static Emails.Email senhaNova(String para, String link) {
        String assunto = "Crie uma senha nova no Life Fit";
        List<String> antes = List.of("Recebemos um pedido para criar uma senha nova para a conta do Life Fit com este email.");
        List<String> depois = List.of("O link vale por 1 hora e funciona uma vez só. Se não foi você que pediu, ignore este "
                + "email: sua senha continua a mesma.");
        return montar(para, assunto, "Crie uma senha nova", antes, "Criar senha nova", link, depois,
                "Este é um email automático do Life Fit.");
    }

    /** Confirmação do email da conta: o link vale 48 horas. */
    static Emails.Email confirmarEmail(String para, String link) {
        String assunto = "Confirme seu email no Life Fit";
        List<String> antes = List.of("Para confirmar que este email é seu, toque no botão abaixo.");
        List<String> depois = List.of("O link vale por 48 horas. Se você não criou uma conta no Life Fit, ignore este email.");
        return montar(para, assunto, "Confirme seu email", antes, "Confirmar email", link, depois,
                "Este é um email automático do Life Fit.");
    }

    /**
     * Aviso da equipe a todas as contas. O texto vem como a equipe escreveu: linhas em branco separam os parágrafos.
     * No teste, só quem escreveu recebe, com "[Teste]" no assunto.
     */
    static Emails.Email aviso(String para, String assunto, String texto, boolean teste) {
        List<String> paragrafos = Arrays.stream(texto.trim().split("\\R\\s*\\R"))
                .map(String::trim)
                .filter(p -> !p.isEmpty())
                .collect(Collectors.toCollection(ArrayList::new));
        if (teste) paragrafos.addFirst("Este é um teste: só você recebeu. O aviso de verdade vai sem esta linha.");
        String rodape = "Este é um aviso da equipe do Life Fit para todas as pessoas com conta no app.";
        return montar(para, teste ? "[Teste] " + assunto : assunto, assunto, paragrafos, null, null, List.of(), rodape);
    }

    private static Emails.Email montar(String para, String assunto, String titulo, List<String> antes, String botao,
                                       String link, List<String> depois, String rodape) {
        StringBuilder html = new StringBuilder();
        html.append("<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\">")
                .append("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">")
                .append("<title>").append(e(assunto)).append("</title></head>")
                .append("<body style=\"margin:0;padding:0;background:").append(FUNDO).append(";\">")
                .append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:")
                .append(FUNDO).append(";\"><tr><td align=\"center\" style=\"padding:24px 12px;\">")
                .append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:560px;\">")
                .append("<tr><td style=\"background:").append(BLOCO).append(";border-radius:28px 28px 0 0;padding:20px 28px;")
                .append("color:#ffffff;font:800 22px/1 ").append(LETRA).append(";\">Life Fit</td></tr>")
                .append("<tr><td style=\"background:").append(SUPERFICIE).append(";border-radius:0 0 28px 28px;padding:28px;")
                .append("color:").append(TEXTO).append(";font:400 16px/1.5 ").append(LETRA).append(";\">")
                .append("<h1 style=\"margin:0 0 16px;color:").append(TEXTO).append(";font:800 26px/1.1 ").append(LETRA)
                .append(";\">").append(e(titulo)).append("</h1>");
        for (String p : antes) html.append(paragrafo(p));
        if (botao != null) {
            html.append("<p style=\"margin:24px 0;\"><a href=\"").append(e(link)).append("\" style=\"display:inline-block;")
                    .append("background:").append(DESTAQUE).append(";color:").append(BLOCO).append(";border:2px solid ")
                    .append(BLOCO).append(";border-radius:999px;padding:12px 24px;font:700 16px/1.2 ").append(LETRA)
                    .append(";text-decoration:none;\">").append(e(botao)).append("</a></p>");
        }
        for (String p : depois) html.append(paragrafo(p));
        if (link != null) {
            html.append("<p style=\"margin:16px 0 0;color:").append(TEXTO_2).append(";font-size:14px;\">")
                    .append("Se o botão não abrir, copie este endereço no navegador:<br>")
                    .append("<a href=\"").append(e(link)).append("\" style=\"color:").append(BLOCO)
                    .append(";word-break:break-all;\">").append(e(link)).append("</a></p>");
        }
        html.append("</td></tr><tr><td style=\"padding:16px 28px;color:").append(TEXTO_2).append(";font:400 13px/1.5 ")
                .append(LETRA).append(";\">").append(e(rodape)).append("</td></tr></table></td></tr></table></body></html>");

        StringBuilder texto = new StringBuilder(titulo).append("\n\n");
        for (String p : antes) texto.append(p).append("\n\n");
        if (botao != null) texto.append(botao).append(": ").append(link).append("\n\n");
        for (String p : depois) texto.append(p).append("\n\n");
        texto.append("--\n").append(rodape).append('\n');
        return new Emails.Email(para, assunto, html.toString(), texto.toString());
    }

    /** Um parágrafo com o texto escapado; as quebras de linha simples continuam quebras. */
    private static String paragrafo(String texto) {
        return "<p style=\"margin:0 0 16px;\">" + e(texto).replaceAll("\\R", "<br>") + "</p>";
    }

    private static String e(String texto) {
        return HtmlUtils.htmlEscape(texto == null ? "" : texto, "UTF-8");
    }
}
