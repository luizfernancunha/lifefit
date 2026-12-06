-- Emails (06/12/2026): esqueci minha senha, confirmacao do email e avisos da equipe, enviados pelo Resend (service/Emails).

-- Quando a pessoa confirmou que o email e dela (pelo link enviado no cadastro, por uma senha nova pedida por email ou
-- pelo Google, que so devolve email confirmado). Nulo: ainda nao confirmou.
ALTER TABLE usuarios
  ADD COLUMN email_confirmado_em datetime(6) DEFAULT NULL;

-- Quem entra pelo Google ja tem o email confirmado por ele (EntrarComGoogle recusa email nao verificado).
UPDATE usuarios SET email_confirmado_em = NOW(6) WHERE google_id IS NOT NULL;

-- Codigos de uso unico mandados por email (service/CodigosPorEmail). tipo: SENHA (criar uma senha nova, vale 1 hora)
-- ou EMAIL (confirmar o email, vale 48 horas). O codigo em si vai so no link do email; aqui fica o hash SHA-256 dele.
-- email: para onde foi; o codigo so vale enquanto a conta tiver esse email. Saem do banco um dia depois de vencer.
CREATE TABLE `codigos_de_email` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint NOT NULL,
  `tipo` varchar(10) NOT NULL,
  `hash` varchar(64) NOT NULL,
  `email` varchar(120) NOT NULL,
  `criado_em` datetime(6) NOT NULL,
  `vale_ate` datetime(6) NOT NULL,
  `usado_em` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_codigos_de_email_hash` (`hash`),
  KEY `idx_codigos_de_email_usuario` (`usuario_id`),
  KEY `idx_codigos_de_email_vale_ate` (`vale_ate`)
);

-- Cada email que o site mandou, so com o tipo e a hora (sem o destinatario), para nao passar do limite diario do
-- servico (no Resend gratis, 100 por dia). Conta as ultimas 24 horas. Saem do banco depois de 2 dias.
CREATE TABLE `emails_enviados` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `tipo` varchar(10) NOT NULL,
  `enviado_em` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_emails_enviados_em` (`enviado_em`)
);

-- Avisos da equipe por email a todas as contas (ex.: incidente de seguranca, LGPD art. 48). Vao para as contas que
-- existiam quando o aviso foi criado (id ate ate_usuario_id), aos poucos, dentro do limite diario.
CREATE TABLE `avisos` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `assunto` varchar(120) NOT NULL,
  `texto` text NOT NULL,
  `criado_em` datetime(6) NOT NULL,
  `ate_usuario_id` bigint NOT NULL,
  `total` int NOT NULL,
  `concluido_em` datetime(6) DEFAULT NULL,
  `parado_em` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
);

-- Quem ja recebeu cada aviso. erro: o servico recusou o endereco de vez (nao tenta de novo); nulo se foi.
CREATE TABLE `avisos_enviados` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aviso_id` bigint NOT NULL,
  `usuario_id` bigint NOT NULL,
  `enviado_em` datetime(6) NOT NULL,
  `erro` varchar(80) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_avisos_enviados` (`aviso_id`, `usuario_id`),
  KEY `idx_avisos_enviados_usuario` (`usuario_id`)
);
