import { useRef, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { meuPerfil, OBJETIVOS } from '../api/diario'
import type { Nivel, Perfil } from '../api/diario'
import { estadoDoGerador, minhasFichas, salvarSugestao, sugerirTreino } from '../api/treino'
import type { EstadoDoGerador, Experiencia, Ficha, FichaSugerida, Local, Respostas, Sugestao } from '../api/treino'
import Boneco from '../components/Boneco'
import { useConfirmar } from '../components/Confirmar'
import { Alerta, SetaEsquerda } from '../components/Icones'
import { doTreinador, kg, resumoDasSeries } from '../fichas'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import { MeusDados } from './Dieta'
import estilos from './GerarTreino.module.css'

const DIAS = [2, 3, 4, 5, 6]
const MINUTOS = [30, 45, 60, 90]

/* Os textos falam do tempo de treino e do lugar, nunca de como a pessoa é (sem adjetivo com gênero). */
const EXPERIENCIAS: { valor: Experiencia; nome: string; detalhe: string }[] = [
  { valor: 'INICIANTE', nome: 'Começando agora', detalhe: 'Nunca treinou, ou está há mais de 6 meses sem treinar.' },
  { valor: 'INTERMEDIARIO', nome: 'De 6 meses a 2 anos', detalhe: 'Já conhece os exercícios básicos.' },
  { valor: 'AVANCADO', nome: 'Mais de 2 anos', detalhe: 'Treina com frequência e conhece bem os exercícios.' },
]

const LOCAIS: { valor: Local; nome: string; detalhe: string }[] = [
  { valor: 'ACADEMIA', nome: 'Academia', detalhe: 'Com aparelhos, barras e halteres.' },
  { valor: 'CASA_HALTERES', nome: 'Em casa, com halteres', detalhe: 'Um par de halteres e, se tiver, um banco.' },
  { valor: 'CASA', nome: 'Em casa, sem equipamento', detalhe: 'Só com o peso do corpo.' },
]

/** A atividade física em palavras que concordam com "atividade", não com a pessoa. */
const ATIVIDADE: Record<Nivel, string> = {
  SEDENTARIO: 'quase nenhuma atividade física',
  LEVE: 'atividade física leve',
  MODERADO: 'atividade física moderada',
  INTENSO: 'atividade física intensa',
  MUITO_INTENSO: 'atividade física muito intensa',
}

const textoDosMinutos = (m: number) => (m < 60 ? `${m} min` : m === 60 ? '1 h' : '1 h 30 min')
const LISTA = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

type Rascunho = EstadoDoGerador['respostas']
const completas = (r: Rascunho): r is Respostas =>
  r.dias !== null && r.experiencia !== null && r.local !== null && r.minutos !== null

const buscar = () => Promise.all([estadoDoGerador(), meuPerfil(), minhasFichas()])

/**
 * Aluno: o gerador de treino do app. Quatro perguntas (dias, tempo de treino, lugar e minutos) mais "Meus dados"
 * viram fichas por regras fixas do servidor (`GeradorDeTreino`). Primeiro mostra a sugestão; só grava ao salvar.
 */
export function GerarTreino() {
  const { carga, recarregar } = useCarregar(buscar)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível abrir o gerador de treino.</strong>
        <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    )
  }

  const [estado, perfil, fichas] = carga.dados
  return <Gerador estado={estado} perfil={perfil} fichas={fichas} recarregar={recarregar} />
}

function Gerador({
  estado,
  perfil,
  fichas,
  recarregar,
}: {
  estado: EstadoDoGerador
  perfil: Perfil
  fichas: Ficha[]
  recarregar: () => void
}) {
  const navegar = useNavigate()
  const [respostas, setRespostas] = useState<Rascunho>(estado.respostas)
  const [sugestao, setSugestao] = useState<{ respostas: Respostas; dados: Sugestao } | null>(null)
  const [dadosAbertos, setDadosAbertos] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const botaoDosDados = useRef<HTMLButtonElement>(null)
  const { confirmar, janela } = useConfirmar()

  const minhas = fichas.filter((f) => !doTreinador(f))
  const temTreinador = fichas.some(doTreinador)
  const faltam = estado.faltam

  async function verSugestao(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    if (faltam.length > 0) {
      setErro(`Preencha seus dados antes: ${faltam.length === 1 ? 'falta' : 'faltam'} ${LISTA.format(faltam)}.`)
      botaoDosDados.current?.focus()
      return
    }
    if (!completas(respostas)) {
      const primeira = respostas.dias === null ? 'dias' : respostas.experiencia === null ? 'experiencia' : respostas.local === null ? 'local' : 'minutos'
      setErro('Responda as quatro perguntas.')
      document.querySelector<HTMLInputElement>(`input[name="${primeira}"]`)?.focus()
      return
    }
    setOcupado(true)
    try {
      const dados = await sugerirTreino(respostas)
      setSugestao({ respostas, dados })
      window.scrollTo(0, 0)
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível montar a sugestão. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }

  async function salvar(substituir: boolean) {
    if (!sugestao) return
    if (substituir) {
      const sim = await confirmar({
        titulo: 'Trocar suas fichas por estas?',
        detalhe: [
          minhas.length === 1 ? 'A ficha que você tem hoje é apagada.' : `As ${minhas.length} fichas que você tem hoje são apagadas.`,
          'Os treinos já feitos continuam no histórico.',
          temTreinador && 'As fichas do treinador não mudam.',
        ]
          .filter(Boolean)
          .join(' '),
        acao: 'Trocar minhas fichas',
      })
      if (!sim) return
    }
    setErro(null)
    setOcupado(true)
    try {
      await salvarSugestao(sugestao.respostas, substituir)
      navegar('/treino')
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
      setOcupado(false)
    }
  }

  const meusDados = (
    <MeusDados
      aberta={dadosAbertos}
      metaDoNutricionista={false}
      aoFechar={() => setDadosAbertos(false)}
      aoSalvar={() => {
        setDadosAbertos(false)
        setErro(null)
        recarregar()
      }}
    />
  )

  if (sugestao) {
    const { fichas: sugeridas, motivos } = sugestao.dados
    const r = sugestao.respostas
    const local = LOCAIS.find((l) => l.valor === r.local)?.nome.toLowerCase()
    const quantas = sugeridas.length === 1 ? 'a ficha' : `as ${sugeridas.length} fichas`
    return (
      <section>
        <button type="button" className={estilos.voltar} onClick={() => setSugestao(null)}>
          <SetaEsquerda tamanho={18} />
          Mudar respostas
        </button>
        <h1 className={base.titulo}>Sua sugestão de treino</h1>
        <p className={base.apoio}>
          {r.dias} dias por semana · {local} · {textoDosMinutos(r.minutos)} por treino
        </p>

        <Cuidado />

        {temTreinador && (
          <p className={base.aviso}>
            <strong>Você tem fichas do treinador.</strong>
            Elas continuam como estão; as sugeridas entram em "Suas fichas". Se ficar em dúvida sobre qual seguir, converse
            com o treinador.
          </p>
        )}

        <ul className={base.lista}>
          {sugeridas.map((ficha) => (
            <CartaoSugerido key={ficha.nome} ficha={ficha} />
          ))}
        </ul>

        <h2 className={base.subtitulo}>Como o app montou</h2>
        <ul className={estilos.motivos}>
          {motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ul>

        {erro && (
          <p role="alert" className={base.erro}>
            {erro}
          </p>
        )}

        <div className={estilos.botoes}>
          {minhas.length === 0 ? (
            <button type="button" className={base.botao} disabled={ocupado} onClick={() => salvar(false)}>
              {ocupado ? 'Salvando…' : `Salvar ${quantas}`}
            </button>
          ) : (
            <>
              <button type="button" className={base.botao} disabled={ocupado} onClick={() => salvar(true)}>
                Trocar minhas fichas por estas
              </button>
              <button type="button" className={base.botaoSec} disabled={ocupado} onClick={() => salvar(false)}>
                Adicionar às minhas fichas
              </button>
            </>
          )}
          <button type="button" className={base.botaoSec} disabled={ocupado} onClick={() => setSugestao(null)}>
            Mudar respostas
          </button>
        </div>

        {meusDados}
        {janela}
      </section>
    )
  }

  return (
    <section>
      <Link to="/treino" className={base.link}>
        Voltar para o treino
      </Link>
      <h1 className={base.titulo} style={{ marginTop: 14 }}>
        Gerar treino
      </h1>
      <p className={base.apoio}>
        Responda quatro perguntas. O app monta as fichas com regras fixas, a partir das respostas e dos seus dados. Você
        vê a sugestão antes de salvar e pode mudar tudo depois.
      </p>

      <SeusDados perfil={perfil} faltam={faltam} botao={botaoDosDados} aoAbrir={() => setDadosAbertos(true)} />

      <form className={estilos.perguntas} onSubmit={verSugestao} noValidate>
        <fieldset className={estilos.pergunta}>
          <legend>Quantos dias por semana você vai treinar?</legend>
          <div className={estilos.pilulas}>
            {DIAS.map((dias) => (
              <label key={dias}>
                <input
                  type="radio"
                  name="dias"
                  checked={respostas.dias === dias}
                  onChange={() => setRespostas({ ...respostas, dias })}
                />
                <span>{dias} dias</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={estilos.pergunta}>
          <legend>Há quanto tempo você faz musculação?</legend>
          <div className={estilos.cartoes}>
            {EXPERIENCIAS.map((opcao) => (
              <label key={opcao.valor}>
                <input
                  type="radio"
                  name="experiencia"
                  checked={respostas.experiencia === opcao.valor}
                  onChange={() => setRespostas({ ...respostas, experiencia: opcao.valor })}
                />
                <span>
                  <strong>{opcao.nome}</strong>
                  {opcao.detalhe}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={estilos.pergunta}>
          <legend>Onde você vai treinar?</legend>
          <div className={estilos.cartoes}>
            {LOCAIS.map((opcao) => (
              <label key={opcao.valor}>
                <input
                  type="radio"
                  name="local"
                  checked={respostas.local === opcao.valor}
                  onChange={() => setRespostas({ ...respostas, local: opcao.valor })}
                />
                <span>
                  <strong>{opcao.nome}</strong>
                  {opcao.detalhe}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={estilos.pergunta}>
          <legend>Quanto tempo você tem para cada treino?</legend>
          <div className={estilos.pilulas}>
            {MINUTOS.map((minutos) => (
              <label key={minutos}>
                <input
                  type="radio"
                  name="minutos"
                  checked={respostas.minutos === minutos}
                  onChange={() => setRespostas({ ...respostas, minutos })}
                />
                <span>{textoDosMinutos(minutos)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {erro && (
          <p role="alert" className={base.erro}>
            {erro}
          </p>
        )}

        <div className={estilos.botoes}>
          <button type="submit" className={faltam.length > 0 ? base.botaoSec : base.botao} disabled={ocupado}>
            {ocupado ? 'Montando…' : 'Ver sugestão'}
          </button>
        </div>
      </form>

      {meusDados}
      {janela}
    </section>
  )
}

/** O que o app sabe da pessoa ("Meus dados", o mesmo da Dieta) e o botão para mudar ou preencher. */
function SeusDados({
  perfil,
  faltam,
  botao,
  aoAbrir,
}: {
  perfil: Perfil
  faltam: string[]
  botao: RefObject<HTMLButtonElement | null>
  aoAbrir: () => void
}) {
  const partes = [
    perfil.idade !== null && `${perfil.idade} anos`,
    perfil.alturaCm !== null && `${perfil.alturaCm} cm`,
    perfil.peso !== null && `${kg(perfil.peso)} kg`,
    perfil.nivelAtividade && ATIVIDADE[perfil.nivelAtividade],
    perfil.objetivo && `objetivo: ${OBJETIVOS[perfil.objetivo].toLowerCase()}`,
  ].filter(Boolean)

  return (
    <div className={`${base.cartao} ${estilos.dados}`}>
      <div>
        <h2>Seus dados</h2>
        {partes.length > 0 && <p>{partes.join(' · ')}</p>}
        {faltam.length > 0 && (
          <p className={estilos.falta}>
            <Alerta tamanho={18} />
            Para sugerir um treino, {faltam.length === 1 ? 'falta' : 'faltam'} {LISTA.format(faltam)}.
          </p>
        )}
      </div>
      <button
        ref={botao}
        type="button"
        className={faltam.length > 0 ? base.botao : base.botaoSec}
        onClick={aoAbrir}
      >
        {faltam.length > 0 ? 'Preencher meus dados' : 'Mudar meus dados'}
      </button>
    </div>
  )
}

/** Uma ficha da sugestão: os exercícios, as séries e a observação de cada um (como adaptar em casa, por exemplo). */
function CartaoSugerido({ ficha }: { ficha: FichaSugerida }) {
  return (
    <li className={base.cartao}>
      <h3 className={estilos.nomeDaFicha}>{ficha.nome}</h3>
      <ol className={estilos.exercicios}>
        {ficha.exercicios.map((ex) => (
          <li key={ex.exercicioId}>
            <Boneco nome={ex.nome} aparelho={ex.aparelho} className={base.aparelho} />
            <span className={estilos.exercicio}>
              {ex.nome}
              {ex.observacao && <small>{ex.observacao}</small>}
            </span>
            <span className={estilos.series}>{resumoDasSeries(ex.medida, ex.series)}</span>
          </li>
        ))}
      </ol>
    </li>
  )
}

/** O aviso de que a sugestão não substitui um profissional. Atenção leva ícone e texto. */
function Cuidado() {
  return (
    <div className={estilos.cuidado}>
      <Alerta />
      <p>
        Este treino é uma sugestão geral, montada por regras fixas do app a partir das suas respostas e dos seus dados.
        Não é uma prescrição de um profissional de educação física. Se você tem dor, lesão ou alguma doença, está em
        gestação ou está há muito tempo sem se exercitar, fale com um médico e com um profissional de educação física
        antes de começar.
      </p>
    </div>
  )
}
