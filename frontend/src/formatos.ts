/* Números e datas da dieta, no jeito brasileiro. */

const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const UMA_CASA = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const LITROS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })

/** 1234.4 vira "1.234". */
export const inteiro = (n: number) => INTEIRO.format(Math.round(n))

/** 150 vira "150 g"; 12.5, "12,5 g". */
export const gramas = (n: number) => `${UMA_CASA.format(n)} g`

/** 1250 vira "1,25 L". */
export const litros = (ml: number) => `${LITROS.format(ml / 1000)} L`

/** Data de hoje no fuso do aparelho, como "2026-11-14". */
export function hojeIso() {
  return isoDe(new Date())
}

export function somarDias(iso: string, dias: number) {
  const [a, m, d] = iso.split('-').map(Number)
  return isoDe(new Date(a, m - 1, d + dias))
}

/** "Hoje", "Ontem" ou "sex., 7 de nov.". */
export function rotuloDoDia(iso: string) {
  const hoje = hojeIso()
  if (iso === hoje) return 'Hoje'
  if (iso === somarDias(hoje, -1)) return 'Ontem'
  const [a, m, d] = iso.split('-').map(Number)
  return DIA.format(new Date(a, m - 1, d))
}

function isoDe(data: Date) {
  const m = String(data.getMonth() + 1).padStart(2, '0')
  const d = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${m}-${d}`
}

const DIA_E_MES = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' })

const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "16 de dezembro às 14:30", de uma data e hora vinda da API (sem fuso: a hora de Brasília, como o servidor). */
export function diaEHora(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number)
  const [h, min] = iso.slice(11, 16).split(':').map(Number)
  return `${DIA_E_MES.format(new Date(a, m - 1, d))} às ${HORA.format(new Date(a, m - 1, d, h, min))}`
}

/** "16 de dezembro", de uma data (AAAA-MM-DD) ou data e hora vinda da API. */
export function diaEMes(iso: string) {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number)
  return DIA_E_MES.format(new Date(a, m - 1, d))
}
