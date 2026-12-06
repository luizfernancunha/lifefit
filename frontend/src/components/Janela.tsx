import { useEffect, useId, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Fechar } from './Icones'
import estilos from './Janela.module.css'

/**
 * Janela por cima da tela, no <dialog> do navegador: Esc, o botão Fechar e um toque fora dela fecham.
 * O conteúdo só existe enquanto ela está aberta, então cada abertura começa do zero.
 * O foco vai para o elemento marcado com `data-foco-inicial`, se houver.
 * `pequena` é para uma pergunta curta (ver `Confirmar.tsx`): presa embaixo no celular, no meio da tela
 * a partir de 600 px, e sem o botão Fechar, porque o conteúdo traz o próprio "Cancelar".
 * `curta` é para pouco conteúdo com campo (ver `ApagarConta.tsx`): a tela toda no celular, como a normal, por
 * causa do teclado; a partir de 600 px fica do tamanho do conteúdo, em vez de esticar até o alto da tela.
 */
export function Janela({
  aberta,
  titulo,
  aoFechar,
  pequena = false,
  curta = false,
  children,
}: {
  aberta: boolean
  titulo: string
  aoFechar: () => void
  pequena?: boolean
  curta?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const janela = ref.current
    if (!janela) return
    if (aberta && !janela.open) {
      janela.showModal()
      janela.querySelector<HTMLElement>('[data-foco-inicial]')?.focus()
    }
    if (!aberta && janela.open) janela.close()
  }, [aberta])

  function tocouFora(evento: MouseEvent<HTMLDialogElement>) {
    if (evento.target === evento.currentTarget) aoFechar()
  }

  return (
    <dialog
      ref={ref}
      className={[estilos.janela, pequena && estilos.pequena, curta && estilos.curta].filter(Boolean).join(' ')}
      aria-labelledby={id}
      onClose={aoFechar}
      onClick={tocouFora}
    >
      <div className={estilos.caixa}>
        <header className={estilos.topo}>
          <h2 id={id}>{titulo}</h2>
          {!pequena && (
            <button type="button" className={estilos.fechar} onClick={aoFechar} aria-label="Fechar">
              <Fechar />
            </button>
          )}
        </header>
        <div className={estilos.corpo}>{aberta && children}</div>
      </div>
    </dialog>
  )
}
