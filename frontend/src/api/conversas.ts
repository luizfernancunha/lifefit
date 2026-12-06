import type { Tipo } from './auth'
import { api } from './client'

export type Contato = { id: number; nome: string; tipo: Tipo; foto: string | null }

export type Mensagem = {
  id: number
  /** Nulo quando quem enviou apagou para todos. */
  texto: string | null
  enviadaEm: string
  minha: boolean
  editada: boolean
  apagada: boolean
  /** A última edição ou exclusão. */
  alteradaEm: string | null
  /** Quanto falta, em segundos, para acabar o prazo de editar e o de apagar para todos (0: não dá mais). */
  segundosParaEditar: number
  segundosParaApagar: number
}

/** Os prazos da conversa, em segundos, para os avisos da tela. */
export type Prazos = { editarEmSegundos: number; apagarEmSegundos: number }

export type Conversa = { contato: Contato; ultima: Mensagem | null; naoLidas: number }

/** O aviso que fica no lugar de uma mensagem apagada para todos. */
export const textoDeApagada = (minha: boolean) => (minha ? 'Você apagou esta mensagem' : 'Mensagem apagada')

/** Com quem posso conversar: quem tem acompanhamento aguardando pagamento ou ativo comigo. */
export const listarConversas = () => api<Conversa[]>('/api/conversas')

/**
 * Sem `novas`, as 100 últimas. Com `novas`, só o que mudou: as que chegaram depois do id `depois` e,
 * com `alteradas`, as já mostradas que foram editadas ou apagadas depois desse momento.
 */
export function abrirConversa(contatoId: number, novas?: { depois: number; alteradas: string | null }) {
  const busca = new URLSearchParams()
  if (novas) {
    busca.set('depois', String(novas.depois))
    if (novas.alteradas) busca.set('alteradas', novas.alteradas)
  }
  const consulta = busca.toString()
  return api<{ contato: Contato; mensagens: Mensagem[]; prazos: Prazos }>(
    `/api/conversas/${contatoId}${consulta ? `?${consulta}` : ''}`,
  )
}

export const enviarMensagem = (contatoId: number, texto: string) =>
  api<Mensagem>(`/api/conversas/${contatoId}`, { method: 'POST', body: { texto } })

export const editarMensagem = (contatoId: number, mensagemId: number, texto: string) =>
  api<Mensagem>(`/api/conversas/${contatoId}/mensagens/${mensagemId}`, { method: 'PUT', body: { texto } })

/** Some para os dois lados; volta a mensagem com o aviso no lugar do texto. */
export const apagarParaTodos = (contatoId: number, mensagemId: number) =>
  api<Mensagem>(`/api/conversas/${contatoId}/mensagens/${mensagemId}?para=todos`, { method: 'DELETE' })

/** Some só da minha tela. */
export const apagarParaMim = (contatoId: number, mensagemId: number) =>
  api<void>(`/api/conversas/${contatoId}/mensagens/${mensagemId}?para=mim`, { method: 'DELETE' })
