import { useState } from 'react'
import { diaDaSemana } from '../fichas'
import estilos from './PulsoDaSemana.module.css'

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

/** O pulso da marca, com um batimento em cada dia treinado da semana (ver `diasTreinados`, em fichas.ts). */
export function PulsoDaSemana({ treinados, emAndamento }: { treinados: Set<number>; emAndamento: boolean }) {
  const [hoje] = useState(() => diaDaSemana(new Date()))
  const L = 44
  const B = 28
  const batida = (x: number) =>
    `M${x + 9},${B} L${x + 15},${B - 6} L${x + 20},${B + 11} L${x + 26},${B - 22} L${x + 31},${B + 6} L${x + 35},${B}`
  const total = treinados.size

  return (
    <div className={estilos.pulso}>
      <svg viewBox={`0 0 ${L * 7} 44`} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path className={estilos.base} d={`M0,${B} H${L * 7}`} />
        {DIAS.map((_, i) =>
          treinados.has(i) ? (
            <path key={i} className={estilos.batida} d={batida(i * L)} />
          ) : i === hoje && emAndamento ? (
            <path key={i} className={estilos.andando} d={batida(i * L)} />
          ) : null,
        )}
      </svg>
      <ol className={estilos.dias} aria-hidden="true">
        {DIAS.map((letra, i) => (
          <li key={i} className={i === hoje ? estilos.hoje : undefined}>
            {letra}
          </li>
        ))}
      </ol>
      <p>
        {total === 0
          ? 'Nenhum treino concluído nesta semana'
          : total === 1
            ? '1 treino concluído nesta semana'
            : `${total} treinos concluídos nesta semana`}
        {emAndamento && ', um em andamento'}
      </p>
    </div>
  )
}
