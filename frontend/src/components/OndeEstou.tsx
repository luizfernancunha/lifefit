import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { enderecoDoCep } from '../api/lugares'
import { minhaLocalizacao } from '../lugar'
import type { OndeEstou as Onde } from '../lugar'
import base from '../styles/base.module.css'
import estilos from './OndeEstou.module.css'

/**
 * Pergunta onde a pessoa está: pela localização do aparelho (que não sai dele) ou pelo CEP (que passa pela busca
 * de endereços e não é guardado). Com um lugar escolhido, mostra qual e deixa trocar.
 */
export function OndeEstou({
  valor,
  aoMudar,
  textoDoAparelho = 'Usar minha localização',
}: {
  valor: Onde | null
  aoMudar: (onde: Onde) => void
  textoDoAparelho?: string
}) {
  const [trocando, setTrocando] = useState(valor === null)
  const [cep, setCep] = useState('')
  const [buscando, setBuscando] = useState<'aparelho' | 'cep' | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function peloAparelho() {
    setErro(null)
    setBuscando('aparelho')
    try {
      const ponto = await minhaLocalizacao()
      aoMudar({ ...ponto, origem: 'aparelho', rotulo: null })
      setTrocando(false)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não deu para saber onde você está.')
    } finally {
      setBuscando(null)
    }
  }

  async function peloCep(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    const numeros = cep.replace(/\D/g, '')
    if (numeros.length !== 8) {
      setErro('O CEP tem 8 números.')
      return
    }
    setBuscando('cep')
    try {
      const achado = await enderecoDoCep(numeros)
      const rotulo = [achado.bairro, achado.cidade].filter(Boolean).join(', ') || achado.descricao
      aoMudar({ latitude: achado.latitude, longitude: achado.longitude, origem: 'cep', rotulo })
      setTrocando(false)
      setCep('')
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível procurar o CEP. Tente de novo.')
    } finally {
      setBuscando(null)
    }
  }

  if (valor && !trocando) {
    return (
      <div className={estilos.escolhido}>
        <p>
          Perto de <strong>{valor.rotulo ?? 'onde você está agora'}</strong>
          {valor.origem === 'cep' && ' (pelo CEP)'}
        </p>
        <button type="button" className={base.botaoSec} onClick={() => setTrocando(true)}>
          Trocar lugar
        </button>
      </div>
    )
  }

  return (
    <div className={estilos.perguntar}>
      <button type="button" className={base.botao} onClick={peloAparelho} disabled={buscando !== null}>
        {buscando === 'aparelho' ? 'Procurando você…' : textoDoAparelho}
      </button>
      <form className={estilos.cep} onSubmit={peloCep}>
        <label className={base.campo}>
          <span>Ou pelo CEP</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            maxLength={9}
            value={cep}
            onChange={(e) => setCep(e.target.value)}
          />
        </label>
        <button type="submit" className={base.botaoSec} disabled={buscando !== null}>
          {buscando === 'cep' ? 'Procurando…' : 'Procurar pelo CEP'}
        </button>
      </form>
      {valor && (
        <button type="button" className={base.botaoTexto} onClick={() => setTrocando(false)}>
          Manter o lugar de antes
        </button>
      )}
      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
    </div>
  )
}
