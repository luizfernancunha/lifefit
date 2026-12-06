import { api } from './client'
import type { Nivel, Objetivo } from './diario'

/** Um registro de evolução. `data` vem como "2026-11-13"; medidas em cm, opcionais. */
export type Medida = {
  id: number
  data: string
  peso: number
  cintura: number | null
  quadril: number | null
  braco: number | null
  coxa: number | null
}

export type NovaMedida = Omit<Medida, 'id'>

// Aluno
export const minhaEvolucao = () => api<Medida[]>('/api/evolucao')
export const registrarMedida = (medida: NovaMedida) =>
  api<Medida[]>('/api/evolucao', { method: 'POST', body: medida })
export const apagarMedida = (id: number) => api<Medida[]>(`/api/evolucao/${id}`, { method: 'DELETE' })

/** O que o profissional vê de "Meus dados" do aluno; null no que ele não preencheu. Sem o sexo. */
export type DadosDoAluno = {
  idade: number | null
  alturaCm: number | null
  peso: number | null
  nivelAtividade: Nivel | null
  objetivo: Objetivo | null
}

// Treinador e nutricionista
export const evolucaoDoAluno = (alunoId: number) => api<Medida[]>(`/api/alunos/${alunoId}/evolucao`)
export const dadosDoAluno = (alunoId: number) => api<DadosDoAluno>(`/api/alunos/${alunoId}/dados`)
