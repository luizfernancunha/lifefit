-- Registros de acesso (Marco Civil da Internet, art. 15, e segurança): quem entrou, de qual IP e quando, e as
-- ações sensíveis da conta. Guardados por 6 meses e apagados depois (service/RegistroDeAcessos).
CREATE TABLE registros_de_acesso (
  id bigint NOT NULL AUTO_INCREMENT,
  usuario_id bigint DEFAULT NULL,
  evento varchar(30) NOT NULL,
  ip varchar(45) DEFAULT NULL,
  momento datetime(6) NOT NULL,
  detalhe varchar(120) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_registros_usuario (usuario_id),
  KEY idx_registros_momento (momento)
);
