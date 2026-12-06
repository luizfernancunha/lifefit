import type { Valores } from './alimentos'
import { api } from './client'

/** Um alimento do plano, com a quantidade e os valores dessa quantidade; `por100`, os valores em 100 g. */
export type ItemDoPlano = Valores & { alimentoId: number; nome: string; gramas: number; por100: Valores }

/** Uma refeição do plano alimentar. `observacao` é texto livre do nutricionista. */
export type RefeicaoDoPlano = Valores & {
  nome: string
  horario: string | null
  observacao: string | null
  alimentos: ItemDoPlano[]
}

export type RefeicaoParaSalvar = {
  nome: string
  horario: string | null
  observacao: string | null
  alimentos: { alimentoId: number; gramas: number }[]
}

/** Aluno: as refeições do próprio plano. */
export const minhaDieta = () => api<RefeicaoDoPlano[]>('/api/dieta')

// Nutricionista
export const dietaDoAluno = (alunoId: number) => api<RefeicaoDoPlano[]>(`/api/alunos/${alunoId}/dieta`)
export const salvarDieta = (alunoId: number, refeicoes: RefeicaoParaSalvar[]) =>
  api<RefeicaoDoPlano[]>(`/api/alunos/${alunoId}/dieta`, { method: 'PUT', body: { refeicoes } })
