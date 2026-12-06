import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import base from '../styles/base.module.css'
import estilos from './Confirmar.module.css'
import { Janela } from './Janela'

export type Pergunta = {
  /** A pergunta em si: "Apagar a ficha "Treino A"?". */
  titulo: string
  /** O que acontece depois, se precisar dizer. */
  detalhe?: string
  /** O botão que confirma diz o que acontece: "Apagar ficha", nunca "OK". */
  acao: string
  /** Só quando "Cancelar" confunde com a ação (cancelar um pedido, por exemplo). */
  cancelar?: string
}

/**
 * Confirmação de ação sem volta, no lugar do `window.confirm`.
 * `confirmar(pergunta)` abre a janela pequena e devolve uma promessa: `true` se a pessoa confirmou,
 * `false` se cancelou (botão, Esc ou toque fora). Ponha `janela` em qualquer lugar do que a tela devolve.
 * O foco entra em "Cancelar", para um Enter distraído não confirmar, e volta ao botão de origem ao fechar.
 */
export function useConfirmar(): { confirmar: (pergunta: Pergunta) => Promise<boolean>; janela: ReactNode } {
  const [pedido, setPedido] = useState<(Pergunta & { responder: (sim: boolean) => void }) | null>(null)

  const confirmar = useCallback(
    (pergunta: Pergunta) => new Promise<boolean>((responder) => setPedido({ ...pergunta, responder })),
    [],
  )

  function responder(sim: boolean) {
    pedido?.responder(sim)
    setPedido(null)
  }

  const janela = (
    <Janela pequena aberta={pedido !== null} titulo={pedido?.titulo ?? ''} aoFechar={() => responder(false)}>
      {pedido && (
        <>
          {pedido.detalhe && <p className={estilos.detalhe}>{pedido.detalhe}</p>}
          <div className={estilos.botoes}>
            <button type="button" className={base.botaoSec} onClick={() => responder(false)} data-foco-inicial>
              {pedido.cancelar ?? 'Cancelar'}
            </button>
            <button type="button" className={base.botao} onClick={() => responder(true)}>
              {pedido.acao}
            </button>
          </div>
        </>
      )}
    </Janela>
  )

  return { confirmar, janela }
}
