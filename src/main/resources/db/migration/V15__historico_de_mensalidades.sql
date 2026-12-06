-- Historico das mensalidades (24/11/2026). Antes so ficava a ultima (vinculos.pago_em e pago_ate), e um registro
-- errado nao tinha volta. Agora cada confirmacao do profissional (a primeira, que ativa o acompanhamento, e as
-- seguintes) vira uma linha, com o mes pago de antes, para poder ser desfeita (service/Mensalidades). Desfeita, a
-- linha fica, marcada em desfeita_em: as duas partes veem o que aconteceu. Pagamentos de antes desta versao nao
-- entram aqui (so ha o que sobrou em vinculos).
CREATE TABLE `mensalidades` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `vinculo_id` bigint NOT NULL,
  `aluno_id` bigint NOT NULL,
  `profissional_id` bigint NOT NULL,
  `valor` decimal(10,2) DEFAULT NULL,
  `primeira` bit(1) NOT NULL,
  `registrada_em` datetime(6) NOT NULL,
  `pago_em_antes` datetime(6) DEFAULT NULL,
  `pago_ate_antes` datetime(6) DEFAULT NULL,
  `pago_ate` datetime(6) NOT NULL,
  `desfeita_em` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mensalidades_vinculo` (`vinculo_id`),
  KEY `idx_mensalidades_aluno` (`aluno_id`),
  KEY `idx_mensalidades_profissional` (`profissional_id`)
);

-- Liberacao da equipe (24/11/2026): com ela, o profissional pode encerrar antes do fim do mes pago. Uma nova
-- mensalidade registrada tira a liberacao.
ALTER TABLE `vinculos`
  ADD COLUMN `encerramento_liberado_em` datetime(6) DEFAULT NULL;
