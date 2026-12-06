import { api } from './client'

/** Contato da equipe do Life Fit, vindo da configuração do servidor. null = não configurado. */
export type Contato = {
  email: string | null
  /** Só dígitos, com o código do país (ex.: 5511999998888). */
  whatsapp: string | null
}

/** Exige login. */
export function buscarContato() {
  return api<Contato>('/api/contato')
}
