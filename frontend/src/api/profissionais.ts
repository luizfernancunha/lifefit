import { api } from './client'
import type { LocalDeAtendimento } from './lugares'

/** O que qualquer pessoa pode ver de um profissional. */
export type Profissional = {
  id: number
  nome: string
  tipo: 'treinador' | 'nutricionista'
  /** Caminho da foto de perfil (ex.: /uploads/perfil_1.png) ou null. */
  foto: string | null
  especialidade: string | null
  bio: string | null
  /** Mensalidade em reais. null = ainda não definiu e não recebe pedidos. */
  precoMensal: number | null
  /** Onde atende presencialmente; vazio = só online. Vem na lista e no perfil públicos. */
  locais: LocalDeAtendimento[]
}

export type PerfilProfissional = Pick<Profissional, 'especialidade' | 'bio' | 'precoMensal'>

/** Treinadores e nutricionistas cadastrados, em ordem de nome. Não exige login. */
export function listarProfissionais() {
  return api<Profissional[]>('/api/profissionais')
}

export function buscarProfissional(id: number) {
  return api<Profissional>(`/api/profissionais/${id}`)
}

/** O perfil público do próprio profissional logado. Funciona também enquanto o cadastro está em análise. */
export function buscarMeuPerfilProfissional() {
  return api<Profissional>('/api/perfil-profissional')
}

/** O profissional logado salva o próprio perfil público. */
export function salvarPerfilProfissional(perfil: PerfilProfissional) {
  return api<Profissional>('/api/perfil-profissional', { method: 'PUT', body: perfil })
}
