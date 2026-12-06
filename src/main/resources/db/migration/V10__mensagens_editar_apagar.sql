-- Conversas: editar e apagar mensagens (20/11/2026).

-- editada_em: a ultima vez que quem enviou trocou o texto.
-- apagada_em: quem enviou apagou para todos. O texto sai do banco (fica nulo) e os dois lados veem so o aviso.
-- alterada_em: a ultima edicao ou exclusao. A tela com a conversa aberta busca o que mudou desde a ultima vez.
-- oculta_remetente / oculta_destinatario: "apagar para mim". A mensagem some so para quem apagou.
-- O texto continua na coluna mensagens.mensagem, agora cifrado (service/CifraDeMensagens); as antigas sao
-- cifradas na subida (config/MensagensCifradasLoader).
ALTER TABLE `mensagens`
  ADD COLUMN `editada_em` datetime(6) DEFAULT NULL,
  ADD COLUMN `apagada_em` datetime(6) DEFAULT NULL,
  ADD COLUMN `alterada_em` datetime(6) DEFAULT NULL,
  ADD COLUMN `oculta_remetente` bit(1) NOT NULL DEFAULT b'0',
  ADD COLUMN `oculta_destinatario` bit(1) NOT NULL DEFAULT b'0';
