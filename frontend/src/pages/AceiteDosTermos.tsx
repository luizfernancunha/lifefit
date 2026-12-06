import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { aceitarTermos } from '../api/conta'
import { useAuth } from '../auth/AuthContext'
import { Aceites } from '../components/Aceites'
import { ApagarConta } from '../components/ApagarConta'
import { BaixarDados } from '../components/BaixarDados'
import { Logo } from '../components/Logo'
import base from '../styles/base.module.css'
import estilos from './AceiteDosTermos.module.css'

/**
 * Quem tem conta mas ainda não aceitou os termos em vigor (contas de antes de 17/11/2026, ou quando a versão muda)
 * aceita aqui antes de usar o app. Aparece no lugar de qualquer tela logada (RotaProtegida), fora da casca.
 * Quem não quer aceitar pode sair ou apagar a conta.
 */
export function AceiteDosTermos() {
  const { usuario, atualizarUsuario, sair } = useAuth()
  const [termos, setTermos] = useState(false)
  const [saude, setSaude] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  if (!usuario) return null
  const aluno = usuario.tipo === 'aluno'

  async function aceitar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      // Com o aceite gravado, termosPendentes vira false e a tela pedida aparece no lugar desta.
      atualizarUsuario(await aceitarTermos(aluno && saude))
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <div className={estilos.pagina}>
      <header className={estilos.topo}>
        <Logo />
        <button type="button" className={estilos.sair} onClick={sair}>
          Sair
        </button>
      </header>

      <main className={estilos.conteudo}>
        <h1 className={base.titulo}>Antes de continuar</h1>
        <p className={estilos.texto}>
          Para seguir usando o Life Fit, leia e aceite os Termos de uso e a Política de privacidade. Eles explicam as
          regras do app, que dados guardamos e quem pode ver cada um.
        </p>

        <form className={`${base.cartao} ${estilos.form}`} onSubmit={aceitar}>
          <Aceites aluno={aluno} termos={termos} saude={saude} aoMudarTermos={setTermos} aoMudarSaude={setSaude} />
          {erro && (
            <p role="alert" className={base.erro}>
              {erro}
            </p>
          )}
          <button type="submit" className={base.botao} disabled={enviando}>
            {enviando ? 'Salvando…' : 'Aceitar e continuar'}
          </button>
        </form>

        <section className={estilos.recusa} aria-labelledby="nao-aceitar">
          <h2 id="nao-aceitar">Não quer aceitar?</h2>
          <p>Você pode sair agora, baixar uma cópia dos seus dados ou apagar sua conta e todos os seus dados.</p>
          <div className={estilos.botoesDaRecusa}>
            <BaixarDados />
            <ApagarConta />
          </div>
        </section>
      </main>
    </div>
  )
}
