-- Presencial e academias perto (29/11/2026).

-- Academias da regiao, importadas do OpenStreetMap (service/ImportarAcademias) estado a estado, uma vez por mes.
-- Dados (c) colaboradores do OpenStreetMap, licenca ODbL: a tela cita a fonte. osm_id e o tipo e o numero do
-- objeto no OpenStreetMap ("node/123", "way/456"). O nome pode faltar (academia sem nome no mapa).
CREATE TABLE `academias` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `osm_id` varchar(30) NOT NULL,
  `nome` varchar(120) DEFAULT NULL,
  `endereco` varchar(160) DEFAULT NULL,
  `bairro` varchar(80) DEFAULT NULL,
  `cidade` varchar(80) DEFAULT NULL,
  `uf` varchar(2) NOT NULL,
  `latitude` decimal(9,6) NOT NULL,
  `longitude` decimal(9,6) NOT NULL,
  `atualizada_em` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_academias_osm` (`osm_id`),
  KEY `idx_academias_lugar` (`latitude`, `longitude`),
  KEY `idx_academias_uf` (`uf`)
);

-- Quando cada estado foi importado pela ultima vez. Se o servidor do OpenStreetMap estiver cheio, a importacao para,
-- guarda o erro e tenta de novo no dia seguinte; a lista anterior do estado continua valendo.
CREATE TABLE `importacoes_de_academias` (
  `uf` varchar(2) NOT NULL,
  `importada_em` datetime(6) DEFAULT NULL,
  `tentada_em` datetime(6) DEFAULT NULL,
  `total` int DEFAULT NULL,
  `erro` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`uf`)
);

-- Onde o treinador ou o nutricionista atende presencialmente: academia, parque, praca, consultorio ou estudio (nunca
-- a casa do aluno). Publico no perfil, por escolha do profissional. Ate 5 por profissional. academia_id liga a uma
-- academia da lista (fica nulo se ela sair do OpenStreetMap; o local continua com nome e ponto proprios).
CREATE TABLE `locais_de_atendimento` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `profissional_id` bigint NOT NULL,
  `ordem` int NOT NULL,
  `tipo` varchar(20) NOT NULL,
  `nome` varchar(80) NOT NULL,
  `academia_id` bigint DEFAULT NULL,
  `endereco` varchar(160) DEFAULT NULL,
  `bairro` varchar(80) DEFAULT NULL,
  `cidade` varchar(80) DEFAULT NULL,
  `uf` varchar(2) DEFAULT NULL,
  `latitude` decimal(9,6) NOT NULL,
  `longitude` decimal(9,6) NOT NULL,
  `observacao` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_locais_profissional` (`profissional_id`),
  KEY `idx_locais_lugar` (`latitude`, `longitude`),
  KEY `idx_locais_academia` (`academia_id`)
);
