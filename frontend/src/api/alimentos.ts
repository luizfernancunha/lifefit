import { api } from './client'

/** Calorias e macronutrientes de uma porção (ou de 100 g, num alimento da tabela). */
export type Valores = { kcal: number; proteina: number; carboidrato: number; gordura: number }

/** Alimento da Tabela TACO. Os valores são por 100 g. */
export type Alimento = Valores & { id: number; nome: string; grupo: string | null; fibra: number | null }

export const buscarAlimentos = (busca: string) => api<Alimento[]>(`/api/alimentos?busca=${encodeURIComponent(busca)}`)

/** Aluno: os últimos alimentos que registrou. Profissional recebe lista vazia. */
export const alimentosRecentes = () => api<Alimento[]>('/api/alimentos/recentes')

export function porcao(alimento: Valores, gramas: number): Valores {
  const fator = gramas / 100
  return {
    kcal: alimento.kcal * fator,
    proteina: alimento.proteina * fator,
    carboidrato: alimento.carboidrato * fator,
    gordura: alimento.gordura * fator,
  }
}

export function somar(lista: Valores[]): Valores {
  return lista.reduce(
    (soma, v) => ({
      kcal: soma.kcal + v.kcal,
      proteina: soma.proteina + v.proteina,
      carboidrato: soma.carboidrato + v.carboidrato,
      gordura: soma.gordura + v.gordura,
    }),
    { kcal: 0, proteina: 0, carboidrato: 0, gordura: 0 },
  )
}

export const FONTE_TACO =
  'Valores da Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição, NEPA/UNICAMP, 2011.'
