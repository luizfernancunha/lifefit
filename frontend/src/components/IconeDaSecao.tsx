import type { ReactNode } from 'react'
import type { IconeDaSecao as Nome } from '../navegacao'

/* Desenhos próprios, numa grade de 24: contorno de 2 px em currentColor, pontas e cantos redondos, sem preenchimento. */
const DESENHOS: Record<Nome, ReactNode> = {
  inicio: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.5V19a1 1 0 0 0 1 1H10v-5.5h4V20h3.5a1 1 0 0 0 1-1V9.5" />
    </>
  ),
  treino: (
    <>
      <rect x="4" y="6.5" width="4" height="11" rx="1.5" />
      <rect x="16" y="6.5" width="4" height="11" rx="1.5" />
      <path d="M8 12h8M2 12h2M20 12h2" />
    </>
  ),
  dieta: (
    <>
      <path d="M12 8C10.5 6.8 7.2 6.8 5.8 9.2 4.4 11.6 5 15.6 6.8 18.2 8.2 20.2 9.8 20.6 12 19.6 14.2 20.6 15.8 20.2 17.2 18.2 19 15.6 19.6 11.6 18.2 9.2 16.8 6.8 13.5 6.8 12 8Z" />
      <path d="M12 8c0-2 .6-3.4 2-4.4" />
    </>
  ),
  evolucao: (
    <>
      <path d="M4 4v15a1 1 0 0 0 1 1h15" />
      <path d="m8 15 3.5-4 3 2.5L19 8" />
    </>
  ),
  conversas: <path d="M6 5h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6.5L7 19.5V16H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />,
  pessoas: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.4-3.6 3-6 6.5-6s6.1 2.4 6.5 6" />
      <path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4" />
      <path d="M17.5 14.4c2.3.7 3.7 2.8 4 5.6" />
    </>
  ),
  aprovacoes: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
}

/**
 * Ícone de uma seção da navegação (exceção à regra do enfeite único, aprovada pelo dono em 27/11/2026).
 * Só ajuda a achar: o nome da seção vem sempre escrito junto, então o desenho fica escondido do leitor de tela.
 */
export function IconeDaSecao({ nome }: { nome: Nome }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {DESENHOS[nome]}
    </svg>
  )
}
