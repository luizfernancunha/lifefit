import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { buscarMeuPerfilProfissional } from '../api/profissionais'
import {
  aceitarPedido,
  confirmarPagamento,
  desfazerMensalidade,
  encerrarVinculo,
  listarVinculos,
  noMesPago,
  recusarPedido,
  registrarMensalidade,
} from '../api/vinculos'
import type { Mensalidade, StatusDoVinculo, Vinculo } from '../api/vinculos'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { AvisoDeEmail } from '../components/AvisoDeEmail'
import { useConfirmar } from '../components/Confirmar'
import type { Pergunta } from '../components/Confirmar'
import { FaleComAEquipe } from '../components/FaleComAEquipe'
import { HistoricoDeMensalidades } from '../components/HistoricoDeMensalidades'
import { Alerta } from '../components/Icones'
import { diaEMes } from '../formatos'
import base from '../styles/base.module.css'
import { mensalidade } from '../textos'
import { useCarregar } from '../useCarregar'
import estilos from './Alunos.module.css'

const GRUPOS: { status: StatusDoVinculo; titulo: string; vazio: string }[] = [
  { status: 'PENDENTE', titulo: 'Pedidos para responder', vazio: 'Nenhum pedido esperando resposta.' },
  { status: 'AGUARDANDO_PAGAMENTO', titulo: 'Aceitos, aguardando pagamento', vazio: '' },
  { status: 'ATIVO', titulo: 'Alunos ativos', vazio: 'Você ainda não tem alunos ativos.' },
]

/** Até quando o mês pago iria com mais uma mensalidade: 30 dias depois do fim do atual, ou de hoje se já venceu. */
function novoPagoAte(vinculo: Vinculo) {
  const agora = Date.now()
  const fim = vinculo.pagoAte ? new Date(vinculo.pagoAte).getTime() : 0
  return new Date(Math.max(fim, agora) + 30 * 24 * 60 * 60 * 1000).toISOString()
}

/** Treinador e nutricionista: pedidos que chegaram, quem ainda vai pagar e quem já é aluno. */
export function Alunos() {
  const { usuario } = useAuth()
  const { carga, recarregar } = useCarregar(listarVinculos)
  // Sem mensalidade, o profissional aprovado não aparece para os alunos (decidido pelo dono em 30/11/2026).
  const perfil = useCarregar(buscarMeuPerfilProfissional)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<number | null>(null)
  const { confirmar, janela } = useConfirmar()
  if (!usuario) return null

  async function agir(vinculo: Vinculo, acao: (id: number) => Promise<unknown>, pergunta?: Pergunta) {
    if (pergunta && !(await confirmar(pergunta))) return
    setErro(null)
    setOcupado(vinculo.id)
    try {
      await acao(vinculo.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
    } finally {
      setOcupado(null)
    }
  }

  function perguntaDoDesfazer(vinculo: Vinculo, m: Mensalidade): Pergunta {
    const depois = m.primeira
      ? `O acompanhamento de ${vinculo.aluno.nome} volta a aguardar pagamento.`
      : `O mês pago volta a ir até ${diaEMes(m.pagoAteAntes ?? m.pagoAte)}.`
    return {
      titulo: `Desfazer a mensalidade registrada em ${diaEMes(m.registradaEm)}?`,
      detalhe: `${depois} O registro continua na lista, marcado como desfeito, e ${vinculo.aluno.nome} também vê.`,
      acao: 'Desfazer mensalidade',
    }
  }

  // Alguém no mês pago sem liberação: só a equipe pode liberar o encerramento antes do fim.
  const presoNoMesPago = carga.fase === 'pronto' && carga.dados.some((v) => noMesPago(v) && !v.encerramentoLiberado)

  return (
    <section>
      <h1 className={base.titulo}>Alunos</h1>

      <AvisoDeEmail />

      {usuario.aprovacao === 'PENDENTE' && (
        <div className={base.aviso} role="status">
          <strong>Seu cadastro está em análise.</strong>
          <p>
            A equipe do Life Fit confere seu registro profissional. Até lá seu perfil não aparece para os alunos, mas
            você já pode preencher a apresentação e a mensalidade em <Link to="/conta">sua conta</Link>.
          </p>
          <FaleComAEquipe frase="Dúvida sobre a análise? Fale com a equipe do Life Fit." />
        </div>
      )}
      {usuario.aprovacao === 'RECUSADO' && (
        <div className={base.aviso} role="status">
          <strong>Seu cadastro não foi aprovado.</strong>
          <p>Seu perfil não aparece para os alunos.</p>
          <FaleComAEquipe frase="Se o registro informado estava errado, fale com a equipe do Life Fit." />
        </div>
      )}
      {usuario.aprovacao === 'APROVADO' && perfil.carga.fase === 'pronto' && perfil.carga.dados.precoMensal === null && (
        <div className={base.aviso} role="status">
          <strong>Seu perfil ainda não aparece para os alunos.</strong>
          <p>
            Falta definir sua mensalidade em <Link to="/conta">sua conta</Link>. Depois disso, você aparece na lista e
            passa a receber pedidos.
          </p>
        </div>
      )}

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}

      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar seus alunos.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      {carga.fase === 'pronto' &&
        GRUPOS.map((grupo) => {
          const vinculos = carga.dados.filter((v) => v.status === grupo.status)
          if (vinculos.length === 0 && !grupo.vazio) return null
          return (
            <div key={grupo.status}>
              <h2 className={base.subtitulo}>{grupo.titulo}</h2>
              {vinculos.length === 0 ? (
                <p className={base.aviso}>{grupo.vazio}</p>
              ) : (
                <ul className={base.lista}>
                  {vinculos.map((vinculo) => {
                    const valendo = noMesPago(vinculo)
                    const vencida = vinculo.status === 'ATIVO' && vinculo.pagoAte !== null && !valendo
                    return (
                    <li key={vinculo.id} className={`${base.cartao} ${base.pessoa}`}>
                      <Avatar nome={vinculo.aluno.nome} foto={vinculo.aluno.foto} />
                      <div className={base.sobre}>
                        <h3>{vinculo.aluno.nome}</h3>
                        {vinculo.precoMensal !== null && <p>{mensalidade(vinculo.precoMensal)}</p>}
                        {valendo && vinculo.pagoAte && !vinculo.encerramentoLiberado && (
                          <p>Mês pago até {diaEMes(vinculo.pagoAte)}. Você pode encerrar a partir dessa data.</p>
                        )}
                        {valendo && vinculo.pagoAte && vinculo.encerramentoLiberado && (
                          <p>
                            Mês pago até {diaEMes(vinculo.pagoAte)}. A equipe do Life Fit liberou você para encerrar
                            antes dessa data.
                          </p>
                        )}
                        {vencida && vinculo.pagoAte && (
                          <p className={estilos.vencida}>
                            <Alerta tamanho={18} />
                            <span>A mensalidade venceu em {diaEMes(vinculo.pagoAte)}.</span>
                          </p>
                        )}
                      </div>
                      <div className={`${base.acoes} ${estilos.acoesEmbaixo}`}>
                        {vinculo.status === 'PENDENTE' ? (
                          <>
                            <button
                              type="button"
                              className={base.botao}
                              onClick={() => agir(vinculo, aceitarPedido)}
                              disabled={ocupado === vinculo.id}
                            >
                              Aceitar
                            </button>
                            <button
                              type="button"
                              className={base.botaoSec}
                              onClick={() =>
                                agir(vinculo, recusarPedido, {
                                  titulo: `Recusar o pedido de ${vinculo.aluno.nome}?`,
                                  acao: 'Recusar pedido',
                                })
                              }
                              disabled={ocupado === vinculo.id}
                            >
                              Recusar
                            </button>
                          </>
                        ) : (
                          <>
                            {vinculo.status === 'ATIVO' && usuario.tipo === 'treinador' && (
                              <Link to={`/alunos/${vinculo.aluno.id}/fichas`} className={base.botao}>
                                Fichas de treino
                              </Link>
                            )}
                            {vinculo.status === 'ATIVO' && usuario.tipo === 'nutricionista' && (
                              <Link to={`/alunos/${vinculo.aluno.id}/dieta`} className={base.botao}>
                                Dieta
                              </Link>
                            )}
                            {vinculo.status === 'ATIVO' && (
                              <Link to={`/alunos/${vinculo.aluno.id}/evolucao`} className={base.botaoSec}>
                                Evolução
                              </Link>
                            )}
                            {vinculo.status === 'AGUARDANDO_PAGAMENTO' && (
                              <button
                                type="button"
                                className={base.botao}
                                onClick={() =>
                                  agir(vinculo, confirmarPagamento, {
                                    titulo: `Confirmar que ${vinculo.aluno.nome} pagou a primeira mensalidade?`,
                                    detalhe: 'O acompanhamento começa agora.',
                                    acao: 'Confirmar pagamento',
                                  })
                                }
                                disabled={ocupado === vinculo.id}
                              >
                                Confirmar pagamento
                              </button>
                            )}
                            {vinculo.podeRegistrarMensalidade && (
                              <button
                                type="button"
                                // Amarelo só quando venceu: aí registrar é a vez de fazer.
                                className={vencida ? base.botao : base.botaoSec}
                                onClick={() =>
                                  agir(vinculo, registrarMensalidade, {
                                    titulo: `Registrar mais uma mensalidade de ${vinculo.aluno.nome}?`,
                                    detalhe: `Confirme só depois de receber. O mês pago passa a ir até ${diaEMes(novoPagoAte(vinculo))}, e até lá você não pode encerrar o acompanhamento.`,
                                    acao: 'Registrar mensalidade',
                                  })
                                }
                                disabled={ocupado === vinculo.id}
                              >
                                Registrar mensalidade
                              </button>
                            )}
                            {vinculo.profissionalPodeEncerrar && (
                              <button
                                type="button"
                                className={base.botaoSec}
                                onClick={() =>
                                  agir(vinculo, encerrarVinculo, {
                                    titulo: `Encerrar o acompanhamento de ${vinculo.aluno.nome}?`,
                                    acao: 'Encerrar acompanhamento',
                                  })
                                }
                                disabled={ocupado === vinculo.id}
                              >
                                Encerrar
                              </button>
                            )}
                          </>
                        )}
                      </div>
                      <HistoricoDeMensalidades
                        mensalidades={vinculo.mensalidades}
                        desfazer={(m) => agir(vinculo, desfazerMensalidade, perguntaDoDesfazer(vinculo, m))}
                        ocupado={ocupado === vinculo.id}
                      />
                    </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}

      {presoNoMesPago && (
        <FaleComAEquipe frase="Precisa encerrar um acompanhamento antes do fim do mês pago? Fale com a equipe do Life Fit." />
      )}

      <p className={base.apoio}>
        O pagamento ainda não passa pelo app: combine a mensalidade direto com o aluno e confirme aqui quando receber,
        a primeira em "Confirmar pagamento" e as seguintes em "Registrar mensalidade". Registrou por engano? O último
        registro pode ser desfeito por pouco tempo, na lista de mensalidades do aluno. Alunos só conseguem pedir
        acompanhamento depois que você define a mensalidade em <Link to="/conta">sua conta</Link>.
      </p>

      {janela}
    </section>
  )
}
