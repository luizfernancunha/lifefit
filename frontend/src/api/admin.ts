import type { Tipo } from './auth'
import { api } from './client'

export type Situacao = 'PENDENTE' | 'APROVADO' | 'RECUSADO'

export type ProfissionalParaAprovar = {
  id: number
  nome: string
  email: string
  tipo: Exclude<Tipo, 'aluno'>
  registroProfissional: string | null
  aprovacao: Situacao
  /** Provou que o email é dela (link do email ou Google). */
  emailConfirmado: boolean
}

/** Acompanhamento ativo no mês pago: só o que a equipe precisa para achá-lo e liberar o encerramento. */
export type AcompanhamentoNoMesPago = {
  id: number
  aluno: string
  profissional: string
  tipoProfissional: Exclude<Tipo, 'aluno'>
  pagoAte: string
  encerramentoLiberadoEm: string | null
}

export const listarParaAprovar = (situacao: Situacao) =>
  api<ProfissionalParaAprovar[]>(`/api/admin/profissionais?situacao=${situacao}`)
export const aprovarProfissional = (id: number) =>
  api<ProfissionalParaAprovar>(`/api/admin/profissionais/${id}/aprovar`, { method: 'POST' })
export const recusarProfissional = (id: number) =>
  api<ProfissionalParaAprovar>(`/api/admin/profissionais/${id}/recusar`, { method: 'POST' })

export const listarNoMesPago = () => api<AcompanhamentoNoMesPago[]>('/api/admin/acompanhamentos')
export const liberarEncerramento = (id: number) =>
  api<AcompanhamentoNoMesPago>(`/api/admin/acompanhamentos/${id}/liberar-encerramento`, { method: 'POST' })
export const retirarLiberacao = (id: number) =>
  api<AcompanhamentoNoMesPago>(`/api/admin/acompanhamentos/${id}/retirar-liberacao`, { method: 'POST' })

/** Um aviso da equipe por email a todas as contas. `recusados`: endereços que o serviço de email recusou de vez. */
export type AvisoPorEmail = {
  id: number
  assunto: string
  criadoEm: string
  total: number
  enviados: number
  recusados: number
  concluidoEm: string | null
  paradoEm: string | null
}

/** `porDia`: quantos avisos cabem por dia no limite de emails; `contas`: quantas receberiam um aviso criado agora. */
export type SituacaoDosAvisos = {
  emailLigado: boolean
  porDia: number
  contas: number
  avisos: AvisoPorEmail[]
}

export type NovoAviso = { assunto: string; texto: string }

export const situacaoDosAvisos = () => api<SituacaoDosAvisos>('/api/admin/avisos')
export const mandarTesteDoAviso = (aviso: NovoAviso) =>
  api<{ mensagem: string }>('/api/admin/avisos/teste', { method: 'POST', body: aviso })
export const criarAviso = (aviso: NovoAviso) => api<AvisoPorEmail>('/api/admin/avisos', { method: 'POST', body: aviso })
export const pararAviso = (id: number) => api<AvisoPorEmail>(`/api/admin/avisos/${id}/parar`, { method: 'POST' })
