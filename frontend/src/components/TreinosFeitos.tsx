import type { Exercicio, Treino } from '../api/treino'
import { minutosEntre, tempoDeTreino, textoComTipo, volume, volumeDe } from '../fichas'
import base from '../styles/base.module.css'
import estilos from './TreinosFeitos.module.css'

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })

/**
 * Treinos concluídos, do mais novo ao mais velho: ficha, dia, duração, séries e volume. As séries de cada exercício
 * ficam fechadas em "Ver séries", para a lista não ficar comprida.
 */
export function TreinosFeitos({ treinos, catalogo }: { treinos: Treino[]; catalogo: Exercicio[] }) {
  const porId = new Map(catalogo.map((ex) => [ex.id, ex]))
  const medidas = new Map(catalogo.map((ex) => [ex.id, ex.medida]))

  return (
    <ul className={base.lista}>
      {treinos.map((treino) => {
        const exercicios = [...new Set(treino.series.map((s) => s.exercicioId))]
        const peso = volumeDe(treino.series, medidas)
        const numeros = [
          treino.concluidoEm && tempoDeTreino(minutosEntre(treino.iniciadoEm, treino.concluidoEm)),
          `${treino.series.length} ${treino.series.length === 1 ? 'série' : 'séries'}`,
          peso > 0 && volume(peso),
        ].filter(Boolean)
        return (
          <li key={treino.id} className={base.cartao}>
            <div className={estilos.topo}>
              <h3>{treino.fichaNome}</h3>
              {treino.concluidoEm && <span className={base.etiqueta}>{dataCurta(treino.concluidoEm)}</span>}
            </div>
            <p className={estilos.numeros}>{numeros.join(' · ')}</p>
            <details className={estilos.detalhes}>
              <summary>Ver séries</summary>
              <ul className={estilos.exercicios}>
                {exercicios.map((id) => {
                  const ex = porId.get(id)
                  const series = treino.series.filter((s) => s.exercicioId === id).sort((a, b) => a.numero - b.numero)
                  return (
                    <li key={id}>
                      <span>{ex?.nome ?? 'Exercício que saiu do catálogo'}</span>
                      <span>{series.map((s) => textoComTipo(ex?.medida ?? 'REPETICOES', s)).join(' / ')}</span>
                    </li>
                  )
                })}
              </ul>
            </details>
          </li>
        )
      })}
    </ul>
  )
}
