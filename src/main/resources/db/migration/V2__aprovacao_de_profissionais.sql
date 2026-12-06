-- Aprovacao de profissionais (14/11/2026): CREF/CRN, situacao do cadastro e quem e admin.
ALTER TABLE usuarios
  ADD COLUMN registro_profissional varchar(255) DEFAULT NULL,
  ADD COLUMN aprovacao varchar(255) DEFAULT NULL,
  ADD COLUMN admin bit(1) DEFAULT NULL;

-- Profissionais que ja existiam continuam aparecendo (o AprovacaoLoader faz o mesmo na subida).
UPDATE usuarios SET aprovacao = 'APROVADO' WHERE tipo IN ('treinador', 'nutricionista') AND aprovacao IS NULL;
