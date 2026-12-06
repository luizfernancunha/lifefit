import { useState } from 'react'
import { ApiError } from '../api/client'
import { exportarDados } from '../api/conta'
import { hojeIso } from '../formatos'
import base from '../styles/base.module.css'

/**
 * Botão "Baixar meus dados": pede ao servidor a cópia de tudo o que o app guarda da pessoa (LGPD, art. 18) e salva
 * num arquivo JSON. Funciona também na tela de aceite, para quem quer os dados antes de apagar a conta.
 */
export function BaixarDados() {
  const [baixando, setBaixando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<string | null>(null)

  async function baixar() {
    setErro(null)
    setFeito(null)
    setBaixando(true)
    try {
      const copia = await exportarDados()
      const nome = `lifefit-meus-dados-${hojeIso()}.json`
      const endereco = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = endereco
      link.download = nome
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(endereco), 1000)
      setFeito(nome)
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível gerar a cópia. Tente de novo.')
    } finally {
      setBaixando(false)
    }
  }

  return (
    <div>
      <button type="button" className={base.botaoSec} onClick={() => void baixar()} disabled={baixando}>
        {baixando ? 'Preparando…' : 'Baixar meus dados'}
      </button>
      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      <p role="status" className={base.apoio} style={{ marginTop: feito ? 8 : 0 }}>
        {feito && `Pronto: o arquivo ${feito} foi baixado.`}
      </p>
    </div>
  )
}
