-- O aparelho de cada exercicio do catalogo (24/11/2026), para a tela mostrar o desenho dele.
-- Preenchido pelo ExercicioDataLoader na subida, pelo nome do exercicio. Nulo: sem desenho.
ALTER TABLE exercicios
  ADD COLUMN aparelho varchar(30) DEFAULT NULL;
