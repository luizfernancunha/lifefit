-- Dia em que o profissional confirmou a primeira mensalidade. O mês pago vai até 30 dias depois,
-- e até lá o profissional não pode encerrar o acompanhamento.
ALTER TABLE `vinculos`
  ADD COLUMN `pago_em` datetime(6) DEFAULT NULL;

-- Nos vínculos já ativos, a última mudança foi a confirmação do pagamento.
-- Os vindos do front antigo (sem mensalidade) nunca tiveram pagamento e ficam sem data.
UPDATE `vinculos`
   SET `pago_em` = `atualizado_em`
 WHERE `status` = 'ATIVO' AND `preco_mensal` IS NOT NULL;
