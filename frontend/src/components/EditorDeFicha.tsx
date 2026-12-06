import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { DadosDaFicha, Exercicio, Ficha, Medida, SerieAlvo, TipoDeSerie } from '../api/treino'
import { duracao, kgCampo, lerCarga, lerTempo, marcasDasSeries, nomesDasSeries, ORDEM_DOS_TIPOS, relogio, TIPOS } from '../fichas'
import base from '../styles/base.module.css'
import series from '../styles/series.module.css'
import { Check } from './Ajuste'
import Boneco from './Boneco'
import { useConfirmar } from './Confirmar'
import estilos from './EditorDeFicha.module.css'
import { EscolherExercicios } from './EscolherExercicios'
import { Fechar, Mais, SetaEsquerda } from './Icones'
import { Janela } from './Janela'

type LinhaDeSerie = { chave: number; tipo: TipoDeSerie; valor: string; carga: string }

/** Um exercício no editor. `valor` das séries é o texto do campo: repetições, ou tempo ("0:30"). */
type Bloco = {
  chave: number
  exercicioId: number
  nome: string
  categoria: string
  medida: Medida
  aparelho: string | null
  descanso: number
  observacao: string
  comObservacao: boolean
  series: LinhaDeSerie[]
}

/** Onde mostrar um erro: no nome, num exercício (pela chave) ou embaixo, perto do botão de salvar. */
type Erro = { texto: string; onde: 'nome' | number | null }

const DESCANSOS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300]
const MAX_SERIES = 20

let ultimaChave = 0
const novaChave = () => ++ultimaChave

const textoDoValor = (medida: Medida, n: number) => (medida === 'TEMPO' ? relogio(n) : String(n))
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

function blocosDe(ficha: Ficha | null): Bloco[] {
  if (!ficha) return []
  return ficha.exercicios.map((item) => ({
    chave: novaChave(),
    exercicioId: item.exercicioId,
    nome: item.nome,
    categoria: item.categoria,
    medida: item.medida,
    aparelho: item.aparelho,
    descanso: item.descanso,
    observacao: item.observacao ?? '',
    comObservacao: item.observacao !== null,
    series: item.series.map((s) => ({
      chave: novaChave(),
      tipo: s.tipo,
      valor: textoDoValor(item.medida, s.repeticoes),
      carga: s.carga > 0 ? kgCampo(s.carga) : '',
    })),
  }))
}

/** Exercício recém-escolhido: 3 séries de 12, ou de 30 s (prancha), ou 20 min de cardio. */
function blocoNovo(ex: Exercicio): Bloco {
  const tempo = ex.medida === 'TEMPO'
  const cardio = tempo && ex.categoria === 'Cardio'
  const serie = (): LinhaDeSerie => ({ chave: novaChave(), tipo: 'NORMAL', valor: cardio ? '20:00' : tempo ? '0:30' : '12', carga: '' })
  return {
    chave: novaChave(),
    exercicioId: ex.id,
    nome: ex.nome,
    categoria: ex.categoria,
    medida: ex.medida,
    aparelho: ex.aparelho,
    descanso: cardio ? 0 : tempo ? 45 : ex.categoria === 'Abdômen' ? 60 : 90,
    observacao: '',
    comObservacao: false,
    series: cardio ? [serie()] : [serie(), serie(), serie()],
  }
}

/** As opções de descanso, com a da ficha incluída se ela não estiver na lista. */
const opcoesDeDescanso = (atual: number) => (DESCANSOS.includes(atual) ? DESCANSOS : [...DESCANSOS, atual].sort((a, b) => a - b))

const idDoCampo = (bloco: number, serie: number, campo: 'valor' | 'carga') => `serie-${bloco}-${serie}-${campo}`

/**
 * Editor de ficha, o mesmo para o treinador e para o aluno: o nome, os exercícios em cartões (subir, descer,
 * tirar), e em cada um o descanso, uma observação e as séries uma a uma, com tipo (normal, aquecimento, até a
 * falha, drop-set), repetições (ou tempo) e carga. `salvar` grava; deu certo, chama `aoSair`.
 * O "voltar" do alto e o "Cancelar" de baixo perguntam antes de jogar fora o que mudou.
 */
export function EditorDeFicha({
  titulo,
  apoio,
  voltar,
  inicial,
  catalogo,
  salvar,
  aoSair,
}: {
  titulo: string
  apoio?: string
  /** O texto do botão de voltar, no alto: "Voltar para o treino". */
  voltar: string
  inicial: Ficha | null
  catalogo: Exercicio[]
  salvar: (dados: DadosDaFicha) => Promise<unknown>
  aoSair: () => void
}) {
  const [nome, setNome] = useState(inicial?.nome ?? '')
  const [blocos, setBlocos] = useState<Bloco[]>(() => blocosDe(inicial))
  const [mudou, setMudou] = useState(false)
  const [escolhendo, setEscolhendo] = useState(false)
  const [tipoAberto, setTipoAberto] = useState<{ bloco: number; serie: number } | null>(null)
  const [erro, setErro] = useState<Erro | null>(null)
  const [invalido, setInvalido] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const { confirmar, janela } = useConfirmar()

  function mudarBlocos(mudanca: (atuais: Bloco[]) => Bloco[]) {
    setBlocos(mudanca)
    setMudou(true)
  }

  const mudarBloco = (chave: number, mudanca: (bloco: Bloco) => Bloco) =>
    mudarBlocos((atuais) => atuais.map((b) => (b.chave === chave ? mudanca(b) : b)))

  const mudarSerie = (bloco: number, serie: number, mudanca: Partial<LinhaDeSerie>) =>
    mudarBloco(bloco, (b) => ({ ...b, series: b.series.map((s) => (s.chave === serie ? { ...s, ...mudanca } : s)) }))

  function adicionar(exercicios: Exercicio[]) {
    mudarBlocos((atuais) => [...atuais, ...exercicios.map(blocoNovo)])
    setEscolhendo(false)
  }

  function mover(indice: number, passo: -1 | 1) {
    mudarBlocos((atuais) => {
      const destino = indice + passo
      if (destino < 0 || destino >= atuais.length) return atuais
      const copia = [...atuais]
      ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
      return copia
    })
  }

  /** A série nova copia os números da última; só o drop-set continua drop-set. */
  const adicionarSerie = (chave: number) =>
    mudarBloco(chave, (b) => {
      const ultima = b.series.at(-1)
      const nova: LinhaDeSerie = {
        chave: novaChave(),
        tipo: ultima?.tipo === 'DROP' ? 'DROP' : 'NORMAL',
        valor: ultima?.valor ?? (b.medida === 'TEMPO' ? '0:30' : '12'),
        carga: ultima?.carga ?? '',
      }
      return { ...b, series: [...b.series, nova] }
    })

  const tirarSerie = (bloco: number, serie: number) =>
    mudarBloco(bloco, (b) => ({ ...b, series: b.series.filter((s) => s.chave !== serie) }))

  async function sair() {
    if (mudou) {
      const sim = await confirmar({
        titulo: 'Sair sem salvar?',
        detalhe: 'As mudanças nesta ficha se perdem.',
        acao: 'Sair sem salvar',
        cancelar: 'Continuar editando',
      })
      if (!sim) return
    }
    aoSair()
  }

  function falhar(texto: string, onde: Erro['onde'], campo: string | null) {
    setErro({ texto, onde })
    setInvalido(campo)
    if (campo) document.getElementById(campo)?.focus()
    return null
  }

  /** Confere os campos e monta o que vai para a API; com problema, aponta o campo e devolve null. */
  function montar(): DadosDaFicha | null {
    setErro(null)
    setInvalido(null)
    if (!nome.trim()) return falhar('Dê um nome à ficha.', 'nome', 'nome-da-ficha')
    if (blocos.length === 0) return falhar('Adicione ao menos um exercício.', null, null)
    const exercicios: DadosDaFicha['exercicios'] = []
    for (const b of blocos) {
      const nomes = nomesDasSeries(b.series)
      const alvos: SerieAlvo[] = []
      for (const [i, s] of b.series.entries()) {
        let repeticoes: number
        if (b.medida === 'TEMPO') {
          const segundos = lerTempo(s.valor)
          if (segundos === null || segundos < 1 || segundos > 7200) {
            return falhar(`Confira o tempo da ${nomes[i]}: use minutos e segundos, como 0:45.`, b.chave, idDoCampo(b.chave, s.chave, 'valor'))
          }
          repeticoes = segundos
        } else {
          repeticoes = Number(s.valor.trim())
          if (!/^\d+$/.test(s.valor.trim()) || repeticoes < 1 || repeticoes > 200) {
            return falhar(`Confira as repetições da ${nomes[i]}: de 1 a 200.`, b.chave, idDoCampo(b.chave, s.chave, 'valor'))
          }
        }
        const carga = b.medida === 'TEMPO' ? 0 : lerCarga(s.carga)
        if (carga === null || carga > 1000) {
          return falhar(`Confira a carga da ${nomes[i]}: de 0 a 1000 kg, como 17,5.`, b.chave, idDoCampo(b.chave, s.chave, 'carga'))
        }
        alvos.push({ tipo: s.tipo, repeticoes, carga })
      }
      const observacao = b.comObservacao ? b.observacao.trim() : ''
      exercicios.push({ exercicioId: b.exercicioId, descanso: b.descanso, observacao: observacao || null, series: alvos })
    }
    return { nome: nome.trim(), exercicios }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const dados = montar()
    if (!dados) return
    setSalvando(true)
    try {
      await salvar(dados)
      aoSair()
    } catch (falha) {
      setErro({ texto: falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.', onde: null })
      setSalvando(false)
    }
  }

  const blocoDoTipo = tipoAberto ? blocos.find((b) => b.chave === tipoAberto.bloco) : undefined
  const indiceDoTipo = blocoDoTipo ? blocoDoTipo.series.findIndex((s) => s.chave === tipoAberto?.serie) : -1
  const serieDoTipo = blocoDoTipo && indiceDoTipo >= 0 ? blocoDoTipo.series[indiceDoTipo] : undefined

  return (
    <section>
      <button type="button" className={estilos.voltar} onClick={sair}>
        <SetaEsquerda tamanho={18} />
        {voltar}
      </button>
      <h1 className={base.titulo}>{titulo}</h1>
      {apoio && <p className={base.apoio}>{apoio}</p>}

      <form className={estilos.editor} onSubmit={enviar} noValidate>
        <label className={base.campo}>
          <span>Nome da ficha</span>
          <input
            id="nome-da-ficha"
            type="text"
            value={nome}
            onChange={(e) => {
              setNome(e.target.value)
              setMudou(true)
            }}
            maxLength={40}
            placeholder="Treino A, Costas e bíceps…"
            aria-invalid={invalido === 'nome-da-ficha' || undefined}
          />
        </label>
        {erro?.onde === 'nome' && (
          <p role="alert" className={base.erro}>
            {erro.texto}
          </p>
        )}

        {blocos.length === 0 ? (
          <p className={base.aviso}>
            <strong>Nenhum exercício ainda.</strong>
            Escolha os exercícios da ficha; depois dá para mudar as séries, o descanso e a ordem.
          </p>
        ) : (
          <ol className={estilos.blocos}>
            {blocos.map((b, i) => {
              const tempo = b.medida === 'TEMPO'
              const marcas = marcasDasSeries(b.series)
              const nomes = nomesDasSeries(b.series)
              const classeDaLinha = tempo ? `${estilos.linha} ${estilos.linhaTempo}` : estilos.linha
              return (
                <li key={b.chave} className={`${base.cartao} ${estilos.bloco}`}>
                  <div className={estilos.blocoTopo}>
                    <div className={estilos.blocoTitulo}>
                      <Boneco nome={b.nome} aparelho={b.aparelho} className={base.aparelho} />
                      <div>
                        <h2 className={estilos.blocoNome}>{b.nome}</h2>
                        <p className={estilos.blocoGrupo}>{b.categoria}</p>
                      </div>
                    </div>
                    <div className={estilos.blocoAcoes}>
                      <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${b.nome}`}>
                        Subir
                      </button>
                      <button
                        type="button"
                        onClick={() => mover(i, 1)}
                        disabled={i === blocos.length - 1}
                        aria-label={`Descer ${b.nome}`}
                      >
                        Descer
                      </button>
                      <button
                        type="button"
                        onClick={() => mudarBlocos((atuais) => atuais.filter((outro) => outro.chave !== b.chave))}
                        aria-label={`Tirar ${b.nome} da ficha`}
                      >
                        Tirar
                      </button>
                    </div>
                  </div>

                  <div className={estilos.opcoes}>
                    <label className={estilos.descanso}>
                      <span>Descanso</span>
                      <select
                        value={b.descanso}
                        onChange={(e) => mudarBloco(b.chave, (x) => ({ ...x, descanso: Number(e.target.value) }))}
                      >
                        {opcoesDeDescanso(b.descanso).map((s) => (
                          <option key={s} value={s}>
                            {s === 0 ? 'Sem descanso' : duracao(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!b.comObservacao && (
                      <button
                        type="button"
                        className={estilos.textoBotao}
                        onClick={() => mudarBloco(b.chave, (x) => ({ ...x, comObservacao: true }))}
                        aria-label={`Adicionar observação em ${b.nome}`}
                      >
                        Adicionar observação
                      </button>
                    )}
                  </div>

                  {b.comObservacao && (
                    <label className={`${base.campo} ${estilos.observacao}`}>
                      <span>Observação</span>
                      <input
                        type="text"
                        value={b.observacao}
                        maxLength={200}
                        onChange={(e) => mudarBloco(b.chave, (x) => ({ ...x, observacao: e.target.value }))}
                        placeholder="Cotovelos junto ao corpo, por exemplo"
                      />
                    </label>
                  )}

                  <div className={estilos.series} role="group" aria-label={`Séries de ${b.nome}`}>
                    <div className={`${classeDaLinha} ${estilos.cabeca}`} aria-hidden="true">
                      <span>Série</span>
                      <span>{tempo ? 'Tempo' : 'Repetições'}</span>
                      {!tempo && <span>Carga, kg</span>}
                      <span />
                    </div>
                    {b.series.map((s, j) => {
                      const idValor = idDoCampo(b.chave, s.chave, 'valor')
                      const idCarga = idDoCampo(b.chave, s.chave, 'carga')
                      return (
                        <div key={s.chave} className={classeDaLinha}>
                          <button
                            type="button"
                            className={`${series.marca} ${estilos.marca}`}
                            data-tipo={s.tipo}
                            onClick={() => setTipoAberto({ bloco: b.chave, serie: s.chave })}
                            aria-label={`${maiuscula(nomes[j])}. Mudar o tipo`}
                          >
                            {marcas[j]}
                          </button>
                          <input
                            id={idValor}
                            className={estilos.numero}
                            type="text"
                            inputMode={tempo ? 'decimal' : 'numeric'}
                            value={s.valor}
                            onChange={(e) => mudarSerie(b.chave, s.chave, { valor: e.target.value })}
                            placeholder={tempo ? '0:30' : '12'}
                            aria-label={`${tempo ? 'Tempo' : 'Repetições'}, ${nomes[j]}`}
                            aria-invalid={invalido === idValor || undefined}
                          />
                          {!tempo && (
                            <input
                              id={idCarga}
                              className={estilos.numero}
                              type="text"
                              inputMode="decimal"
                              value={s.carga}
                              onChange={(e) => mudarSerie(b.chave, s.chave, { carga: e.target.value })}
                              placeholder="—"
                              aria-label={`Carga em kg, ${nomes[j]}`}
                              aria-invalid={invalido === idCarga || undefined}
                            />
                          )}
                          <button
                            type="button"
                            className={estilos.tirar}
                            onClick={() => tirarSerie(b.chave, s.chave)}
                            disabled={b.series.length === 1}
                            aria-label={`Tirar a ${nomes[j]}`}
                          >
                            <Fechar tamanho={18} />
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {erro?.onde === b.chave && (
                    <p role="alert" className={base.erro}>
                      {erro.texto}
                    </p>
                  )}

                  <button
                    type="button"
                    className={estilos.maisSerie}
                    onClick={() => adicionarSerie(b.chave)}
                    disabled={b.series.length >= MAX_SERIES}
                    aria-label={`Adicionar série em ${b.nome}`}
                  >
                    <Mais tamanho={18} />
                    Adicionar série
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        <button type="button" className={estilos.adicionar} onClick={() => setEscolhendo(true)}>
          <Mais />
          Adicionar exercícios
        </button>

        {blocos.some((b) => b.series.some((s) => s.tipo !== 'NORMAL')) && (
          <p className={estilos.legenda}>
            {ORDEM_DOS_TIPOS.filter((tipo) => TIPOS[tipo].letra)
              .map((tipo) => `${TIPOS[tipo].letra}: ${TIPOS[tipo].nome.toLowerCase()}`)
              .join(' · ')}
          </p>
        )}

        {erro && erro.onde === null && (
          <p role="alert" className={base.erro}>
            {erro.texto}
          </p>
        )}

        <div className={estilos.botoes}>
          <button type="submit" className={base.botao} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar ficha'}
          </button>
          <button type="button" className={base.botaoSec} onClick={sair}>
            Cancelar
          </button>
        </div>
      </form>

      {/* Fora do formulário: um Enter na busca de exercícios não pode salvar a ficha. */}
      <EscolherExercicios
        aberta={escolhendo}
        catalogo={catalogo}
        naFicha={new Set(blocos.map((b) => b.exercicioId))}
        aoFechar={() => setEscolhendo(false)}
        aoEscolher={adicionar}
      />

      <Janela pequena aberta={serieDoTipo !== undefined} titulo="Tipo da série" aoFechar={() => setTipoAberto(null)}>
        {blocoDoTipo && serieDoTipo && (
          <>
            <p className={estilos.tipoDe}>
              {blocoDoTipo.nome}, {nomesDasSeries(blocoDoTipo.series)[indiceDoTipo]}
            </p>
            <div className={estilos.tipos}>
              {ORDEM_DOS_TIPOS.map((tipo) => {
                const atual = serieDoTipo.tipo === tipo
                return (
                  <button
                    key={tipo}
                    type="button"
                    aria-pressed={atual}
                    data-foco-inicial={atual ? '' : undefined}
                    onClick={() => {
                      mudarSerie(blocoDoTipo.chave, serieDoTipo.chave, { tipo })
                      setTipoAberto(null)
                    }}
                  >
                    <span className={`${series.marca} ${estilos.marca}`} data-tipo={tipo} aria-hidden="true">
                      {TIPOS[tipo].letra ?? '1'}
                    </span>
                    <span className={estilos.tipoTexto}>
                      <strong>{TIPOS[tipo].nome}</strong>
                      <span>{TIPOS[tipo].explicacao}</span>
                    </span>
                    <span className={estilos.tipoVisto} aria-hidden="true">
                      {atual && <Check />}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className={estilos.botoesDoTipo}>
              <button type="button" className={base.botaoSec} onClick={() => setTipoAberto(null)}>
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
