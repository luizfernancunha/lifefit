-- Mensalidades seguintes (20/11/2026). Antes o mes pago era sempre 30 dias depois da primeira confirmacao
-- (pago_em). Agora fica gravado ate quando o pagamento vale: cada mensalidade registrada soma 30 dias.
-- pago_em passa a ser o dia da ultima mensalidade registrada.
ALTER TABLE `vinculos`
  ADD COLUMN `pago_ate` datetime(6) DEFAULT NULL;

UPDATE `vinculos`
   SET `pago_ate` = DATE_ADD(`pago_em`, INTERVAL 30 DAY)
 WHERE `pago_em` IS NOT NULL;
