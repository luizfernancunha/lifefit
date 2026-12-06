-- Entrar com o Google (23/11/2026). google_id: o identificador da conta Google (o "sub" do OpenID Connect),
-- que nao muda mesmo se a pessoa trocar o email no Google. sem_senha: a conta nasceu pelo Google e ainda nao
-- tem senha do Life Fit (a coluna senha guarda um valor aleatorio que ninguem conhece).
ALTER TABLE usuarios
  ADD COLUMN google_id varchar(64) DEFAULT NULL,
  ADD COLUMN sem_senha bit(1) DEFAULT NULL;

CREATE UNIQUE INDEX uk_usuarios_google_id ON usuarios (google_id);
