import { createElement, useEffect, useRef, useState } from 'react'
import Aparelho from './Aparelho'
import type { Forma } from './boneco/corpo'
import { desenho, momentoParado, quadro } from './boneco/movimento'
import type { Movimento } from './boneco/movimento'
import { movimentoDe } from './boneco/movimentos'
import s from './Boneco.module.css'

interface Props {
  /** O nome do exercício, como no catálogo: escolhe o movimento (boneco/movimentos.ts). */
  nome: string
  /** Sem movimento para o exercício, mostra o desenho do aparelho. */
  aparelho?: string | null
  className?: string
  /** Mostra o movimento (durante o treino). Nas listas fica parado. */
  animar?: boolean
}

const classes = (c?: string) => (c ? c.split(' ').map((k) => s[k]).join(' ') : undefined)

function Formas({ formas }: { formas: Forma[] }) {
  return formas.map((fo, i) =>
    createElement(fo.el, { key: i, ...fo.a, className: classes(fo.c) }, fo.filhos ? <Formas formas={fo.filhos} /> : undefined),
  )
}

function pedeMenosMovimento() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** O boneco fazendo o exercício, no visual Açaí. Só ilustra (aria-hidden): o nome do exercício fica sempre ao lado. */
export default function Boneco({ nome, aparelho, className, animar = false }: Props) {
  const movimento = movimentoDe(nome)
  if (!movimento) return <Aparelho aparelho={aparelho} className={className} />
  return <Desenho movimento={movimento} className={className} animar={animar} />
}

function Desenho({ movimento, className, animar }: { movimento: Movimento; className?: string; animar: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const [menos, setMenos] = useState(pedeMenosMovimento)
  const [visivel, setVisivel] = useState(false)
  const [u, setU] = useState<number | null>(null)
  const mexe = animar && !menos

  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mudar = () => setMenos(consulta.matches)
    consulta.addEventListener('change', mudar)
    return () => consulta.removeEventListener('change', mudar)
  }, [])

  // Só anima o que está na tela.
  useEffect(() => {
    if (!mexe || !ref.current) return
    const obs = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting))
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [mexe])

  useEffect(() => {
    if (!mexe || !visivel) return
    const duracao = movimento.duracao ?? 3200
    let quadroPedido = 0
    const passo = (ms: number) => {
      setU((ms % duracao) / duracao)
      quadroPedido = requestAnimationFrame(passo)
    }
    quadroPedido = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadroPedido)
  }, [mexe, visivel, movimento])

  const q = quadro(movimento)
  const formas = desenho(movimento, mexe && u !== null ? u : momentoParado(movimento), animar && menos)
  return (
    <svg
      ref={ref}
      viewBox={`${q.x.toFixed(1)} ${q.y.toFixed(1)} ${q.w.toFixed(1)} ${q.h.toFixed(1)}`}
      className={className ? `${s.figura} ${className}` : s.figura}
      aria-hidden="true"
      focusable="false"
    >
      {!movimento.semChao && <rect x={q.x - 5} y={122} width={q.w + 10} height={q.y + q.h - 122 + 5} className={s.chao} />}
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        <Formas formas={formas} />
      </g>
    </svg>
  )
}
