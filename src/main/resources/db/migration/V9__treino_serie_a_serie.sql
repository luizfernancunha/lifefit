-- Treino montado serie a serie, fichas do proprio aluno e o gerador de treino do app (20/11/2026).

-- 1. fichas.origem: quem montou a ficha.
--    TREINADOR: o treinador do aluno. ALUNO: o proprio aluno. APP: o gerador de treino do app, por regras fixas.
--    As fichas que ja existiam foram todas montadas por treinador.
ALTER TABLE `fichas`
  ADD COLUMN `origem` varchar(20) NOT NULL DEFAULT 'TREINADOR';

-- 2. ficha_exercicios: descanso entre as series (em segundos) e uma observacao livre do exercicio.
ALTER TABLE `ficha_exercicios`
  ADD COLUMN `descanso_seg` int NOT NULL DEFAULT 90,
  ADD COLUMN `observacao` varchar(200) DEFAULT NULL;

-- 3. ficha_series: cada serie prevista de um exercicio da ficha, na ordem (numero 1, 2, 3...).
--    tipo: NORMAL, AQUECIMENTO, FALHA (ate a falha) ou DROP (drop-set).
--    repeticoes: repeticoes; nos exercicios de tempo (exercicios.medida = TEMPO), segundos.
--    carga: em kg; 0 quando nao ha carga sugerida.
CREATE TABLE `ficha_series` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `ficha_exercicio_id` bigint NOT NULL,
  `numero` int NOT NULL,
  `tipo` varchar(20) NOT NULL DEFAULT 'NORMAL',
  `repeticoes` int NOT NULL,
  `carga` double NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_ficha_series_exercicio` (`ficha_exercicio_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- As fichas que ja existiam guardavam "N series de R repeticoes com C kg": viram N series normais iguais.
INSERT INTO `ficha_series` (`ficha_exercicio_id`, `numero`, `tipo`, `repeticoes`, `carga`)
WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20)
SELECT fe.`id`, n.i, 'NORMAL', GREATEST(COALESCE(fe.`repeticoes`, 10), 1), GREATEST(COALESCE(fe.`carga`, 0), 0)
FROM `ficha_exercicios` fe
JOIN n ON n.i <= LEAST(GREATEST(COALESCE(fe.`series`, 3), 1), 20);

ALTER TABLE `ficha_exercicios`
  DROP COLUMN `series`,
  DROP COLUMN `repeticoes`,
  DROP COLUMN `carga`;

-- 4. series_realizadas: o tipo da serie feita (copiado da ficha na hora do registro).
--    Uma linha por serie de cada exercicio no treino: o aluno marca e desmarca a serie de numero N.
ALTER TABLE `series_realizadas`
  ADD COLUMN `tipo` varchar(20) NOT NULL DEFAULT 'NORMAL',
  ADD UNIQUE KEY `uk_serie_do_treino` (`treino_id`, `exercicio_id`, `numero`);

-- 5. exercicios.medida: REPETICOES ou TEMPO. Nos de tempo (prancha e cardio), as repeticoes guardam segundos.
ALTER TABLE `exercicios`
  ADD COLUMN `medida` varchar(20) NOT NULL DEFAULT 'REPETICOES';

UPDATE `exercicios` SET `medida` = 'TEMPO'
WHERE `nome` IN ('Prancha', 'Prancha lateral', 'Esteira', 'Bicicleta ergométrica', 'Elíptico', 'Remo ergométrico',
                 'Pular corda', 'HIIT', 'Corrida estacionária', 'Escada (stair mill)');

-- 6. usuarios: as respostas do aluno no gerador de treino, para a tela abrir preenchida na proxima vez.
--    treino_experiencia: INICIANTE, INTERMEDIARIO ou AVANCADO. treino_local: ACADEMIA, CASA_HALTERES ou CASA.
ALTER TABLE `usuarios`
  ADD COLUMN `treino_dias` int DEFAULT NULL,
  ADD COLUMN `treino_experiencia` varchar(20) DEFAULT NULL,
  ADD COLUMN `treino_local` varchar(20) DEFAULT NULL,
  ADD COLUMN `treino_minutos` int DEFAULT NULL;
