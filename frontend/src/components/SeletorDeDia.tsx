import { hojeIso, rotuloDoDia, somarDias } from '../formatos'
import { SetaDireita, SetaEsquerda } from './Icones'
import estilos from './SeletorDeDia.module.css'

/** Anda entre os dias, de um em um, até hoje. */
export function SeletorDeDia({ data, aoMudar }: { data: string; aoMudar: (iso: string) => void }) {
  const hoje = hojeIso()
  return (
    <div className={estilos.seletor} role="group" aria-label="Escolher o dia">
      <button type="button" onClick={() => aoMudar(somarDias(data, -1))} aria-label="Dia anterior">
        <SetaEsquerda />
      </button>
      <strong aria-live="polite">{rotuloDoDia(data)}</strong>
      <button type="button" onClick={() => aoMudar(somarDias(data, 1))} disabled={data >= hoje} aria-label="Próximo dia">
        <SetaDireita />
      </button>
      {data !== hoje && (
        <button type="button" className={estilos.hoje} onClick={() => aoMudar(hoje)}>
          Voltar para hoje
        </button>
      )}
    </div>
  )
}
