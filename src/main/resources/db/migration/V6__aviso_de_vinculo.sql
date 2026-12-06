-- Aviso ao aluno quando o profissional recusa o pedido ou encerra o acompanhamento.
-- encerrado_por: 'ALUNO' ou 'PROFISSIONAL'; nulo nos vínculos encerrados antes desta versão (não se sabe quem foi).
-- aviso_visto_em: quando o aluno dispensou o aviso no Início.
ALTER TABLE `vinculos`
  ADD COLUMN `encerrado_por` varchar(20) DEFAULT NULL,
  ADD COLUMN `aviso_visto_em` datetime(6) DEFAULT NULL;
