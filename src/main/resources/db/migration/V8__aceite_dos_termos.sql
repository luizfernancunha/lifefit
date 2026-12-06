-- Aceite dos Termos de uso e da Politica de privacidade (LGPD), desde 17/11/2026.
-- termos_versao: a versao aceita (Usuario.VERSAO_DOS_TERMOS). Quem tem outra, ou nenhuma, aceita de novo ao entrar.
-- termos_aceitos_em: quando aceitou essa versao.
-- dados_saude_aceitos_em: quando o aluno autorizou o uso dos dados de saude (peso, medidas, treino, alimentacao).
--   Nulo para profissional, que nao informa dados de saude.
-- As contas que ja existiam ficam sem aceite e veem a tela de aceite no proximo acesso.
ALTER TABLE `usuarios`
  ADD COLUMN `termos_versao` varchar(20) DEFAULT NULL,
  ADD COLUMN `termos_aceitos_em` datetime(6) DEFAULT NULL,
  ADD COLUMN `dados_saude_aceitos_em` datetime(6) DEFAULT NULL;
