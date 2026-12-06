import { api } from './client'
import type { Profissional } from './profissionais'

export type StatusDoVinculo = 'PENDENTE' | 'AGUARDANDO_PAGAMENTO' | 'ATIVO' | 'RECUSADO' | 'ENCERRADO'

/** Uma mensalidade confirmada pelo profissional. Desfeita, continua no histórico, com `desfeitaEm`. */
export type Mensalidade = {
  id: number
  /** A mensalidade combinada, copiada na hora. null nos vínculos vindos do front antigo. */
  valor: number | null
  /** A que ativou o acompanhamento: desfeita, ele volta a aguardar pagamento. */
  primeira: boolean
  registradaEm: string
  /** Até quando o pago ia antes desta mensalidade (null na primeira) e até quando passou a ir. */
  pagoAteAntes: string | null
  pagoAte: string
  desfeitaEm: string | null
  /** Só a última que ainda vale, dentro do prazo, que acaba em `desfazerAte`. Quem desfaz é o profissional. */
  podeDesfazer: boolean
  desfazerAte: string | null
}

/** Um acompanhamento, visto pelo aluno ou pelo profissional. */
export type Vinculo = {
  id: number
  status: StatusDoVinculo
  /** Mensalidade combinada no pedido. null nos vínculos vindos do front antigo. */
  precoMensal: number | null
  criadoEm: string
  /** Quando o status mudou pela última vez. */
  atualizadoEm: string | null
  /** Quem encerrou. null se não foi encerrado ou se foi antes de isso ser gravado. */
  encerradoPor: 'ALUNO' | 'PROFISSIONAL' | null
  /** Se o aluno já dispensou o aviso de recusa ou de encerramento. */
  avisoVisto: boolean
  /** Quando o profissional registrou a última mensalidade, e até quando o pago vale. null sem pagamento. */
  pagoEm: string | null
  pagoAte: string | null
  /** false enquanto o mês pago de um acompanhamento ativo não acaba: até lá só o aluno encerra (ou a equipe libera). */
  profissionalPodeEncerrar: boolean
  /** Se a equipe liberou o profissional para encerrar antes do fim do mês pago, que ainda não acabou. */
  encerramentoLiberado: boolean
  /** Se o profissional já pode registrar mais uma mensalidade (no máximo um mês adiantado). */
  podeRegistrarMensalidade: boolean
  /** Da mais nova para a mais antiga, com as desfeitas. */
  mensalidades: Mensalidade[]
  profissional: Profissional
  aluno: { id: number; nome: string; foto: string | null }
}

/** Status em que o vínculo ainda está valendo ou em andamento. */
export const EM_ABERTO: StatusDoVinculo[] = ['PENDENTE', 'AGUARDANDO_PAGAMENTO', 'ATIVO']

/** Se o acompanhamento está ativo e o mês pago ainda não acabou. */
export function noMesPago(vinculo: Vinculo) {
  return vinculo.status === 'ATIVO' && vinculo.pagoAte !== null && new Date(vinculo.pagoAte).getTime() > Date.now()
}

export const listarVinculos = () => api<Vinculo[]>('/api/vinculos')

export const pedirAcompanhamento = (profissionalId: number) =>
  api<Vinculo>('/api/vinculos', { method: 'POST', body: { profissionalId } })

export const aceitarPedido = (id: number) => api<Vinculo>(`/api/vinculos/${id}/aceitar`, { method: 'POST' })
export const recusarPedido = (id: number) => api<Vinculo>(`/api/vinculos/${id}/recusar`, { method: 'POST' })
/** Provisório: o profissional declara que recebeu a mensalidade por fora, e o vínculo fica ativo. */
export const confirmarPagamento = (id: number) =>
  api<Vinculo>(`/api/vinculos/${id}/confirmar-pagamento`, { method: 'POST' })
/** Provisório: o profissional declara que recebeu mais uma mensalidade; o mês pago ganha 30 dias. */
export const registrarMensalidade = (id: number) =>
  api<Vinculo>(`/api/vinculos/${id}/registrar-mensalidade`, { method: 'POST' })
/** O profissional desfaz a última mensalidade que registrou, dentro do prazo. */
export const desfazerMensalidade = (id: number) =>
  api<Vinculo>(`/api/vinculos/${id}/desfazer-mensalidade`, { method: 'POST' })
export const encerrarVinculo = (id: number) => api<Vinculo>(`/api/vinculos/${id}/encerrar`, { method: 'POST' })
/** O aluno dispensa o aviso de recusa ou de encerramento. */
export const dispensarAviso = (id: number) => api<Vinculo>(`/api/vinculos/${id}/aviso-visto`, { method: 'POST' })
