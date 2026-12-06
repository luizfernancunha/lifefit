import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Check } from '../components/Ajuste'
import { ApagarConta } from '../components/ApagarConta'
import { AvisoDeEmail } from '../components/AvisoDeEmail'
import { BaixarDados } from '../components/BaixarDados'
import { OndeAtende } from '../components/OndeAtende'
import { NOME_DO_PAPEL } from '../navegacao'
import base from '../styles/base.module.css'
import { DadosDaConta } from './DadosDaConta'
import { PerfilPublicoForm } from './PerfilPublicoForm'
import { definirTema, temaAtual } from '../tema'
import estilos from './Conta.module.css'

/** Conta de quem está logado: foto, nome, senha, perfil público e onde atende (profissional), tema, sair e privacidade. */
export function Conta() {
  const { usuario, sair } = useAuth()
  const [tema, setTema] = useState(temaAtual)
  if (!usuario) return null

  function escolherTema(novo: 'light' | 'dark') {
    definirTema(novo)
    setTema(novo)
  }

  return (
    <section>
      <h1 className={estilos.titulo}>Sua conta</h1>

      <dl className={estilos.dados}>
        <div>
          <dt>Email</dt>
          <dd>
            {usuario.email}
            {usuario.emailConfirmado && (
              <span className={estilos.confirmado}>
                <Check />
                Confirmado
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Você é</dt>
          <dd>{NOME_DO_PAPEL[usuario.tipo]}</dd>
        </div>
      </dl>

      <AvisoDeEmail />

      <DadosDaConta />

      {usuario.tipo !== 'aluno' && (
        <>
          <h2 className={base.subtitulo}>Perfil público</h2>
          <p className={base.apoio}>É o que os alunos veem antes de pedir seu acompanhamento.</p>
          <PerfilPublicoForm />

          <h2 className={base.subtitulo}>Onde você atende</h2>
          <p className={base.apoio}>
            Academia, parque, praça ou consultório onde você dá aula ou consulta presencial. Os lugares aparecem no seu
            perfil público e na tela "Perto de você" dos alunos. A aula presencial e o preço dela você combina direto
            com o aluno; o encontro nunca é na casa dele.
          </p>
          <OndeAtende />
        </>
      )}

      <fieldset className={estilos.tema}>
        <legend>Tema</legend>
        {(
          [
            ['light', 'Claro'],
            ['dark', 'Escuro'],
          ] as const
        ).map(([valor, rotulo]) => (
          <label key={valor}>
            <input type="radio" name="tema" checked={tema === valor} onChange={() => escolherTema(valor)} />
            <span>{rotulo}</span>
          </label>
        ))}
      </fieldset>

      <button type="button" className={estilos.sair} onClick={sair}>
        Sair da conta
      </button>

      <section aria-labelledby="privacidade">
        <h2 id="privacidade" className={base.subtitulo}>
          Privacidade
        </h2>
        <p className={base.apoio}>
          Leia os <Link to="/termos">Termos de uso</Link> e a <Link to="/privacidade">Política de privacidade</Link>.
          Você pode baixar uma cópia de tudo o que o Life Fit guarda de você, num arquivo JSON. Apagar a conta tira do
          Life Fit todos os seus dados, na hora.
          {usuario.tipo !== 'aluno' && ' Se algum aluno tem o mês pago, só dá para apagar depois que esse mês acabar.'}
        </p>
        <div className={estilos.apagar}>
          <BaixarDados />
          <ApagarConta />
        </div>
      </section>
    </section>
  )
}
