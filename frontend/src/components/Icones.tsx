import type { ReactNode } from 'react'

/* Ícones de traço, na cor do texto. Sempre acompanhados de texto ou de aria-label no botão. */

type Props = { tamanho?: number }

function Traco({ tamanho = 20, children }: Props & { children: ReactNode }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function Mais(props: Props) {
  return (
    <Traco {...props}>
      <path d="M12 5v14M5 12h14" />
    </Traco>
  )
}

export function Fechar(props: Props) {
  return (
    <Traco {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Traco>
  )
}

export function SetaEsquerda(props: Props) {
  return (
    <Traco {...props}>
      <path d="M15 5l-7 7 7 7" />
    </Traco>
  )
}

export function SetaDireita(props: Props) {
  return (
    <Traco {...props}>
      <path d="M9 5l7 7-7 7" />
    </Traco>
  )
}

export function SetaBaixo(props: Props) {
  return (
    <Traco {...props}>
      <path d="M5 9l7 7 7-7" />
    </Traco>
  )
}

export function Lupa(props: Props) {
  return (
    <Traco {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.2-4.2" />
    </Traco>
  )
}

/** Lugar no mapa (perto de você, atende presencialmente). */
export function Pino(props: Props) {
  return (
    <Traco {...props}>
      <path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </Traco>
  )
}

/** Atenção: sempre com texto ao lado, nunca só a cor. */
export function Envelope(props: Props) {
  return (
    <Traco {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3.8 7.2l8.2 6 8.2-6" />
    </Traco>
  )
}

export function Alerta(props: Props) {
  return (
    <Traco {...props}>
      <path d="M12 3.5l9.5 17h-19z" />
      <path d="M12 10v4.5M12 17.6v.1" />
    </Traco>
  )
}
