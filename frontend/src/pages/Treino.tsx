import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import {
  apagarFicha,
  descartarTreino,
  iniciarTreino,
  listarExercicios,
  meuHistorico,
  minhasFichas,
  treinoEmAndamento,
} from '../api/treino'
import type { Ficha } from '../api/treino'
import { EM_ABERTO, listarVinculos } from '../api/vinculos'
import type { Vinculo } from '../api/vinculos'
import { Check } from '../components/Ajuste'
import { useConfirmar } from '../components/Confirmar'
import { PulsoDaSemana } from '../components/PulsoDaSemana'
import { TreinosFeitos } from '../components/TreinosFeitos'
import { autoria, diasTreinados, doTreinador, fichaDaVez, kg, resumoDaFicha, tempoDeTreino, volume } from '../fichas'
import type { ResumoDoTreino } from '../fichas'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import { ExecucaoDoTreino } from './ExecucaoDoTreino'
import estilos from './Treino.module.css'

const buscarTudo = () =>
  Promise.all([
    minhasFichas(),
    treinoEmAndamento(),
    meuHistorico(),
    listarExercicios(),
    // Os vínculos só mudam o texto de quando não há ficha; se falharem, a tela segue sem eles.
    listarVinculos().catch((): Vinculo[] => []),
  ])

/**
 * Aluno: as fichas do treinador e as dele (montadas por ele ou sugeridas pelo app), o treino em andamento
 * (`ExecucaoDoTreino`), o resumo logo depois de concluir e os treinos feitos.
 */
export function Treino() {
  const { carga, recarregar } = useCarregar(buscarTudo)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [concluido, setConcluido] = useState<ResumoDoTreino | null>(null)
  // O treino que acabou de ser concluído ou descartado sai da tela antes de a lista recarregar.
  const [encerrado, setEncerrado] = useState<number | null>(null)
  const { confirmar, janela } = useConfirmar()

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando seu treino…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível carregar seu treino.</strong>
        <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    )
  }

  const [fichas, andamento, historico, catalogo, vinculos] = carga.dados
  const aberto = andamento && andamento.id !== encerrado ? andamento : null
  const fichaAberta = aberto ? fichas.find((f) => f.id === aberto.fichaId) : undefined
  const treinados = diasTreinados(historico)

  async function agir(acao: () => Promise<unknown>) {
    setErro(null)
    setOcupado(true)
    try {
      await acao()
      recarregar()
      return true
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
      // Se já havia um treino aberto (em outra aba, por exemplo), ele passa a aparecer aqui.
      recarregar()
      return false
    } finally {
      setOcupado(false)
    }
  }

  async function comecar(ficha: Ficha) {
    setConcluido(null)
    if (await agir(() => iniciarTreino(ficha.id))) window.scrollTo(0, 0)
  }

  async function apagar(ficha: Ficha) {
    const confirmou = await confirmar({
      titulo: `Apagar a ficha "${ficha.nome}"?`,
      detalhe: ficha.deTreinadorAnterior
        ? 'Só o treinador poderia montar de novo. Os treinos já feitos com ela continuam no histórico.'
        : 'Os treinos já feitos com ela continuam no histórico.',
      acao: 'Apagar ficha',
    })
    if (confirmou) await agir(() => apagarFicha(ficha.id))
  }

  function terminou(resumo: ResumoDoTreino | null) {
    if (aberto) setEncerrado(aberto.id)
    setConcluido(resumo)
    recarregar()
    window.scrollTo(0, 0)
  }

  if (aberto && fichaAberta) {
    return (
      <ExecucaoDoTreino key={aberto.id} ficha={fichaAberta} treino={aberto} treinados={treinados} aoTerminar={terminou} />
    )
  }

  const doTreinadorAqui = fichas.filter(doTreinador)
  const minhas = fichas.filter((f) => !doTreinador(f))
  const daVez = fichas.length > 0 ? fichaDaVez(fichas, historico) : undefined

  const cartao = (ficha: Ficha, editavel: boolean) => {
    const proxima = ficha.id === daVez?.id && fichas.length > 1
    return (
      <li key={ficha.id} className={`${base.cartao} ${estilos.ficha}`}>
        <div>
          <div className={estilos.nomeDaFicha}>
            <h3>{ficha.nome}</h3>
            {proxima && <span className={base.etiqueta}>Próxima</span>}
          </div>
          <p className={estilos.autor}>{autoria(ficha, true)}</p>
          <p>{resumoDaFicha(ficha)}</p>
        </div>
        <div className={estilos.acoesDaFicha}>
          <button
            type="button"
            className={ficha.id === daVez?.id ? base.botao : base.botaoSec}
            disabled={ocupado || ficha.exercicios.length === 0}
            onClick={() => comecar(ficha)}
            aria-label={`Começar o treino da ficha ${ficha.nome}`}
          >
            {ficha.id === daVez?.id ? 'Começar treino' : 'Começar'}
          </button>
          {(editavel || ficha.deTreinadorAnterior) && (
            <>
              {editavel && (
                <Link to={`/treino/fichas/${ficha.id}`} className={base.botaoSec} aria-label={`Editar a ficha ${ficha.nome}`}>
                  Editar
                </Link>
              )}
              <button
                type="button"
                className={base.botaoSec}
                disabled={ocupado}
                onClick={() => apagar(ficha)}
                aria-label={`Apagar a ficha ${ficha.nome}`}
              >
                Apagar
              </button>
            </>
          )}
        </div>
      </li>
    )
  }

  return (
    <section>
      <h1 className={base.titulo}>Treino</h1>

      <PulsoDaSemana treinados={treinados} emAndamento={false} />

      {concluido && <Concluido resumo={concluido} aoFechar={() => setConcluido(null)} />}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      {aberto && !fichaAberta && (
        <div className={base.aviso}>
          <strong>Há um treino aberto de uma ficha que não existe mais.</strong>
          <button
            type="button"
            className={base.botaoSec}
            style={{ marginTop: 12 }}
            disabled={ocupado}
            onClick={() => agir(() => descartarTreino(aberto.id))}
          >
            Descartar esse treino
          </button>
        </div>
      )}

      {fichas.length === 0 ? (
        <ComoComecar vinculos={vinculos} />
      ) : (
        <>
          {doTreinadorAqui.length > 0 && (
            <>
              <h2 className={base.subtitulo}>Do treinador</h2>
              {doTreinadorAqui.some((ficha) => ficha.deTreinadorAnterior) && (
                <p className={base.apoio}>
                  As fichas de um treinador que não acompanha mais você continuam aqui até um novo treinador montar as
                  dele. Você pode apagá-las quando quiser.
                </p>
              )}
              <ul className={base.lista}>{doTreinadorAqui.map((ficha) => cartao(ficha, false))}</ul>
            </>
          )}

          <h2 className={base.subtitulo}>Suas fichas</h2>
          <p className={base.apoio}>Montadas por você ou sugeridas pelo app. Só você muda.</p>
          {minhas.length === 0 ? (
            <p className={base.aviso}>
              <strong>Nenhuma ficha sua ainda.</strong>
              Além das fichas do treinador, você pode montar as suas ou pedir uma sugestão ao app.
            </p>
          ) : (
            <ul className={base.lista}>{minhas.map((ficha) => cartao(ficha, true))}</ul>
          )}
          <div className={estilos.novas}>
            <Link to="/treino/fichas/nova" className={base.botaoSec}>
              Nova ficha
            </Link>
            <Link to="/treino/gerar" className={base.botaoSec}>
              Gerar treino
            </Link>
          </div>
        </>
      )}

      <h2 className={base.subtitulo}>Treinos feitos</h2>
      {historico.length === 0 ? (
        <p className={base.aviso}>Nenhum treino concluído ainda.</p>
      ) : (
        <TreinosFeitos treinos={historico} catalogo={catalogo} />
      )}

      {janela}
    </section>
  )
}

/** Sem nenhuma ficha: gerar uma sugestão, montar a própria ou, se quiser, um treinador. */
function ComoComecar({ vinculos }: { vinculos: Vinculo[] }) {
  const treinador = vinculos.find((v) => v.profissional.tipo === 'treinador' && EM_ABERTO.includes(v.status))
  const nome = treinador?.profissional.nome

  return (
    <div className={`${base.cartao} ${estilos.comecar}`}>
      <h2>Monte seu treino</h2>
      <p>
        O app sugere fichas a partir dos seus dados, de quantos dias você quer treinar e de onde vai treinar. Se
        preferir, monte a ficha do seu jeito.
      </p>
      <div className={estilos.acoesDaFicha}>
        <Link to="/treino/gerar" className={base.botao}>
          Gerar meu treino
        </Link>
        <Link to="/treino/fichas/nova" className={base.botaoSec}>
          Montar minha ficha
        </Link>
      </div>
      <p className={estilos.nota}>
        {!treinador ? (
          <>
            Prefere ter um treinador? Com acompanhamento, a ficha vem do profissional.{' '}
            <Link to="/profissionais" className={base.link}>
              Ver profissionais
            </Link>
          </>
        ) : treinador.status === 'PENDENTE' ? (
          `Seu pedido para ${nome} está aguardando resposta. Enquanto isso, você já pode treinar com uma ficha sua.`
        ) : treinador.status === 'AGUARDANDO_PAGAMENTO' ? (
          `${nome} aceitou seu pedido. Depois que o pagamento for confirmado, as fichas do treinador aparecem aqui.`
        ) : (
          `${nome} ainda não montou suas fichas. Enquanto isso, você pode treinar com uma ficha sua.`
        )}
      </p>
    </div>
  )
}

/** Logo depois de concluir: o feito, com a duração, as séries, o volume e os recordes novos. */
function Concluido({ resumo, aoFechar }: { resumo: ResumoDoTreino; aoFechar: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null)
  // O botão de concluir sumiu com o treino: o foco vem para cá, e o leitor de tela anuncia o resumo.
  useEffect(() => titulo.current?.focus(), [])

  return (
    <section className={estilos.concluido} aria-labelledby="titulo-concluido">
      <p className={estilos.concluidoRotulo}>
        <span className={estilos.visto}>
          <Check />
        </span>
        Treino concluído
      </p>
      <h2 id="titulo-concluido" ref={titulo} tabIndex={-1}>
        {resumo.nome}
      </h2>
      <dl className={estilos.numeros}>
        <div>
          <dt>Duração</dt>
          <dd>{tempoDeTreino(resumo.minutos)}</dd>
        </div>
        <div>
          <dt>Séries</dt>
          <dd>{resumo.series}</dd>
        </div>
        {resumo.volume > 0 && (
          <div>
            <dt>Volume</dt>
            <dd>{volume(resumo.volume)}</dd>
          </div>
        )}
      </dl>
      {resumo.recordes.length > 0 && (
        <ul className={estilos.recordes}>
          {resumo.recordes.map((r) => (
            <li key={r.nome}>
              Novo recorde em {r.nome}: {kg(r.carga)} kg
            </li>
          ))}
        </ul>
      )}
      <button type="button" className={estilos.fecharResumo} onClick={aoFechar}>
        Fechar resumo
      </button>
    </section>
  )
}
