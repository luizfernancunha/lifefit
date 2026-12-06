import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import {
  abrirConversa,
  apagarParaMim,
  apagarParaTodos,
  editarMensagem,
  enviarMensagem,
  textoDeApagada,
} from '../api/conversas'
import type { Contato, Mensagem, Prazos } from '../api/conversas'
import { Avatar } from '../components/Avatar'
import { useConfirmar } from '../components/Confirmar'
import { Janela } from '../components/Janela'
import { NOME_DO_PAPEL } from '../navegacao'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './Conversas.module.css'

const ATUALIZAR_A_CADA = 4000

const hora = (iso: string) => iso.slice(11, 16)
const dia = (iso: string) => iso.slice(0, 10)
const diaLegivel = (d: string, hoje: string) => (d === hoje ? 'Hoje' : `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`)

/** "15 minutos", "1 hora", "30 segundos". */
function prazoLegivel(segundos: number) {
  if (segundos % 3600 === 0) return segundos === 3600 ? '1 hora' : `${segundos / 3600} horas`
  if (segundos % 60 === 0) return segundos === 60 ? '1 minuto' : `${segundos / 60} minutos`
  return segundos === 1 ? '1 segundo' : `${segundos} segundos`
}

/** A mensagem com a hora, no relógio deste aparelho, em que acaba cada prazo. */
type NaTela = Mensagem & { editarAte: number; apagarAte: number }

const naTela = (m: Mensagem, agora: number): NaTela => ({
  ...m,
  editarAte: agora + m.segundosParaEditar * 1000,
  apagarAte: agora + m.segundosParaApagar * 1000,
})

/**
 * O momento mais recente que a tela já conhece (envio ou mudança). Na atualização ela pede só o que mudou
 * depois dele. As datas vêm todas do servidor, no mesmo formato, então comparar o texto basta.
 */
const maisRecente = (lista: Mensagem[], desde: string | null = null) =>
  lista.reduce<string | null>((maior, m) => {
    const momento = m.alteradaEm ?? m.enviadaEm
    return maior !== null && maior >= momento ? maior : momento
  }, desde)

type Opcoes = { mensagem: NaTela; podeEditar: boolean; podeApagarParaTodos: boolean }

function avisoDePrazo({ mensagem, podeEditar, podeApagarParaTodos }: Opcoes, prazos: Prazos) {
  if (!mensagem.minha || mensagem.apagada || podeEditar) return null
  const editar = prazoLegivel(prazos.editarEmSegundos)
  if (podeApagarParaTodos) return `O prazo de ${editar} para editar já passou.`
  return `Os prazos para editar (${editar}) e para apagar para todos (${prazoLegivel(prazos.apagarEmSegundos)}) já passaram.`
}

const mensagemDaFalha = (falha: unknown, padrao: string) => (falha instanceof ApiError ? falha.message : padrao)

/**
 * Copia para a área de transferência. Se o navegador nega a permissão (acontece em navegadores embutidos),
 * tenta o jeito antigo, com um campo escondido; lança erro se nenhum dos dois der certo.
 */
async function copiarTexto(texto: string) {
  try {
    await navigator.clipboard.writeText(texto)
    return
  } catch {
    // segue para o jeito antigo
  }
  const escondido = document.createElement('textarea')
  escondido.value = texto
  escondido.setAttribute('readonly', '')
  escondido.style.position = 'fixed'
  escondido.style.opacity = '0'
  document.body.append(escondido)
  escondido.select()
  const copiou = document.execCommand('copy')
  escondido.remove()
  if (!copiou) throw new Error('Não copiou.')
}

/** Uma conversa com um contato. Busca o que mudou a cada poucos segundos enquanto a aba está visível. */
export function Conversa() {
  const contatoId = Number(useParams().contatoId)
  const buscar = useCallback(() => abrirConversa(contatoId), [contatoId])
  const { carga } = useCarregar(buscar)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível abrir esta conversa.</strong>
        Só dá para conversar com quem tem acompanhamento em andamento com você.{' '}
        <Link to="/conversas" className={base.link}>
          Ver conversas
        </Link>
      </div>
    )
  }
  const { contato, mensagens, prazos } = carga.dados
  return <Fio key={contatoId} contato={contato} iniciais={mensagens} prazos={prazos} />
}

function Fio({ contato, iniciais, prazos }: { contato: Contato; iniciais: Mensagem[]; prazos: Prazos }) {
  const [mensagens, setMensagens] = useState(() => {
    const agora = Date.now()
    return iniciais.map((m) => naTela(m, agora))
  })
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [situacao, setSituacao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [opcoes, setOpcoes] = useState<Opcoes | null>(null)
  const [editando, setEditando] = useState<NaTela | null>(null)
  const [hoje] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const [marcaInicial] = useState(() => maisRecente(iniciais))
  const { confirmar, janela } = useConfirmar()
  const campo = useRef<HTMLTextAreaElement>(null)
  const fim = useRef<HTMLDivElement>(null)
  const ultimoId = useRef(iniciais.at(-1)?.id ?? 0)
  const marca = useRef(marcaInicial)
  // O que estava escrito no campo antes de começar a editar: volta quando a edição acaba.
  const rascunho = useRef('')

  // Junta o que chegou: mensagem nova entra no fim; a que já está na tela (editada, apagada, ou a que eu
  // mesmo enviei e voltou na atualização) é trocada pela versão nova.
  const juntar = useCallback((novas: Mensagem[]) => {
    if (novas.length === 0) return
    const agora = Date.now()
    setMensagens((atuais) => {
      const porId = new Map(atuais.map((m) => [m.id, m]))
      for (const m of novas) porId.set(m.id, naTela(m, agora))
      return [...porId.values()].sort((a, b) => a.id - b.id)
    })
    ultimoId.current = Math.max(ultimoId.current, ...novas.map((m) => m.id))
    marca.current = maisRecente(novas, marca.current)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return
      abrirConversa(contato.id, { depois: ultimoId.current, alteradas: marca.current }).then(
        (r) => juntar(r.mensagens),
        () => {}, // falha passageira: tenta de novo na próxima volta
      )
    }, ATUALIZAR_A_CADA)
    return () => window.clearInterval(id)
  }, [contato.id, juntar])

  // Rola até o fim quando chega mensagem nova (não quando uma antiga muda ou sai).
  const ultimaNaTela = mensagens.at(-1)?.id
  useEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' })
  }, [ultimaNaTela])

  // Ao começar a editar, o campo recebe o foco com o cursor no fim do texto, e a mensagem que está sendo
  // editada continua à vista (a faixa "Editando mensagem" diminui a lista).
  useEffect(() => {
    const el = campo.current
    if (!editando || !el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
    fim.current?.parentElement?.querySelector(`[data-mensagem="${editando.id}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [editando])

  // "Texto copiado." some sozinho.
  useEffect(() => {
    if (!situacao) return
    const id = window.setTimeout(() => setSituacao(''), 2500)
    return () => window.clearTimeout(id)
  }, [situacao])

  async function enviar(evento?: FormEvent) {
    evento?.preventDefault()
    if (!texto.trim() || enviando) return
    const alvo = editando
    setErro(null)
    setEnviando(true)
    try {
      if (alvo) {
        juntar([await editarMensagem(contato.id, alvo.id, texto)])
        sairDaEdicao()
      } else {
        juntar([await enviarMensagem(contato.id, texto)])
        setTexto('')
      }
    } catch (falha) {
      if (alvo && falha instanceof ApiError && (falha.status === 409 || falha.status === 404)) {
        // Não dá mais para editar (prazo acabou, mensagem apagada): o texto fica no campo, para mandar como nova.
        setEditando(null)
        setMensagens((atuais) => atuais.map((m) => (m.id === alvo.id ? { ...m, editarAte: 0 } : m)))
      }
      setErro(mensagemDaFalha(falha, alvo ? 'Não foi possível salvar. Tente de novo.' : 'Não foi possível enviar. Tente de novo.'))
    } finally {
      setEnviando(false)
    }
  }

  function abrirOpcoes(m: NaTela) {
    const agora = Date.now()
    const daParaMudar = m.minha && !m.apagada
    setOpcoes({
      mensagem: m,
      podeEditar: daParaMudar && agora < m.editarAte,
      podeApagarParaTodos: daParaMudar && agora < m.apagarAte,
    })
  }

  async function copiar(m: NaTela) {
    setOpcoes(null)
    setErro(null)
    try {
      await copiarTexto(m.texto ?? '')
      setSituacao('Texto copiado.')
    } catch {
      setErro('Não foi possível copiar o texto.')
    }
  }

  function comecarEdicao(m: NaTela) {
    if (!editando) rascunho.current = texto
    setOpcoes(null)
    setErro(null)
    setEditando(m)
    setTexto(m.texto ?? '')
  }

  function sairDaEdicao() {
    setEditando(null)
    setTexto(rascunho.current)
    rascunho.current = ''
  }

  async function apagarDeTodos(m: NaTela) {
    setOpcoes(null)
    const sim = await confirmar({
      titulo: 'Apagar esta mensagem para todos?',
      detalhe: `Ela some para você e para ${contato.nome}. No lugar fica o aviso "Mensagem apagada".`,
      acao: 'Apagar para todos',
    })
    if (!sim) return
    setErro(null)
    try {
      juntar([await apagarParaTodos(contato.id, m.id)])
      if (editando?.id === m.id) sairDaEdicao()
    } catch (falha) {
      if (falha instanceof ApiError && falha.status === 409) {
        setMensagens((atuais) => atuais.map((x) => (x.id === m.id ? { ...x, apagarAte: 0 } : x)))
      }
      setErro(mensagemDaFalha(falha, 'Não foi possível apagar. Tente de novo.'))
    }
  }

  async function apagarDaMinhaTela(m: NaTela, aindaDaParaTodos: boolean) {
    setOpcoes(null)
    const sim = await confirmar({
      titulo: 'Apagar esta mensagem só para você?',
      detalhe: m.apagada
        ? 'O aviso sai só da sua tela.'
        : `${contato.nome} continua vendo a mensagem.${aindaDaParaTodos ? ' Para tirar dos dois lados, use "Apagar para todos".' : ''}`,
      acao: 'Apagar para mim',
    })
    if (!sim) return
    setErro(null)
    try {
      await apagarParaMim(contato.id, m.id)
      setMensagens((atuais) => atuais.filter((x) => x.id !== m.id))
      if (editando?.id === m.id) sairDaEdicao()
      // A mensagem saiu da tela, então o foco não tem para onde voltar: vai para o campo.
      campo.current?.focus()
    } catch (falha) {
      setErro(mensagemDaFalha(falha, 'Não foi possível apagar. Tente de novo.'))
    }
  }

  // Enter envia (ou salva a edição); Shift+Enter quebra a linha; Esc desiste da edição.
  function aoTeclar(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      evento.preventDefault()
      void enviar()
    } else if (evento.key === 'Escape' && editando) {
      evento.preventDefault()
      sairDaEdicao()
    }
  }

  const prazo = opcoes && avisoDePrazo(opcoes, prazos)
  const tituloDasOpcoes = !opcoes
    ? ''
    : opcoes.mensagem.apagada
      ? 'Mensagem apagada'
      : opcoes.mensagem.minha
        ? 'Sua mensagem'
        : `Mensagem de ${contato.nome}`

  return (
    <section className={estilos.conversa}>
      <Link to="/conversas" className={`${base.link} ${estilos.voltar}`}>
        Todas as conversas
      </Link>
      <header className={estilos.topo}>
        <Avatar nome={contato.nome} foto={contato.foto} />
        <div>
          <h1>{contato.nome}</h1>
          <span>{NOME_DO_PAPEL[contato.tipo]}</span>
        </div>
      </header>

      <div className={estilos.fio} role="log" aria-live="polite" aria-label={`Mensagens com ${contato.nome}`}>
        {mensagens.length === 0 && <p className={estilos.vazio}>Nenhuma mensagem ainda. Comece a conversa.</p>}
        {mensagens.map((m, i) => {
          const novoDia = i === 0 || dia(mensagens[i - 1].enviadaEm) !== dia(m.enviadaEm)
          const classes = [estilos.balao, m.minha && estilos.minha, m.apagada && estilos.apagada]
          return (
            <div key={m.id} className={estilos.item}>
              {novoDia && <p className={estilos.dia}>{diaLegivel(dia(m.enviadaEm), hoje)}</p>}
              <button
                type="button"
                className={classes.filter(Boolean).join(' ')}
                onClick={() => abrirOpcoes(m)}
                aria-haspopup="dialog"
                data-mensagem={m.id}
              >
                <span className={estilos.soLeitor}>{m.minha ? 'Você' : contato.nome}: </span>
                <span className={estilos.texto}>{m.apagada ? textoDeApagada(m.minha) : m.texto}</span>
                <span className={estilos.rodape}>
                  {m.editada && 'editada · '}
                  <time dateTime={m.enviadaEm}>{hora(m.enviadaEm)}</time>
                </span>
              </button>
            </div>
          )
        })}
        <div ref={fim} className={estilos.fim} />
      </div>

      <form className={estilos.envio} onSubmit={enviar}>
        {erro && (
          <p role="alert" className={base.erro}>
            {erro}
          </p>
        )}
        <p role="status" className={estilos.situacao}>
          {situacao}
        </p>
        {editando && (
          <div className={estilos.edicao}>
            <div>
              <strong>Editando mensagem</strong>
              <span>{editando.texto}</span>
            </div>
            <button type="button" className={base.botaoSec} onClick={sairDaEdicao}>
              Cancelar
            </button>
          </div>
        )}
        <div className={estilos.linhaEnvio}>
          <label className={estilos.soLeitor} htmlFor="mensagem">
            {editando ? 'Novo texto da mensagem' : `Mensagem para ${contato.nome}`}
          </label>
          <textarea
            id="mensagem"
            ref={campo}
            rows={1}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={aoTeclar}
            maxLength={2000}
            placeholder="Escreva uma mensagem"
          />
          <button type="submit" className={base.botao} disabled={enviando || !texto.trim()}>
            {editando ? 'Salvar' : 'Enviar'}
          </button>
        </div>
      </form>

      <Janela pequena aberta={opcoes !== null} titulo={tituloDasOpcoes} aoFechar={() => setOpcoes(null)}>
        {opcoes && (
          <>
            {!opcoes.mensagem.apagada && <p className={estilos.previa}>{opcoes.mensagem.texto}</p>}
            {prazo && <p className={estilos.prazo}>{prazo}</p>}
            <div className={estilos.opcoes}>
              {!opcoes.mensagem.apagada && (
                <button type="button" className={base.botaoSec} onClick={() => void copiar(opcoes.mensagem)} data-foco-inicial>
                  Copiar texto
                </button>
              )}
              {opcoes.podeEditar && (
                <button type="button" className={base.botaoSec} onClick={() => comecarEdicao(opcoes.mensagem)}>
                  Editar
                </button>
              )}
              {opcoes.podeApagarParaTodos && (
                <button type="button" className={base.botaoSec} onClick={() => void apagarDeTodos(opcoes.mensagem)}>
                  Apagar para todos
                </button>
              )}
              <button
                type="button"
                className={base.botaoSec}
                onClick={() => void apagarDaMinhaTela(opcoes.mensagem, opcoes.podeApagarParaTodos)}
                data-foco-inicial={opcoes.mensagem.apagada || undefined}
              >
                Apagar para mim
              </button>
              <button type="button" className={base.botaoSec} onClick={() => setOpcoes(null)}>
                Cancelar
              </button>
            </div>
          </>
        )}
      </Janela>
      {janela}
    </section>
  )
}
