import { Link } from 'react-router-dom'
import { listarConversas, textoDeApagada } from '../api/conversas'
import type { Conversa } from '../api/conversas'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import base from '../styles/base.module.css'
import { NOME_DO_PAPEL } from '../navegacao'
import { useCarregar } from '../useCarregar'
import estilos from './Conversas.module.css'

/** O que aparece embaixo do nome: a última mensagem, ou o aviso de apagada. */
function resumo({ contato, ultima }: Conversa) {
  if (!ultima) return `${NOME_DO_PAPEL[contato.tipo]} · sem mensagens ainda`
  if (ultima.apagada) return textoDeApagada(ultima.minha)
  return `${ultima.minha ? 'Você: ' : ''}${ultima.texto}`
}

/** Lista de conversas: uma por pessoa com acompanhamento em andamento. */
export function Conversas() {
  const { usuario } = useAuth()
  const { carga, recarregar } = useCarregar(listarConversas)

  return (
    <section>
      <h1 className={base.titulo}>Conversas</h1>

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar suas conversas.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {carga.fase === 'pronto' && carga.dados.length === 0 && (
        <p className={base.aviso}>
          <strong>Nenhuma conversa ainda.</strong>
          {usuario?.tipo === 'aluno'
            ? 'Você conversa com seus profissionais assim que eles aceitam seu pedido.'
            : 'Você conversa com seus alunos assim que aceita o pedido deles.'}
        </p>
      )}

      {carga.fase === 'pronto' && carga.dados.length > 0 && (
        <ul className={base.lista}>
          {carga.dados.map((conversa) => (
            <li key={conversa.contato.id}>
              <Link to={`/conversas/${conversa.contato.id}`} className={`${base.cartao} ${estilos.linha}`}>
                <Avatar nome={conversa.contato.nome} foto={conversa.contato.foto} />
                <div className={estilos.resumo}>
                  <strong>{conversa.contato.nome}</strong>
                  <span>{resumo(conversa)}</span>
                </div>
                {conversa.naoLidas > 0 && (
                  <span className={estilos.naoLidas}>
                    {conversa.naoLidas}
                    <span className={estilos.soLeitor}>
                      {' '}
                      {conversa.naoLidas === 1 ? 'mensagem nova' : 'mensagens novas'}
                    </span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
