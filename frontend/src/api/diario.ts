import type { Valores } from './alimentos'
import { api } from './client'
import type { RefeicaoDoPlano } from './dieta'

/** De onde vem a meta: do nutricionista, do cálculo do app, ou não há (faltam dados do aluno). */
export type Origem = 'NUTRICIONISTA' | 'CALCULADA' | 'SEM_DADOS'

export type Meta = {
  kcal: number | null
  proteina: number | null
  carboidrato: number | null
  gordura: number | null
  aguaMl: number | null
  origem: Origem
  definidaPor: string | null
}

export type ItemDoDia = Valores & { id: number; alimentoId: number | null; nome: string; gramas: number }

/** `plano` é a refeição do plano com o mesmo nome, se houver. */
export type RefeicaoDoDia = {
  nome: string
  horario: string | null
  plano: RefeicaoDoPlano | null
  itens: ItemDoDia[]
  kcal: number
}

export type Dia = {
  data: string
  editavel: boolean
  meta: Meta
  refeicoes: RefeicaoDoDia[]
  totais: Valores
  aguaMl: number
}

export type Nivel = 'SEDENTARIO' | 'LEVE' | 'MODERADO' | 'INTENSO' | 'MUITO_INTENSO'
export type Objetivo = 'PERDER' | 'MANTER' | 'GANHAR'

export type Perfil = {
  sexo: 'M' | 'F' | null
  idade: number | null
  alturaCm: number | null
  peso: number | null
  nivelAtividade: Nivel | null
  objetivo: Objetivo | null
}

export type MetaPropria = { kcal: number; proteina: number; carboidrato: number; gordura: number; aguaMl: number }

/** O que o nutricionista vê: a meta em vigor, a que o app calcularia e os dados do aluno. */
export type Metas = { atual: Meta; calculada: MetaPropria | null; perfil: Perfil }

export const NIVEIS: Record<Nivel, string> = {
  SEDENTARIO: 'Sedentário: quase não se exercita',
  LEVE: 'Leve: exercício 1 a 3 vezes por semana',
  MODERADO: 'Moderado: 3 a 5 vezes por semana',
  INTENSO: 'Intenso: 6 ou 7 vezes por semana',
  MUITO_INTENSO: 'Muito intenso: treino pesado todo dia ou trabalho físico',
}

export const OBJETIVOS: Record<Objetivo, string> = {
  PERDER: 'Perder peso',
  MANTER: 'Manter o peso',
  GANHAR: 'Ganhar massa',
}

/**
 * Avisos de mudança no diário do aluno, para as partes da tela que mostram o mesmo dia ficarem iguais (a água do
 * painel, a Dieta, o Início). Cada gravação avisa com o dia que o servidor devolveu; `null` quer dizer "busque de
 * novo" (a meta pode ter mudado em "Meus dados").
 */
type OuvinteDoDia = (dia: Dia | null) => void
const ouvintes = new Set<OuvinteDoDia>()

/** Passa a ouvir as mudanças; devolve a função que para de ouvir (para o retorno de um useEffect). */
export function ouvirDia(ouvinte: OuvinteDoDia) {
  ouvintes.add(ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
  }
}

function avisar<T>(resposta: T, dia: Dia | null) {
  for (const ouvinte of ouvintes) ouvinte(dia)
  return resposta
}

const avisarDia = (dia: Dia) => avisar(dia, dia)

// Aluno
export const meuDia = (data: string) => api<Dia>(`/api/diario?data=${data}`)
export const registrar = (dados: { data: string; refeicao: string; alimentoId: number; gramas: number }) =>
  api<Dia>('/api/diario', { method: 'POST', body: dados }).then(avisarDia)
export const registrarDoPlano = (dados: { data: string; refeicao: string }) =>
  api<Dia>('/api/diario/plano', { method: 'POST', body: dados }).then(avisarDia)
export const apagarRegistro = (id: number) => api<Dia>(`/api/diario/${id}`, { method: 'DELETE' }).then(avisarDia)
export const definirAgua = (dados: { data: string; ml: number }) =>
  api<Dia>('/api/diario/agua', { method: 'PUT', body: dados }).then(avisarDia)
export const meuPerfil = () => api<Perfil>('/api/dieta/perfil')
export const salvarPerfil = (perfil: Perfil) =>
  api<Perfil>('/api/dieta/perfil', { method: 'PUT', body: perfil }).then((salvo) => avisar(salvo, null))

// Nutricionista
export const diaDoAluno = (alunoId: number, data: string) => api<Dia>(`/api/alunos/${alunoId}/diario?data=${data}`)
export const metasDoAluno = (alunoId: number) => api<Metas>(`/api/alunos/${alunoId}/metas`)
export const definirMetas = (alunoId: number, meta: MetaPropria) =>
  api<Metas>(`/api/alunos/${alunoId}/metas`, { method: 'PUT', body: meta })
export const voltarMetaCalculada = (alunoId: number) =>
  api<Metas>(`/api/alunos/${alunoId}/metas`, { method: 'DELETE' })
