import { api } from './client'

let ativo: Promise<boolean> | null = null

/**
 * Se o site manda emails ("Esqueci minha senha", a confirmação do email): o servidor só liga com o serviço de email
 * configurado. Perguntado uma vez por visita; se a pergunta falhar, responde que não e pergunta de novo na próxima.
 */
export function emailAtivo(): Promise<boolean> {
  ativo ??= api<{ ativo: boolean }>('/api/auth/email')
    .then((resposta) => resposta.ativo)
    .catch(() => {
      ativo = null
      return false
    })
  return ativo
}

/** "Esqueci minha senha": a resposta é sempre a mesma, exista a conta ou não. */
export const pedirSenhaNova = (email: string) =>
  api<{ mensagem: string }>('/api/auth/senha/esqueci', { method: 'POST', body: { email } })

/** Cria a senha nova com o código do link. Devolve o email da conta. Link vencido ou já usado: ApiError 410. */
export const criarSenhaNova = (codigo: string, senha: string) =>
  api<{ email: string }>('/api/auth/senha/nova', { method: 'POST', body: { codigo, senha } })

/** Confirma o email com o código do link (não precisa estar logado). Link vencido ou substituído: ApiError 410. */
export const confirmarEmail = (codigo: string) =>
  api<{ email: string }>('/api/auth/email/confirmar', { method: 'POST', body: { codigo } })

/** Manda de novo o link de confirmação para o email da conta logada. */
export const reenviarConfirmacao = () => api<{ mensagem: string }>('/api/conta/email/reenviar', { method: 'POST' })
