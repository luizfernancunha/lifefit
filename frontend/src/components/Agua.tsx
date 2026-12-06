import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { litros } from '../formatos'
import { Check } from './Ajuste'
import { Mais } from './Icones'
import estilos from './Agua.module.css'

/** Cada gota vale meio litro (decidido pelo dono em 30/11/2026). */
const GOTA = 500
/** O "+" soma um copo. */
const COPO = 250
/** Meta usada para desenhar as gotas enquanto o aluno não tem meta própria nem calculada. */
const SUGESTAO = 2000
/** O servidor aceita até 10 L por dia. */
const MAXIMO = 10000
/** O desenho da gota que o dono mandou (28 × 36). */
const DESENHO = 'M14 2C14 2 2 15.5 2 23.5C2 30.1274 7.37258 34 14 34C20.6274 34 26 30.1274 26 23.5C26 15.5 14 2 14 2Z'

type Props = {
  ml: number
  metaMl: number | null
  aoMudar?: (ml: number) => void
  ocupado?: boolean
  /** No painel da direita: é sempre a água de hoje, e o cartão encosta no mascote. */
  noPainel?: boolean
  erro?: string | null
}

/**
 * Hidratação: uma gota para cada meio litro da meta (de 3 a 10 com as metas calculadas), cheias até o que já foi
 * bebido; meio copo a mais fica como gota pela metade. Tocar numa gota enche até ela; tocar de novo na última cheia
 * esvazia essa. "+ 250 ml" soma um copo, também depois da meta.
 * Sem `aoMudar`, só mostra (visão do nutricionista). Usado na Dieta, no diário visto pelo nutricionista e no painel.
 */
export function Agua({ ml, metaMl, aoMudar, ocupado = false, noPainel = false, erro = null }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const meta = metaMl ?? SUGESTAO
  const gotas = Math.min(20, Math.max(1, Math.ceil(meta / GOTA)))

  function destino(i: number) {
    const ate = (i + 1) * GOTA
    return ate === ml ? i * GOTA : ate
  }

  function rotulo(i: number) {
    const ate = (i + 1) * GOTA
    if (ate === ml) return `Esvaziar a gota ${i + 1} (fica ${litros(i * GOTA)})`
    if (ate > ml) return `Encher até a gota ${i + 1} (${litros(ate)})`
    return `Voltar para ${litros(ate)}`
  }

  return (
    <Cartao
      noPainel={noPainel}
      acao={
        aoMudar && (
          <button
            type="button"
            className={estilos.mais}
            onClick={() => aoMudar(Math.min(MAXIMO, ml + COPO))}
            disabled={ocupado || ml >= MAXIMO}
            aria-label="Registrar 250 ml de água"
          >
            <Mais tamanho={18} />
            250 ml
          </button>
        )
      }
    >
      {/* Anunciado ao mudar, para quem usa leitor de tela ouvir a água entrar. */}
      <p className={estilos.quanto} aria-live="polite">
        {noPainel && 'Hoje: '}
        <strong>{litros(ml)}</strong> de {litros(meta)}
        {metaMl === null && ' (sugestão)'}
      </p>

      <ol
        className={estilos.gotas}
        style={{ '--colunas': Math.min(gotas, 10) } as CSSProperties}
        aria-label={`${Math.min(gotas, Math.floor(ml / GOTA))} de ${gotas} gotas de meio litro`}
      >
        {Array.from({ length: gotas }, (_, i) => {
          const desenho = <Gota cheio={Math.min(1, Math.max(0, (ml - i * GOTA) / GOTA))} recorte={`${id}-gota-${i}`} />
          return (
            <li key={i}>
              {aoMudar ? (
                <button
                  type="button"
                  className={estilos.gota}
                  onClick={() => aoMudar(destino(i))}
                  disabled={ocupado}
                  aria-label={rotulo(i)}
                >
                  {desenho}
                </button>
              ) : (
                <span className={estilos.gota}>{desenho}</span>
              )}
            </li>
          )
        })}
      </ol>

      {ml >= meta && (
        <p className={estilos.bateu}>
          <span className={estilos.visto}>
            <Check />
          </span>
          Meta de água batida
        </p>
      )}

      {erro && (
        <p role="alert" className={estilos.erro}>
          {erro}
        </p>
      )}
    </Cartao>
  )
}

/** O cartão sem os números, enquanto a água carrega ou quando não deu para carregar (painel). */
export function AguaEsperando({ children }: { children: ReactNode }) {
  return (
    <Cartao noPainel>
      <p className={estilos.quanto}>{children}</p>
    </Cartao>
  )
}

function Cartao({ noPainel, acao, children }: { noPainel: boolean; acao?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <section className={noPainel ? `${estilos.agua} ${estilos.noPainel}` : estilos.agua} aria-labelledby={id}>
      <div className={estilos.topo}>
        <h2 id={id} className={estilos.titulo}>
          Hidratação
        </h2>
        {acao}
      </div>
      {children}
    </section>
  )
}

/** A água sobe de baixo (y 34) para cima (y 2); pela metade, um recorte esconde a parte de cima da cor cheia. */
function Gota({ cheio, recorte }: { cheio: number; recorte: string }) {
  const nivel = 34 - 32 * cheio
  return (
    <svg viewBox="0 0 28 36" aria-hidden="true">
      {cheio > 0 && cheio < 1 && (
        <defs>
          <clipPath id={recorte}>
            <rect x="-2" y={nivel} width="32" height={40 - nivel} />
          </clipPath>
        </defs>
      )}
      <path d={DESENHO} className={estilos.vazia} />
      {cheio > 0 && <path d={DESENHO} className={estilos.cheia} clipPath={cheio < 1 ? `url(#${recorte})` : undefined} />}
    </svg>
  )
}
