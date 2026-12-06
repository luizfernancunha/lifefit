import type { Usuario } from './auth'
import { api } from './client'

export const trocarNome = (nome: string) => api<Usuario>('/api/conta/nome', { method: 'PUT', body: { nome } })

/** Troca a senha. Na conta criada pelo Google sem senha, cria a primeira (`senhaAtual` é ignorada). */
export const trocarSenha = (senhaAtual: string, novaSenha: string) =>
  api<Usuario>('/api/conta/senha', { method: 'PUT', body: { senhaAtual, novaSenha } })

/** Desliga o Google: depois disso só entra com email e senha. Só para quem tem senha. */
export const desligarGoogle = () => api<Usuario>('/api/conta/google/desligar', { method: 'POST' })

/** Aceite dos termos em vigor por quem já tinha conta. `dadosDeSaude` só conta para aluno. */
export const aceitarTermos = (dadosDeSaude: boolean) =>
  api<Usuario>('/api/conta/aceite', { method: 'POST', body: { termos: true, dadosDeSaude } })

/** A cópia de tudo o que o app guarda de quem está logado (LGPD), para salvar num arquivo. */
export const exportarDados = () => api<Record<string, unknown>>('/api/conta/exportar')

/** Apaga a conta e tudo o que é dela. O servidor encerra a sessão (e as dos outros aparelhos). */
export const apagarConta = (confirmacao: { senha: string } | { email: string }) =>
  api<void>('/api/conta/apagar', { method: 'POST', body: confirmacao })

export function trocarFoto(arquivo: File) {
  const dados = new FormData()
  dados.append('foto', arquivo)
  return api<Usuario>('/api/conta/foto', { method: 'POST', body: dados })
}
