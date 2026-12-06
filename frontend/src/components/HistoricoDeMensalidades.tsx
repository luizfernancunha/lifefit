import type { Mensalidade } from '../api/vinculos'
import { diaEHora, diaEMes } from '../formatos'
import base from '../styles/base.module.css'
import { reais } from '../textos'
import estilos from './HistoricoDeMensalidades.module.css'

type Props = {
  mensalidades: Mensalidade[]
  /** Só o profissional desfaz: sem esta função, a lista é só para ler (o aluno vê a mesma coisa). */
  desfazer?: (mensalidade: Mensalidade) => void
  ocupado?: boolean
}

/**
 * As mensalidades registradas num acompanhamento, da mais nova para a mais antiga, fechadas num "ver mais". As
 * desfeitas continuam na lista, ditas por extenso. Some quando ainda não há nenhuma.
 */
export function HistoricoDeMensalidades({ mensalidades, desfazer, ocupado = false }: Props) {
  if (mensalidades.length === 0) return null

  return (
    <details className={estilos.historico}>
      <summary>
        {mensalidades.length === 1 ? '1 mensalidade registrada' : `${mensalidades.length} mensalidades registradas`}
      </summary>
      <ul className={estilos.lista}>
        {mensalidades.map((m) => (
          <li key={m.id} className={estilos.item}>
            <div>
              <p className={estilos.quando}>
                {m.primeira ? 'Primeira mensalidade' : 'Mensalidade'}, registrada em {diaEMes(m.registradaEm)}
              </p>
              <p>
                {m.valor !== null && `${reais(m.valor)} · `}
                {m.desfeitaEm ? `Desfeita em ${diaEMes(m.desfeitaEm)}` : `Mês pago até ${diaEMes(m.pagoAte)}`}
              </p>
              {desfazer && m.podeDesfazer && m.desfazerAte && (
                <p>Registrou por engano? Dá para desfazer até {diaEHora(m.desfazerAte)}.</p>
              )}
            </div>
            {desfazer && m.podeDesfazer && (
              <button type="button" className={base.botaoSec} onClick={() => desfazer(m)} disabled={ocupado}>
                Desfazer registro
              </button>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
