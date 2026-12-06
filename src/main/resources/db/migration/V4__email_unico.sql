-- Email unico (15/11/2026). O cadastro ja conferia antes de gravar, mas dois pedidos ao mesmo tempo
-- podiam passar juntos pela conferencia e criar duas contas com o mesmo email.
-- A comparacao segue a collation da coluna (utf8mb4_0900_ai_ci): ignora maiusculas e acentos,
-- igual ao findByEmail do login e do cadastro.
CREATE UNIQUE INDEX uk_usuarios_email ON usuarios (email);
