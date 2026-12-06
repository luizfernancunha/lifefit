import { useState } from 'react'
import { ApiError } from '../api/client'
import { definirAgua, meuDia } from '../api/diario'
import type { Dia } from '../api/diario'
import { useDiaDeHoje } from '../diaDeHoje'
import { hojeIso } from '../formatos'
import base from '../styles/base.module.css'
import { Agua, AguaEsperando } from './Agua'

/** O servidor aceita até 10 L por dia. */
const MAXIMO = 10000

/**
 * A água de hoje no painel da direita (só o aluno, só na Dieta, só em tela grande): as gotas e o "+ 250 ml".
 * A Dieta e o Início acompanham na hora.
 */
export function AguaDeHoje() {
  const { carga, recarregar } = useDiaDeHoje()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function mudar(atual: Dia, ml: number) {
    setErro(null)
    setOcupado(true)
    try {
      const data = hojeIso()
      // Virou o dia com a tela aberta: aplica a mesma diferença ao dia novo, não ao de ontem.
      const alvo =
        atual.data === data ? ml : Math.min(MAXIMO, Math.max(0, (await meuDia(data)).aguaMl + ml - atual.aguaMl))
      // A resposta chega aqui (e na Dieta e no Início) pelo aviso de `definirAgua`.
      await definirAgua({ data, ml: alvo })
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível registrar. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  if (carga.fase === 'carregando') return <AguaEsperando>Carregando…</AguaEsperando>
  if (carga.fase === 'erro') {
    return (
      <AguaEsperando>
        Não foi possível carregar.{' '}
        <button type="button" className={base.botaoTexto} onClick={recarregar}>
          Tentar de novo
        </button>
      </AguaEsperando>
    )
  }

  const dia = carga.dados
  return (
    <Agua
      ml={dia.aguaMl}
      metaMl={dia.meta.aguaMl}
      ocupado={ocupado}
      aoMudar={(ml) => void mudar(dia, ml)}
      erro={erro}
      noPainel
    />
  )
}
