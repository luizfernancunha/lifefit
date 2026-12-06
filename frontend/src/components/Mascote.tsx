import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent, CSSProperties, ImgHTMLAttributes, PointerEvent } from 'react'
import type { Tipo } from '../api/auth'
import batida from '../assets/mascotes/batida.webp'
import nana from '../assets/mascotes/nana.webp'
import zai from '../assets/mascotes/zai.webp'
import estilos from './Mascote.module.css'

/**
 * Mascotes do Life Fit, escolhidos pelo dono em 15/11/2026:
 * Zaí (açaí) no Início e nas telas gerais, Nana (banana) no treino e Batida (coração) na dieta.
 * As imagens 3D foram mandadas pelo dono e recortadas com fundo transparente; em 30/11/2026 a borda roxa que sobrou do
 * recorte foi limpa (os originais estão em assets/mascotes/originais/), e elas servem em qualquer fundo. Elas se mexem
 * só por CSS e só com o mouse em cima (pedido do dono em 15/11/2026); quem pede menos movimento no sistema as vê paradas.
 */
export type QualMascote = 'zai' | 'nana' | 'batida'

const ORDEM: QualMascote[] = ['zai', 'nana', 'batida']

type Ficha = {
  nome: string
  apelido: string
  pular: string
  src: string
  largura: number
  altura: number
  /** Onde fica o meio do corpo, em % da largura da imagem (o braço aberto deixa a imagem torta). */
  centro: number
  /** Sombra no chão: centro e largura, em % da largura da imagem, medidos nos tênis. */
  pes: { centro: number; largura: number }
  movimento: string
  sombra: string
  /** Frases do clique: animação, nunca afirmação sobre os dados da pessoa. */
  frases: string[]
}

const FICHAS: Record<QualMascote, Ficha> = {
  zai: {
    nome: 'Zaí, o açaí',
    apelido: 'A fruta da marca',
    pular: 'Fazer o Zaí pular',
    src: zai,
    largura: 452,
    altura: 506,
    centro: 57,
    pes: { centro: 59, largura: 52 },
    movimento: estilos.flutua,
    sombra: estilos.sombraFlutua,
    frases: [
      'Um passo de cada vez também é progresso.',
      'Constância vence pressa.',
      'Hoje é um bom dia para começar.',
      'Água, treino e comida de verdade. Bora?',
      'Feito é melhor que perfeito.',
      'Cuidar de você também é descansar.',
    ],
  },
  nana: {
    nome: 'Nana, a banana',
    apelido: 'Energia para o treino',
    pular: 'Fazer a Nana pular',
    src: nana,
    largura: 331,
    altura: 586,
    centro: 47.5,
    pes: { centro: 41, largura: 66 },
    movimento: estilos.aquece,
    sombra: estilos.sombraAquece,
    frases: [
      'Mais uma série. Você consegue!',
      'Aquece primeiro, carga depois.',
      'Respira, foca e executa.',
      'Cada repetição conta.',
      'Descanso também faz parte do treino.',
      'Hoje é dia de fazer um pouco melhor que ontem.',
    ],
  },
  batida: {
    nome: 'Batida, o coração',
    apelido: 'O pulso do logo',
    pular: 'Fazer a Batida pular',
    src: batida,
    largura: 596,
    altura: 435,
    centro: 46,
    pes: { centro: 46, largura: 40 },
    movimento: estilos.pulsa,
    sombra: estilos.sombraPulsa,
    frases: [
      'Prato colorido, coração feliz!',
      'Bebeu água hoje? Bora mais um copo.',
      'Uma refeição de cada vez.',
      'Comida de verdade é o melhor combustível.',
      'Registrar o que comeu já é se cuidar.',
      'Constância vale mais que dieta perfeita.',
    ],
  },
}

/** Treinador sempre com a Nana, nutricionista sempre com a Batida; o aluno vê o da seção em que está. */
function mascoteDa(tipo: Tipo, caminho: string): QualMascote {
  if (tipo === 'treinador' || caminho.startsWith('/treino')) return 'nana'
  if (tipo === 'nutricionista' || caminho.startsWith('/dieta')) return 'batida'
  return 'zai'
}

function falaDe(qual: QualMascote, tipo: Tipo, nome: string) {
  const primeiro = nome.trim().split(/\s+/)[0]
  const aluno = tipo === 'aluno'
  if (qual === 'nana') return aluno ? 'Bora dar o gás no treino de hoje?' : 'Bora montar um treino daqueles?'
  if (qual === 'batida') return aluno ? 'Bora manter a constância?' : 'Bora montar um prato colorido?'
  return aluno ? `Oi, ${primeiro}! Bora cuidar de você hoje?` : `Oi, ${primeiro}! Bora cuidar dos seus alunos hoje?`
}

function sortear(frases: string[], atual: string) {
  const outras = frases.filter((f) => f !== atual)
  return outras[Math.floor(Math.random() * outras.length)]
}

function menosMovimento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Movimento só com o mouse em cima: começa ao entrar e, ao sair, termina a volta em curso antes de parar,
 * para não saltar de volta à posição de repouso (o fim de cada volta é a própria posição de repouso).
 * `fimDaVolta` vai no onAnimationIteration do elemento que se mexe.
 */
function useMexerAoPassar() {
  const [mexendo, setMexendo] = useState(false)
  const saiu = useRef(false)
  return {
    mexendo,
    entrar() {
      saiu.current = false
      if (!menosMovimento()) setMexendo(true)
    },
    sair() {
      saiu.current = true
    },
    parar() {
      saiu.current = false
      setMexendo(false)
    },
    fimDaVolta() {
      if (saiu.current) setMexendo(false)
    },
  }
}

/**
 * Painel das telas grandes (a Casca só o monta nelas), direto sobre o fundo da página: começa no mascote da seção e
 * as abas embaixo trocam entre os três. O mascote fica parado e se mexe com o mouse em cima dele, com o balão
 * flutuando junto. Clicar no mascote faz ele pular e trocar a frase; o palco inclina seguindo o mouse.
 */
export function PainelDoMascote({ tipo, caminho, nome, className }: { tipo: Tipo; caminho: string; nome: string; className?: string }) {
  const padrao = mascoteDa(tipo, caminho)
  // A escolha nas abas vale enquanto o mascote da seção é o mesmo; numa seção de outro mascote, volta o dela.
  const [escolha, setEscolha] = useState<{ padrao: QualMascote; qual: QualMascote; direcao: number } | null>(null)
  const [frase, setFrase] = useState<{ qual: QualMascote; texto: string } | null>(null)
  const [pulando, setPulando] = useState(false)
  const palco = useRef<HTMLDivElement>(null)
  // O mascote (com a sombra, no mesmo compasso) e o balão param cada um no fim da própria volta.
  const corpo = useMexerAoPassar()
  const balao = useMexerAoPassar()

  const atual = escolha?.padrao === padrao ? escolha : null
  const qual = atual?.qual ?? padrao
  const ficha = FICHAS[qual]
  const fala = frase?.qual === qual ? frase.texto : falaDe(qual, tipo, nome)

  // As outras imagens já vêm, para a troca pelas abas não piscar.
  useEffect(() => {
    for (const f of Object.values(FICHAS)) new Image().src = f.src
  }, [])

  function mostrar(novo: QualMascote) {
    if (novo === qual) return
    setEscolha({ padrao, qual: novo, direcao: ORDEM.indexOf(novo) > ORDEM.indexOf(qual) ? 1 : -1 })
    setPulando(false)
    corpo.parar()
    balao.parar()
  }

  function passarPorCima() {
    corpo.entrar()
    balao.entrar()
  }

  function sairDeCima() {
    corpo.sair()
    balao.sair()
  }

  function fimDaVoltaDoBalao(e: AnimationEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) balao.fimDaVolta()
  }

  function pular() {
    setFrase({ qual, texto: sortear(ficha.frases, fala) })
    if (!menosMovimento()) setPulando(true)
  }

  function fimDoPulo(e: AnimationEvent<HTMLSpanElement>) {
    if (e.target === e.currentTarget) setPulando(false)
  }

  function inclinar(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || !palco.current || menosMovimento()) return
    const caixa = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - caixa.left) / caixa.width - 0.5
    const y = (e.clientY - caixa.top) / caixa.height - 0.5
    palco.current.style.setProperty('--gira-y', `${(x * 16).toFixed(2)}deg`)
    palco.current.style.setProperty('--gira-x', `${(-y * 12).toFixed(2)}deg`)
  }

  function endireitar() {
    palco.current?.style.removeProperty('--gira-x')
    palco.current?.style.removeProperty('--gira-y')
  }

  const medidas = {
    '--de': `${(atual?.direcao ?? 0) * 28}px`,
    '--desvio': `${50 - ficha.centro}%`,
    '--pes-centro': `${ficha.pes.centro}%`,
    '--pes-largura': `${ficha.pes.largura}%`,
  } as CSSProperties

  return (
    <aside className={className} aria-label="Mascote">
      <div className={estilos.cena} onPointerMove={inclinar} onPointerLeave={endireitar}>
        {/* A boia faz o balão flutuar junto com o mascote; a chave refaz a entrada do balão quando o mascote ou a frase mudam. */}
        <div className={`${estilos.boia} ${balao.mexendo ? estilos.boiando : ''}`} onAnimationIteration={fimDaVoltaDoBalao}>
          <p key={`${qual}-${fala}`} className={`${estilos.fala} ${estilos.falaNoFundo}`}>
            {fala}
          </p>
        </div>

        <div ref={palco} className={estilos.palco}>
          <div className={estilos.brilho} aria-hidden="true" />
          <div
            key={qual}
            className={estilos.troca}
            style={medidas}
            onPointerEnter={passarPorCima}
            onPointerLeave={sairDeCima}
          >
            <span className={`${estilos.chao} ${pulando ? estilos.chaoPulando : ''}`} aria-hidden="true">
              <span className={`${estilos.sombra} ${corpo.mexendo ? ficha.sombra : ''}`} />
            </span>
            <button type="button" className={estilos.botaoMascote} onClick={pular} aria-label={ficha.pular}>
              {/* As voltas do movimento vêm da imagem; o pulo do clique é do próprio span e não se repete. */}
              <span
                className={`${estilos.pulo} ${pulando ? estilos.pulando : ''}`}
                onAnimationEnd={fimDoPulo}
                onAnimationIteration={corpo.fimDaVolta}
              >
                <Mascote qual={qual} className={corpo.mexendo ? ficha.movimento : undefined} />
              </span>
            </button>
          </div>
        </div>

        <div key={`legenda-${qual}`} className={estilos.legenda}>
          <p className={estilos.nome}>{ficha.nome}</p>
          <p className={estilos.apelido}>{ficha.apelido}</p>
        </div>

        <div className={estilos.abas} role="group" aria-label="Escolher mascote">
          {ORDEM.map((q) => (
            <button
              key={q}
              type="button"
              className={estilos.aba}
              aria-pressed={q === qual}
              aria-label={`Mostrar ${FICHAS[q].nome}`}
              onClick={() => mostrar(q)}
            >
              <span />
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}

/**
 * Mascote com a fala num balão ao lado, apontando para ele (usado na página inicial).
 * Pula com o mouse em cima; no celular, um toque faz ele pular uma vez.
 */
export function MascoteQueFala({ qual, fala, className }: { qual: QualMascote; fala: string; className?: string }) {
  const mexe = useMexerAoPassar()
  return (
    <div className={[estilos.queFala, className].filter(Boolean).join(' ')}>
      <p className={`${estilos.fala} ${estilos.falaAoLado}`}>{fala}</p>
      <Mascote
        qual={qual}
        className={mexe.mexendo ? estilos.pulinho : undefined}
        onPointerEnter={mexe.entrar}
        onPointerLeave={mexe.sair}
        onAnimationIteration={mexe.fimDaVolta}
      />
    </div>
  )
}

type PropsDaImagem = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height' | 'alt'>

/** A imagem do mascote; o movimento vem de fora, pela classe, e os eventos passam direto para a imagem. */
export function Mascote({ qual, className, ...resto }: { qual: QualMascote } & PropsDaImagem) {
  const { src, largura, altura } = FICHAS[qual]
  return (
    <img
      src={src}
      width={largura}
      height={altura}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      {...resto}
      className={[estilos.mascote, className].filter(Boolean).join(' ')}
    />
  )
}
