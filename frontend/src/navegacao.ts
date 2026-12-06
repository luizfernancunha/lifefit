import type { Tipo } from './api/auth'

/* Quais seções cada papel enxerga depois de entrar, e qual delas é a primeira. */

/** Desenhos de `components/IconeDaSecao.tsx`. */
export type IconeDaSecao = 'inicio' | 'treino' | 'dieta' | 'evolucao' | 'conversas' | 'pessoas' | 'aprovacoes'

export type ItemDeNavegacao = { rotulo: string; para: string; icone: IconeDaSecao }

const ALUNO: ItemDeNavegacao[] = [
  { rotulo: 'Início', para: '/inicio', icone: 'inicio' },
  { rotulo: 'Treino', para: '/treino', icone: 'treino' },
  { rotulo: 'Dieta', para: '/dieta', icone: 'dieta' },
  { rotulo: 'Evolução', para: '/evolucao', icone: 'evolucao' },
  { rotulo: 'Conversas', para: '/conversas', icone: 'conversas' },
  { rotulo: 'Profissionais', para: '/profissionais', icone: 'pessoas' },
]

/** Treinador e nutricionista têm a mesma navegação; o que muda é o conteúdo de cada aluno. */
const PROFISSIONAL: ItemDeNavegacao[] = [
  { rotulo: 'Alunos', para: '/alunos', icone: 'pessoas' },
  { rotulo: 'Conversas', para: '/conversas', icone: 'conversas' },
]

const APROVACOES: ItemDeNavegacao = { rotulo: 'Aprovações', para: '/aprovacoes', icone: 'aprovacoes' }

/** Admin vê também a fila de aprovação de profissionais. */
export const itensDe = (tipo: Tipo, admin = false) => {
  const itens = tipo === 'aluno' ? ALUNO : PROFISSIONAL
  return admin ? [...itens, APROVACOES] : itens
}

/** Primeira tela de cada papel depois do login. */
export const casaDe = (tipo: Tipo) => (tipo === 'aluno' ? '/inicio' : '/alunos')

export const NOME_DO_PAPEL: Record<Tipo, string> = {
  aluno: 'Aluno',
  treinador: 'Treinador',
  nutricionista: 'Nutricionista',
}

/** "Marina Duarte" vira "MD". */
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes[partes.length - 1][0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}
