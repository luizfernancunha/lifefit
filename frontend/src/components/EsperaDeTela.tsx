import { Component, Suspense } from 'react'
import type { ReactNode } from 'react'
import base from '../styles/base.module.css'

type Props = {
  children: ReactNode
  /** Fora da casca, a espera ocupa a tela toda; dentro, só a área do conteúdo. */
  cheia?: boolean
  /** Mudou (outra rota), o aviso de falha sai e a tela nova tenta abrir. */
  chave?: string
}

/**
 * Envolve as rotas das telas carregadas sob demanda (carregarTela.ts): "Carregando…" enquanto o arquivo da tela
 * chega, e um aviso com "Recarregar a página" se ela não abrir (sem internet, ou um erro na tela).
 */
export function EsperaDeTela({ children, cheia = false, chave }: Props) {
  const espera = (
    <p className={cheia ? 'tela-carregando' : base.aviso} role="status">
      Carregando…
    </p>
  )
  return (
    <FalhaDeTela cheia={cheia} chave={chave}>
      <Suspense fallback={espera}>{children}</Suspense>
    </FalhaDeTela>
  )
}

type Estado = { falhou: boolean; chave?: string }

class FalhaDeTela extends Component<Props, Estado> {
  state: Estado = { falhou: false, chave: this.props.chave }

  static getDerivedStateFromError() {
    return { falhou: true }
  }

  static getDerivedStateFromProps(props: Props, estado: Estado) {
    return props.chave !== estado.chave ? { falhou: false, chave: props.chave } : null
  }

  render() {
    if (!this.state.falhou) return this.props.children
    return (
      <div className={this.props.cheia ? 'tela-carregando' : undefined}>
        <div className={base.aviso} role="alert">
          <strong>Não foi possível abrir esta tela.</strong>
          <p>Confira a internet e recarregue a página.</p>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={() => window.location.reload()}>
            Recarregar a página
          </button>
        </div>
      </div>
    )
  }
}
