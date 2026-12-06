import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import e from './GraficoLinha.module.css'

export type Ponto = { rotulo: string; valor: number }

const ALTURA = 176
const MARGEM = { topo: 20, direita: 62, base: 26, esquerda: 34 }

const umaCasa = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Até cinco linhas de grade em números redondos que cobrem os valores. */
function escala(valores: number[]) {
  let minimo = Math.floor(Math.min(...valores))
  let maximo = Math.ceil(Math.max(...valores))
  if (maximo === minimo) {
    minimo -= 1
    maximo += 1
  }
  const passo = [1, 2, 5, 10, 20, 50].find((p) => (maximo - minimo) / p <= 4) ?? 100
  minimo = Math.floor(minimo / passo) * passo
  maximo = Math.ceil(maximo / passo) * passo
  const marcas: number[] = []
  for (let m = minimo; m <= maximo; m += passo) marcas.push(m)
  return { minimo, maximo, marcas }
}

/**
 * Linha de uma série ao longo do tempo (precisa de ao menos dois pontos): mira ao passar o mouse,
 * setas no teclado e versão em tabela. Rótulo só no começo e no fim.
 */
export function GraficoLinha({ pontos, unidade, nome }: { pontos: Ponto[]; unidade: string; nome: string }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(320)
  const [ativo, setAtivo] = useState<number | null>(null)
  const [emTabela, setEmTabela] = useState(false)

  useEffect(() => {
    const el = caixa.current
    if (!el) return
    const observador = new ResizeObserver(([entrada]) => {
      const medida = Math.round(entrada.contentRect.width)
      if (medida > 0) setLargura(Math.max(240, medida))
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  const { minimo, maximo, marcas } = escala(pontos.map((p) => p.valor))
  const ultimo = pontos.length - 1
  const passo = (largura - MARGEM.esquerda - MARGEM.direita) / Math.max(1, ultimo)
  const x = (i: number) => MARGEM.esquerda + i * passo
  const y = (v: number) => MARGEM.topo + (1 - (v - minimo) / (maximo - minimo)) * (ALTURA - MARGEM.topo - MARGEM.base)
  const caminho = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(' ')
  const limitar = (i: number) => Math.min(ultimo, Math.max(0, i))
  // Datas no eixo: no máximo umas cinco, sempre incluindo a última.
  const cadaQuantos = Math.max(1, Math.ceil(pontos.length / 5))

  function aoMover(evento: PointerEvent<SVGSVGElement>) {
    const { left } = evento.currentTarget.getBoundingClientRect()
    setAtivo(limitar(Math.round((evento.clientX - left - MARGEM.esquerda) / passo)))
  }

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.key === 'ArrowLeft' || evento.key === 'ArrowRight') {
      evento.preventDefault()
      const delta = evento.key === 'ArrowLeft' ? -1 : 1
      setAtivo((i) => limitar((i ?? ultimo) + delta))
    } else if (evento.key === 'Home') setAtivo(0)
    else if (evento.key === 'End') setAtivo(ultimo)
    else if (evento.key === 'Escape') setAtivo(null)
  }

  const inicio = pontos[0]
  const fim = pontos[ultimo]

  return (
    <div className={e.grafico}>
      <div ref={caixa} hidden={emTabela}>
        <div
          className={e.plano}
          tabIndex={0}
          role="group"
          aria-label={`Gráfico de ${nome}. Use as setas para ver cada valor.`}
          onKeyDown={aoTeclar}
          onFocus={() => setAtivo((i) => i ?? ultimo)}
          onBlur={() => setAtivo(null)}
        >
          <svg
            className={e.svg}
            width={largura}
            height={ALTURA}
            onPointerMove={aoMover}
            onPointerLeave={() => setAtivo(null)}
            aria-hidden="true"
          >
            {marcas.map((marca) => (
              <g key={marca}>
                <line className={e.grade} x1={MARGEM.esquerda} x2={largura - MARGEM.direita} y1={y(marca)} y2={y(marca)} />
                <text className={e.eixo} x={MARGEM.esquerda - 8} y={y(marca)} dy="0.32em" textAnchor="end">
                  {marca}
                </text>
              </g>
            ))}
            {pontos.map(
              (p, i) =>
                (ultimo - i) % cadaQuantos === 0 && (
                  <text key={i} className={e.eixo} x={x(i)} y={ALTURA - 6} textAnchor="middle">
                    {p.rotulo}
                  </text>
                ),
            )}
            {ativo !== null && (
              <line className={e.mira} x1={x(ativo)} x2={x(ativo)} y1={MARGEM.topo - 8} y2={ALTURA - MARGEM.base} />
            )}
            <path className={e.linha} d={caminho} />
            <text className={e.rotuloInicio} x={x(0)} y={y(inicio.valor) - 10}>
              {umaCasa(inicio.valor)}
            </text>
            <circle className={e.ponto} cx={x(ultimo)} cy={y(fim.valor)} r="5" />
            <text className={e.rotuloFim} x={x(ultimo) + 11} y={y(fim.valor)} dy="0.34em">
              {umaCasa(fim.valor)} {unidade}
            </text>
            {ativo !== null && ativo !== ultimo && (
              <circle className={e.ponto} cx={x(ativo)} cy={y(pontos[ativo].valor)} r="5" />
            )}
          </svg>
          {ativo !== null && (
            <p
              className={[e.dica, x(ativo) > largura - 130 ? e.dicaAoLado : ''].join(' ')}
              style={{ left: x(ativo), top: y(pontos[ativo].valor) }}
            >
              <strong>
                {umaCasa(pontos[ativo].valor)} {unidade}
              </strong>
              {pontos[ativo].rotulo}
            </p>
          )}
        </div>
      </div>

      {emTabela && (
        <table className={e.tabela}>
          <thead>
            <tr>
              <th>Data</th>
              <th>{nome}</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p, i) => (
              <tr key={i}>
                <td>{p.rotulo}</td>
                <td>
                  {umaCasa(p.valor)} {unidade}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <button type="button" className={e.alternar} onClick={() => setEmTabela((v) => !v)}>
        {emTabela ? 'Ver em gráfico' : 'Ver em tabela'}
      </button>
    </div>
  )
}
