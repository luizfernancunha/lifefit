import type { Tipo, Usuario } from './auth'
import { api } from './client'

/** Endereço que leva à tela do Google. Não é chamada da API: o navegador vai até lá e volta para o site. */
export const ENDERECO_DO_GOOGLE = '/oauth2/authorization/google'

/** Se o botão do Google aparece (o servidor tem as credenciais). */
export async function googleAtivo() {
  return (await api<{ ativo: boolean }>('/api/auth/google')).ativo
}

/** A identidade que voltou do Google e espera a pessoa terminar. `ligar`: já existe conta com esse email. */
export type GooglePendente = { email: string; nome: string; ligar: boolean }

export async function buscarGooglePendente(): Promise<GooglePendente | null> {
  return (await api<GooglePendente | undefined>('/api/auth/google/pendente')) ?? null
}

export type CadastroComGoogle = {
  nome: string
  tipo: Tipo
  registroProfissional: string | null
  aceitaTermos: boolean
  aceitaDadosDeSaude: boolean
}

export const cadastrarComGoogle = (dados: CadastroComGoogle) =>
  api<Usuario>('/api/auth/google/cadastro', { method: 'POST', body: dados })

export const ligarGoogle = (senha: string) => api<Usuario>('/api/auth/google/ligar', { method: 'POST', body: { senha } })

export const cancelarGoogle = () => api<void>('/api/auth/google/cancelar', { method: 'POST' })
