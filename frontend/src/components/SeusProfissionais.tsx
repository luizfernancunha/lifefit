import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { dispensarAviso, EM_ABERTO, encerrarVinculo, noMesPago } from '../api/vinculos'
import type { Vinculo } from '../api/vinculos'
import { diaEMes, rotuloDoDia } from '../formatos'
import base from '../styles/base.module.css'
import { mensalidade, PAPEL, STATUS } from '../textos'
import type { Carga } from '../useCarregar'
import { Avatar } from './Avatar'
import { useConfirmar } from './Confirmar'
import { HistoricoDeMensalidades } from './HistoricoDeMensalidades'
import { Alerta } from './Icones'
import { IconeDaSecao } from './IconeDaSecao'
import estilos from './SeusProfissionais.module.css'

/*
 * "Seus profissionais" do aluno: os acompanhamentos em aberto (pedido, pagamento, ativo), com cancelar e encerrar,
 * e os avisos de recusa e de encerramento. Aparece no Início e no alto da página Profissionais; quem chama carrega
 * os vínculos (`listarVinculos`) e passa a carga.
 */

const O_QUE_FALTA: Record<Vinculo['status'], string> = {
  PENDENTE: 'O pedido foi enviado. Agora é com o profissional aceitar.',
  AGUARDANDO_PAGAMENTO: 'Pedido aceito. Combine o pagamento da primeira mensalidade com o profissional; o acompanhamento começa quando ele confirmar.',
  ATIVO: 'Acompanhamento em andamento.',
  RECUSADO: '',
  ENCERRADO: '',
}

/**
 * O que o aluno não perde quando o profissional encerra: as fichas e o plano ficam até um novo profissional da
 * mesma área montar os dele.
 */
const O_QUE_CONTINUA: Record<Vinculo['profissional']['tipo'], string> = {
  treinador: 'As fichas de treino que você já tem continuam no app.',
  nutricionista: 'O plano alimentar que você já tem continua no app.',
}

/** A vaga de cada papel que o aluno ainda não tem (nem pediu): o que o profissional faz e o caminho para escolher. */
const VAGAS: { tipo: Vinculo['profissional']['tipo']; titulo: string; texto: string; icone: 'treino' | 'dieta'; acao: string }[] = [
  {
    tipo: 'treinador',
    titulo: 'Seu treinador',
    texto: 'Monta sua ficha de treino e acompanha seus treinos.',
    icone: 'treino',
    acao: 'Escolher treinador',
  },
  {
    tipo: 'nutricionista',
    titulo: 'Seu nutricionista',
    texto: 'Monta seu plano alimentar e acompanha seu diário.',
    icone: 'dieta',
    acao: 'Escolher nutricionista',
  },
]

/** Dia (AAAA-MM-DD) de uma data e hora vinda da API. */
const diaDe = (dataHora: string) => dataHora.slice(0, 10)

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0]

/**
 * Vínculos de que o aluno precisa ficar sabendo: pedido recusado, ou acompanhamento (ou pedido) encerrado pelo
 * profissional, enquanto o aluno não dispensa o aviso. Encerrado pelo próprio aluno não avisa. Também não avisa
 * se depois disso o aluno já fez outro pedido ao mesmo profissional: o aviso ficou velho.
 */
function avisosDe(vinculos: Vinculo[]) {
  return vinculos.filter((v) => {
    if (v.avisoVisto) return false
    const foiOProfissional = v.status === 'RECUSADO' || (v.status === 'ENCERRADO' && v.encerradoPor === 'PROFISSIONAL')
    if (!foiOProfissional) return false
    return !vinculos.some((outro) => outro.profissional.id === v.profissional.id && outro.criadoEm > v.criadoEm)
  })
}

type Props = {
  carga: Carga<Vinculo[]>
  recarregar: () => void
  /** Na página Profissionais a lista para escolher já está logo abaixo: some o "Ver profissionais". */
  naPaginaDeProfissionais?: boolean
  /** Na página Profissionais, a vaga mostra a lista daquele papel; sem isto, ela leva para lá (`?papel=`). */
  verPapel?: (tipo: Vinculo['profissional']['tipo']) => void
}

export function SeusProfissionais({ carga, recarregar, naPaginaDeProfissionais = false, verPapel }: Props) {
  const [erro, setErro] = useState<string | null>(null)
  const [encerrando, setEncerrando] = useState<number | null>(null)
  const { confirmar, janela } = useConfirmar()

  async function encerrar(vinculo: Vinculo) {
    const pergunta =
      vinculo.status === 'ATIVO'
        ? {
            titulo: `Encerrar o acompanhamento com ${vinculo.profissional.nome}?`,
            acao: 'Encerrar acompanhamento',
          }
        : {
            // "Cancelar" ao lado de "Cancelar pedido" não diz qual dos dois desiste.
            titulo: `Cancelar o pedido para ${vinculo.profissional.nome}?`,
            acao: 'Cancelar pedido',
            cancelar: 'Manter pedido',
          }
    if (!(await confirmar(pergunta))) return
    setErro(null)
    setEncerrando(vinculo.id)
    try {
      await encerrarVinculo(vinculo.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
    } finally {
      setEncerrando(null)
    }
  }

  const abertos = carga.fase === 'pronto' ? carga.dados.filter((v) => EM_ABERTO.includes(v.status)) : []
  const avisos = carga.fase === 'pronto' ? avisosDe(carga.dados) : []
  const vagas = carga.fase === 'pronto' ? VAGAS.filter((vaga) => !abertos.some((v) => v.profissional.tipo === vaga.tipo)) : []

  return (
    <>
      <h2 className={base.subtitulo}>Seus profissionais</h2>

      {avisos.length > 0 && (
        <Avisos avisos={avisos} recarregar={recarregar} verProfissionais={!naPaginaDeProfissionais} />
      )}

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando…</p>}

      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar seus profissionais.</strong>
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

      {abertos.length > 0 && (
        <ul className={base.lista}>
          {abertos.map((vinculo) => (
            <li key={vinculo.id} className={`${base.cartao} ${base.pessoa}`}>
              <Avatar nome={vinculo.profissional.nome} foto={vinculo.profissional.foto} />
              <div className={base.sobre}>
                <h3>
                  <Link to={`/profissionais/${vinculo.profissional.id}`}>{vinculo.profissional.nome}</Link>
                </h3>
                <p>
                  {PAPEL[vinculo.profissional.tipo]}
                  {vinculo.precoMensal !== null && `, ${mensalidade(vinculo.precoMensal)}`}
                </p>
                <p>
                  {O_QUE_FALTA[vinculo.status]}
                  {noMesPago(vinculo) && vinculo.pagoAte && ` Mês pago até ${diaEMes(vinculo.pagoAte)}.`}
                </p>
              </div>
              <div className={base.acoes}>
                <span className={base.etiqueta}>{STATUS[vinculo.status]}</span>
                <button
                  type="button"
                  className={base.botaoSec}
                  onClick={() => encerrar(vinculo)}
                  disabled={encerrando === vinculo.id}
                >
                  {vinculo.status === 'ATIVO' ? 'Encerrar' : 'Cancelar pedido'}
                </button>
              </div>
              <HistoricoDeMensalidades mensalidades={vinculo.mensalidades} />
            </li>
          ))}
        </ul>
      )}

      {vagas.length > 0 && (
        <ul className={estilos.vagas}>
          {vagas.map((vaga) => (
            <li key={vaga.tipo} className={estilos.vaga}>
              <span className={estilos.vagaIcone}>
                <IconeDaSecao nome={vaga.icone} />
              </span>
              <div>
                <h3>{vaga.titulo}</h3>
                <p>{vaga.texto}</p>
              </div>
              {verPapel ? (
                <button type="button" className={base.botaoSec} onClick={() => verPapel(vaga.tipo)}>
                  {vaga.acao}
                </button>
              ) : (
                <Link to={`/profissionais?papel=${vaga.tipo}`} className={base.botaoSec}>
                  {vaga.acao}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* As vagas já levam à lista; o botão geral fica para quando o aluno tem os dois. */}
      {!naPaginaDeProfissionais && vagas.length === 0 && carga.fase === 'pronto' && (
        <p style={{ marginTop: 20 }}>
          <Link to="/profissionais" className={base.botao}>
            Ver profissionais
          </Link>
        </p>
      )}

      {abertos.some((v) => v.status === 'AGUARDANDO_PAGAMENTO') && (
        <p className={base.apoio}>
          O pagamento ainda não passa pelo app. Você paga direto ao profissional, e ele confirma aqui.
        </p>
      )}

      {janela}
    </>
  )
}

function Avisos({
  avisos,
  recarregar,
  verProfissionais,
}: {
  avisos: Vinculo[]
  recarregar: () => void
  verProfissionais: boolean
}) {
  const [dispensando, setDispensando] = useState<number | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function dispensar(vinculo: Vinculo) {
    setErro(null)
    setDispensando(vinculo.id)
    try {
      await dispensarAviso(vinculo.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível dispensar o aviso. Tente de novo.')
    } finally {
      setDispensando(null)
    }
  }

  return (
    <>
      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      <ul className={base.lista}>
        {avisos.map((vinculo) => {
          const { profissional } = vinculo
          const quando = vinculo.atualizadoEm ? rotuloDoDia(diaDe(vinculo.atualizadoEm)).toLowerCase() : null
          return (
            <li key={vinculo.id} className={`${base.cartao} ${estilos.avisoVinculo}`}>
              <span className={estilos.avisoIcone}>
                <Alerta tamanho={22} />
              </span>
              <div>
                <h3>
                  {vinculo.status === 'RECUSADO'
                    ? `${profissional.nome} recusou seu pedido`
                    : `${profissional.nome} encerrou o acompanhamento`}
                </h3>
                <p>
                  {quando && `Foi ${quando}. `}
                  {vinculo.status === 'RECUSADO'
                    ? 'Você pode pedir de novo ou escolher outro profissional.'
                    : `A conversa com ${primeiroNome(profissional.nome)} foi fechada. ${O_QUE_CONTINUA[profissional.tipo]} Você pode escolher outro profissional quando quiser.`}
                </p>
              </div>
              <div className={estilos.avisoAcoes}>
                <button
                  type="button"
                  className={base.botaoSec}
                  onClick={() => dispensar(vinculo)}
                  disabled={dispensando === vinculo.id}
                >
                  Entendi
                </button>
                {verProfissionais && (
                  <Link to="/profissionais" className={base.botaoSec}>
                    Ver profissionais
                  </Link>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
