import { useId } from 'react'
import type { ReactNode } from 'react'
import type { Dia } from '../api/diario'
import { inteiro } from '../formatos'
import { Alerta } from './Icones'
import estilos from './ResumoDoDia.module.css'

type Chave = 'proteina' | 'carboidrato' | 'gordura'

/** Na ordem da referência do dono (P, C, G), com as calorias de cada grama para dividir a barra. */
const MACROS: { chave: Chave; nome: string; kcalPorGrama: number; classe: string }[] = [
  { chave: 'proteina', nome: 'Proteína', kcalPorGrama: 4, classe: estilos.proteina },
  { chave: 'carboidrato', nome: 'Carboidrato', kcalPorGrama: 4, classe: estilos.carboidrato },
  { chave: 'gordura', nome: 'Gordura', kcalPorGrama: 9, classe: estilos.gordura },
]

/**
 * Visão geral que abre a dieta (cartão branco, no lugar do bloco roxo, pedido do dono em 30/11/2026): as calorias do
 * dia contra a meta e uma barra que mostra de onde elas vêm (proteína, carboidrato e gordura), com os gramas de cada
 * um embaixo. A barra inteira é a meta de calorias; o que falta fica na cor do trilho.
 */
export function ResumoDoDia({ dia, rodape }: { dia: Dia; rodape?: ReactNode }) {
  const titulo = useId()
  const { meta, totais } = dia
  // Arredonda antes de subtrair, para consumidas + restantes darem exatamente a meta na tela.
  const consumidas = Math.round(totais.kcal)
  const partes = MACROS.map((m) => ({ ...m, kcal: totais[m.chave] * m.kcalPorGrama }))
  // Passou da meta (ou não há meta): a barra vai até o que foi comido.
  const escala = Math.max(meta.kcal ?? 0, partes.reduce((soma, p) => soma + p.kcal, 0))

  return (
    <section className={estilos.cartao} aria-labelledby={titulo}>
      <h2 id={titulo} className={estilos.titulo}>
        Visão geral
      </h2>

      <div className={estilos.corpo}>
        <div className={estilos.calorias}>
          <p className={estilos.rotulo}>Calorias</p>
          <p className={estilos.numero}>
            <strong>{inteiro(consumidas)}</strong> kcal
          </p>
          <p className={estilos.detalhe}>
            {meta.kcal === null ? (
              'no dia'
            ) : consumidas > meta.kcal ? (
              <span className={estilos.acima}>
                <Alerta tamanho={18} />
                {inteiro(consumidas - meta.kcal)} acima da meta de {inteiro(meta.kcal)}
              </span>
            ) : (
              <>
                de {inteiro(meta.kcal)}, faltam <strong>{inteiro(meta.kcal - consumidas)}</strong>
              </>
            )}
          </p>
        </div>

        <div className={estilos.macros}>
          <p className={estilos.rotulo}>Macronutrientes</p>
          {/* Os gramas estão escritos embaixo, então a barra é só visual. */}
          <span className={estilos.barra} aria-hidden="true">
            {escala > 0 &&
              partes.map(
                (p) =>
                  p.kcal > 0 && (
                    <span key={p.chave} className={p.classe} style={{ width: `${(p.kcal / escala) * 100}%` }} />
                  ),
              )}
          </span>
          <ul className={estilos.legenda}>
            {MACROS.map((m) => (
              <Macro key={m.chave} nome={m.nome} classe={m.classe} feito={totais[m.chave]} meta={meta[m.chave]} />
            ))}
          </ul>
        </div>
      </div>

      {rodape && <div className={estilos.rodape}>{rodape}</div>}
    </section>
  )
}

function Macro({ nome, classe, feito, meta }: { nome: string; classe: string; feito: number; meta: number | null }) {
  return (
    <li>
      <span className={estilos.nomeMacro}>
        <span className={`${estilos.ponto} ${classe}`} aria-hidden="true" />
        {nome}
      </span>
      <span className={estilos.valorMacro}>
        <strong>{inteiro(feito)}</strong>
        {meta === null ? ' g' : ` / ${inteiro(meta)} g`}
      </span>
    </li>
  )
}
