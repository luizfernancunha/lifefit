import type { ReactNode } from 'react'
import { Check } from './Ajuste'
import estilos from './CaixaDeMarcar.module.css'

/**
 * Caixa de marcar no visual Açaí: marcada, fica na cor de "feito" com o visto amarelo.
 * O texto pode ter links; tocar num link abre o link sem marcar a caixa.
 * `obrigatoria` usa a conferência do próprio navegador, como os outros campos dos formulários.
 */
export function CaixaDeMarcar({
  marcada,
  aoMudar,
  obrigatoria = false,
  children,
}: {
  marcada: boolean
  aoMudar: (marcada: boolean) => void
  obrigatoria?: boolean
  children: ReactNode
}) {
  return (
    <label className={estilos.caixa}>
      <input type="checkbox" checked={marcada} onChange={(e) => aoMudar(e.target.checked)} required={obrigatoria} />
      <span className={estilos.quadro} aria-hidden="true">
        <Check />
      </span>
      <span className={estilos.texto}>{children}</span>
    </label>
  )
}
