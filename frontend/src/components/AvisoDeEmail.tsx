import { useState } from 'react'
import { ApiError } from '../api/client'
import { reenviarConfirmacao } from '../api/email'
import { useAuth } from '../auth/AuthContext'
import base from '../styles/base.module.css'
import { useEmailAtivo } from '../useEmailAtivo'
import estilos from './AvisoDeEmail.module.css'
import { Envelope } from './Icones'

/**
 * "Confirme seu email": aparece até a pessoa tocar no link que vai para o email dela (no cadastro, ou pelo botão
 * daqui). Não bloqueia nada. Só aparece com o serviço de email ligado no servidor. Fica no Início do aluno, em Alunos
 * e em Conta.
 */
export function AvisoDeEmail() {
  const { usuario } = useAuth()
  const ativo = useEmailAtivo()
  const [enviando, setEnviando] = useState(false)
  const [resposta, setResposta] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  if (!usuario || usuario.emailConfirmado || !ativo) return null

  async function mandarDeNovo() {
    setResposta(null)
    setEnviando(true)
    try {
      setResposta({ tipo: 'ok', texto: (await reenviarConfirmacao()).mensagem })
    } catch (falha) {
      setResposta({
        tipo: 'erro',
        texto: falha instanceof ApiError ? falha.message : 'Não foi possível mandar. Tente de novo.',
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className={`${base.cartao} ${estilos.aviso}`} aria-labelledby="titulo-aviso-email">
      <span className={estilos.icone}>
        <Envelope tamanho={22} />
      </span>
      <div className={estilos.texto}>
        <h2 id="titulo-aviso-email">Confirme seu email</h2>
        <p>
          Toque no link que mandamos para <strong>{usuario.email}</strong>. Ele vale por 48 horas. Não chegou? Confira a
          caixa de spam ou peça um link novo.
        </p>
      </div>
      <div className={estilos.acoes}>
        <button type="button" className={base.botaoSec} onClick={mandarDeNovo} disabled={enviando}>
          {enviando ? 'Mandando…' : 'Mandar um link novo'}
        </button>
      </div>
      {resposta && (
        <p
          role={resposta.tipo === 'erro' ? 'alert' : 'status'}
          className={resposta.tipo === 'erro' ? `${base.erro} ${estilos.resposta}` : estilos.resposta}
        >
          {resposta.texto}
        </p>
      )}
    </section>
  )
}
