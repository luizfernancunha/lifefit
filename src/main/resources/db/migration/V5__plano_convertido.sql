-- O treino do front antigo vira a ficha "Treino A" uma vez so (15/11/2026).
-- O PlanoLegadoLoader convertia de novo sempre que o aluno ficava sem ficha com o treinador,
-- entao a ficha que o treinador apagava voltava na subida seguinte. Agora o plano guarda quando virou ficha.
ALTER TABLE planos ADD COLUMN convertido_em datetime(6) DEFAULT NULL;

-- Conta como ja convertido o plano cujo aluno tem ficha com esse treinador: ou ele ja virou ficha,
-- ou o treinador montou fichas novas. Nos dois casos o loader nao o converteria.
UPDATE planos p SET convertido_em = NOW(6)
WHERE EXISTS (SELECT 1 FROM fichas f WHERE f.aluno_id = p.aluno_id AND f.treinador_id = p.profissional_id);
