import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { apagarConta } from '../api/conta'
import { useAuth } from '../auth/AuthContext'
import base from '../styles/base.module.css'
import estilos from './ApagarConta.module.css'
import { Janela } from './Janela'

/** O que sai e o que fica, para cada papel. */
const O_QUE_ACONTECE = {
  aluno:
    'Saem na hora sua conta, sua foto, seus dados de saúde, seus treinos, seu diário, sua evolução, seus acompanhamentos e as suas conversas.',
  treinador:
    'Saem na hora sua conta, sua foto, seu perfil público, seus acompanhamentos e as suas conversas. As fichas que você montou continuam com seus alunos, sem o seu nome.',
  nutricionista:
    'Saem na hora sua conta, sua foto, seu perfil público, seus acompanhamentos e as suas conversas. Os planos alimentares e as metas que você montou continuam com seus alunos, sem o seu nome.',
}

/**
 * Botão "Apagar minha conta" e a janela que pede a senha (ou, na conta criada pelo Google que ainda não tem senha,
 * o email da conta escrito de novo). Não é a confirmação pequena (`Confirmar.tsx`):
 * tem um campo, e no celular a janela inteira fica melhor com o teclado aberto.
 * Deu certo? Recarrega o site do zero na página inicial, com o aviso de conta apagada: a sessão já acabou no
 * servidor, e nada da conta fica na memória da página.
 */
export function ApagarConta() {
  const { usuario } = useAuth()
  const [aberta, setAberta] = useState(false)
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  if (!usuario) return null
  const temSenha = usuario.temSenha

  function fechar() {
    setAberta(false)
    setConfirmacao('')
    setErro(null)
  }

  async function apagar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      await apagarConta(temSenha ? { senha: confirmacao } : { email: confirmacao })
      window.location.replace('/?conta=apagada')
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível apagar a conta. Tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <>
      <button type="button" className={base.botaoSec} onClick={() => setAberta(true)}>
        Apagar minha conta
      </button>

      <Janela aberta={aberta} titulo="Apagar sua conta?" aoFechar={fechar} curta>
        <form className={estilos.form} onSubmit={apagar}>
          <p className={estilos.detalhe}>{O_QUE_ACONTECE[usuario.tipo]}</p>
          <p className={estilos.detalhe}>
            <strong>Não dá para desfazer.</strong> Para criar outra conta depois, você começa do zero.
          </p>
          {temSenha ? (
            <label className={base.campo}>
              <span>Sua senha, para confirmar</span>
              <input
                type="password"
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                autoComplete="current-password"
                required
                data-foco-inicial
              />
            </label>
          ) : (
            <label className={base.campo}>
              <span>Para confirmar, escreva o email da sua conta ({usuario.email})</span>
              <input
                type="email"
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                autoComplete="off"
                required
                data-foco-inicial
              />
            </label>
          )}
          {erro && (
            <p role="alert" className={base.erro}>
              {erro}
            </p>
          )}
          <div className={estilos.botoes}>
            <button type="button" className={base.botaoSec} onClick={fechar}>
              Cancelar
            </button>
            <button type="submit" className={base.botao} disabled={enviando}>
              {enviando ? 'Apagando…' : 'Apagar minha conta'}
            </button>
          </div>
        </form>
      </Janela>
    </>
  )
}
