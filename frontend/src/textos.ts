import type { Profissional } from './api/profissionais'
import type { StatusDoVinculo } from './api/vinculos'

/* Palavras e formatos que se repetem em várias telas. */

export const PAPEL: Record<Profissional['tipo'], string> = {
  treinador: 'Treinador',
  nutricionista: 'Nutricionista',
}

export const STATUS: Record<StatusDoVinculo, string> = {
  PENDENTE: 'Aguardando resposta',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  ATIVO: 'Ativo',
  RECUSADO: 'Recusado',
  ENCERRADO: 'Encerrado',
}

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 180 vira "R$ 180,00". */
export const reais = (valor: number) => REAIS.format(valor)

/** 180 vira "R$ 180,00 por mês". */
export const mensalidade = (valor: number) => `${REAIS.format(valor)} por mês`
