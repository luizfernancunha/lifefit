import { useCallback, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { aprovarProfissional, listarParaAprovar, recusarProfissional } from '../api/admin'
import type { ProfissionalParaAprovar, Situacao } from '../api/admin'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Check } from '../components/Ajuste'
import { AvisosPorEmail } from '../components/AvisosPorEmail'
import { useConfirmar } from '../components/Confirmar'
import { Alerta } from '../components/Icones'
import { LiberarEncerramentos } from '../components/LiberarEncerramentos'
import type { Pergunta } from '../components/Confirmar'
import { casaDe, NOME_DO_PAPEL } from '../navegacao'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import proprios from './Aprovacoes.module.css'
import estilos from './Evolucao.module.css'

const ABAS: { situacao: Situacao; rotulo: string; vazio: string }[] = [
  { situacao: 'PENDENTE', rotulo: 'Para analisar', vazio: 'Nenhum cadastro esperando análise.' },
  { situacao: 'APROVADO', rotulo: 'Aprovados', vazio: 'Nenhum profissional aprovado.' },
  { situacao: 'RECUSADO', rotulo: 'Recusados', vazio: 'Nenhum cadastro recusado.' },
]

/**
 * Admin: confere o CREF ou CRN de quem se cadastrou como profissional (e se o email já foi confirmado) e aprova ou
 * recusa; embaixo, libera o encerramento de um acompanhamento antes do fim do mês pago e manda avisos por email.
 */
export function Aprovacoes() {
  const { usuario } = useAuth()
  const [situacao, setSituacao] = useState<Situacao>('PENDENTE')
  const buscar = useCallback(() => listarParaAprovar(situacao), [situacao])
  const { carga, recarregar } = useCarregar(buscar)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<number | null>(null)
  const { confirmar, janela } = useConfirmar()

  if (!usuario) return null
  if (!usuario.admin) return <Navigate to={casaDe(usuario.tipo)} replace />

  async function decidir(p: ProfissionalParaAprovar, acao: (id: number) => Promise<unknown>, pergunta: Pergunta) {
    if (!(await confirmar(pergunta))) return
    setErro(null)
    setOcupado(p.id)
    try {
      await acao(p.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
    } finally {
      setOcupado(null)
    }
  }

  const aba = ABAS.find((a) => a.situacao === situacao)!

  return (
    <section>
      <h1 className={base.titulo}>Aprovações</h1>
      <h2 className={base.subtitulo}>Cadastros de profissionais</h2>
      <p className={base.apoio}>
        Confira o registro no site do conselho (CREF para treinador, CRN para nutricionista) antes de aprovar. Só
        profissionais aprovados aparecem para os alunos e recebem pedidos.
      </p>

      <div className={estilos.series} role="group" aria-label="Situação" style={{ marginTop: 16 }}>
        {ABAS.map((a) => (
          <button key={a.situacao} type="button" aria-pressed={a.situacao === situacao} onClick={() => setSituacao(a.situacao)}>
            {a.rotulo}
          </button>
        ))}
      </div>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar a lista.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {carga.fase === 'pronto' && carga.dados.length === 0 && <p className={base.aviso}>{aba.vazio}</p>}
      {carga.fase === 'pronto' && carga.dados.length > 0 && (
        <ul className={base.lista}>
          {carga.dados.map((p) => (
            <li key={p.id} className={base.cartao}>
              <h2 className={estilos.tituloCartao}>{p.nome}</h2>
              <p className={base.apoio} style={{ marginTop: 4 }}>
                {NOME_DO_PAPEL[p.tipo]} · {p.email}
              </p>
              <p style={{ marginTop: 8 }}>
                {p.tipo === 'treinador' ? 'CREF' : 'CRN'}: <strong>{p.registroProfissional ?? 'não informado'}</strong>
              </p>
              <p className={proprios.email}>
                {p.emailConfirmado ? <Check /> : <Alerta tamanho={18} />}
                <span>{p.emailConfirmado ? 'Email confirmado' : 'Email ainda não confirmado'}</span>
              </p>
              <div className={base.acoes} style={{ marginTop: 12 }}>
                {p.aprovacao !== 'APROVADO' && (
                  <button
                    type="button"
                    className={base.botao}
                    disabled={ocupado === p.id}
                    onClick={() =>
                      decidir(p, aprovarProfissional, {
                        titulo: `Aprovar ${p.nome}?`,
                        detalhe: 'O perfil passa a aparecer para os alunos.',
                        acao: 'Aprovar cadastro',
                      })
                    }
                  >
                    Aprovar
                  </button>
                )}
                {p.aprovacao !== 'RECUSADO' && (
                  <button
                    type="button"
                    className={base.botaoSec}
                    disabled={ocupado === p.id}
                    onClick={() =>
                      decidir(p, recusarProfissional, {
                        titulo: `Recusar ${p.nome}?`,
                        detalhe: 'O perfil some da lista pública.',
                        acao: 'Recusar cadastro',
                      })
                    }
                  >
                    Recusar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <LiberarEncerramentos />

      <AvisosPorEmail />

      {janela}
    </section>
  )
}
