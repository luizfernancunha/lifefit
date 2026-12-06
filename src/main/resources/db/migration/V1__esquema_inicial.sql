-- Esquema do Life Fit em 14/11/2026, tirado do banco que o Hibernate (ddl-auto=update) vinha criando.
-- Banco que ja existia nessa data e marcado como versao 1 (baseline) e nao roda este arquivo; banco novo roda.

CREATE TABLE IF NOT EXISTS `exercicios` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `categoria` varchar(255) DEFAULT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  `nome` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `ficha_exercicios` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `carga` double DEFAULT NULL,
  `exercicio_id` bigint DEFAULT NULL,
  `ficha_id` bigint DEFAULT NULL,
  `ordem` int DEFAULT NULL,
  `repeticoes` int DEFAULT NULL,
  `series` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `fichas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `criado_em` datetime(6) DEFAULT NULL,
  `nome` varchar(255) DEFAULT NULL,
  `ordem` int DEFAULT NULL,
  `treinador_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `medidas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `braco` double DEFAULT NULL,
  `cintura` double DEFAULT NULL,
  `coxa` double DEFAULT NULL,
  `data` date DEFAULT NULL,
  `peso` double DEFAULT NULL,
  `quadril` double DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK36u5qui6f4fc5lkeawf2kd9ch` (`aluno_id`,`data`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `mensagens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `data_envio` datetime(6) DEFAULT NULL,
  `id_destinatario` bigint DEFAULT NULL,
  `id_remetente` bigint DEFAULT NULL,
  `mensagem` text,
  `lida` bit(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `plano_exercicios` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `exercicio_id` bigint DEFAULT NULL,
  `ordem` int DEFAULT NULL,
  `peso` double DEFAULT NULL,
  `plano_id` bigint DEFAULT NULL,
  `repeticoes` int DEFAULT NULL,
  `series` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `planos` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `dieta` text,
  `profissional_id` bigint DEFAULT NULL,
  `treino` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `refeicoes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `horario` varchar(255) DEFAULT NULL,
  `itens` text,
  `nome` varchar(255) DEFAULT NULL,
  `nutricionista_id` bigint DEFAULT NULL,
  `ordem` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `series_realizadas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `carga` double DEFAULT NULL,
  `exercicio_id` bigint DEFAULT NULL,
  `feita_em` datetime(6) DEFAULT NULL,
  `numero` int DEFAULT NULL,
  `repeticoes` int DEFAULT NULL,
  `treino_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `treinos_realizados` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `concluido_em` datetime(6) DEFAULT NULL,
  `ficha_id` bigint DEFAULT NULL,
  `ficha_nome` varchar(255) DEFAULT NULL,
  `iniciado_em` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `altura_cm` int DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `foto` varchar(255) DEFAULT NULL,
  `idade` int DEFAULT NULL,
  `meu_nutricionista_id` bigint DEFAULT NULL,
  `meu_treinador_id` bigint DEFAULT NULL,
  `nivel_atividade` varchar(255) DEFAULT NULL,
  `nome` varchar(255) DEFAULT NULL,
  `peso` double DEFAULT NULL,
  `senha` varchar(255) DEFAULT NULL,
  `tipo` varchar(255) DEFAULT NULL,
  `bio` text,
  `especialidade` varchar(255) DEFAULT NULL,
  `preco_mensal` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS `vinculos` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `aluno_id` bigint DEFAULT NULL,
  `atualizado_em` datetime(6) DEFAULT NULL,
  `criado_em` datetime(6) DEFAULT NULL,
  `preco_mensal` decimal(10,2) DEFAULT NULL,
  `profissional_id` bigint DEFAULT NULL,
  `status` enum('PENDENTE','AGUARDANDO_PAGAMENTO','ATIVO','RECUSADO','ENCERRADO') DEFAULT NULL,
  `tipo_profissional` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
