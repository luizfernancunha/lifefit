// Os movimentos de cada exercício do catálogo, pelo nome (o mesmo do ExercicioDataLoader, sem diferença de
// maiúsculas). Exercício novo no catálogo: acrescente aqui o movimento dele; sem movimento, a tela mostra o aparelho.
import type { Movimento } from './movimento'
import { ABDOMEN } from './abdomen'
import { BICEPS, TRICEPS } from './bracos'
import { CARDIO } from './cardio'
import { COSTAS } from './costas'
import { PEITO } from './peito'
import { OMBROS } from './ombros'
import { PERNAS } from './pernas'

export const GRUPOS: Record<string, Record<string, Movimento>> = { Peito: PEITO, Costas: COSTAS, Pernas: PERNAS, Ombros: OMBROS, 'Bíceps': BICEPS, 'Tríceps': TRICEPS, 'Abdômen': ABDOMEN, Cardio: CARDIO }

const TODOS = new Map<string, Movimento>()
for (const grupo of Object.values(GRUPOS)) {
  for (const [nome, movimento] of Object.entries(grupo)) TODOS.set(nome.toLowerCase(), movimento)
}

export const movimentoDe = (nome: string): Movimento | undefined => TODOS.get(nome.trim().toLowerCase())
