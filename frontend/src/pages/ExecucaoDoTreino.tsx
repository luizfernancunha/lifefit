import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { concluirTreino, descartarTreino, desmarcarSerie, marcarSerie } from '../api/treino'
import type { Ficha, ItemDaFicha, Serie, SerieAlvo, TipoDeSerie, Treino } from '../api/treino'
import { Check } from '../components/Ajuste'
import Boneco from '../components/Boneco'
import { useConfirmar } from '../components/Confirmar'
import { Mais } from '../components/Icones'
import { PulsoDaSemana } from '../components/PulsoDaSemana'
import {
  andamentoDoTreino,
  duracao,
  feitasDe,
  kg,
  kgCampo,
  lerCarga,
  lerTempo,
  marcasDasSeries,
  nomesDasSeries,
  recordeNovo,
  relogio,
  resumoDasSeries,
  resumoDoTreino,
  tempoDeTreino,
  textoDaFeita,
} from '../fichas'
import type { ResumoDoTreino } from '../fichas'
import base from '../styles/base.module.css'
import series from '../styles/series.module.css'
import estilos from './ExecucaoDoTreino.module.css'

/** O servidor aceita até 30 séries por exercício num treino (as da ficha mais as que o aluno acrescenta). */
const MAX_SERIES = 30

type Linha = {
  numero: number
  tipo: TipoDeSerie
  /** A série prevista na ficha; nas que o aluno acrescentou, não há. */
  alvo: SerieAlvo | undefined
  feita: Serie | undefined
  /** A mesma série (pelo número) no último treino com este exercício. */
  anterior: Serie | undefined
}
/** O que o aluno digitou numa série ainda não marcada; o que ele não mexeu segue os valores iniciais. */
type Rascunho = { carga?: string; valor?: string }
type Descanso = { fim: number; total: number }
type Erro = { texto: string; exercicioId: number | null }

const chave = (exercicioId: number, numero: number) => `${exercicioId}-${numero}`
const idDoCampo = (exercicioId: number, numero: number, campo: 'carga' | 'valor') => `treino-${exercicioId}-${numero}-${campo}`
const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
const textoDoValor = (tempo: boolean, n: number) => (tempo ? relogio(n) : String(n))

/** As linhas de um exercício: as séries da ficha, as que o aluno acrescentou agora e as a mais já marcadas. */
function linhasDe(item: ItemDaFicha, treino: Treino, acrescentadas: number): Linha[] {
  const feitas = feitasDe(treino, item.exercicioId)
  const quantas = Math.min(MAX_SERIES, Math.max(item.series.length, acrescentadas, ...feitas.keys()))
  return Array.from({ length: quantas }, (_, i) => {
    const numero = i + 1
    const alvo = item.series.at(i)
    const feita = feitas.get(numero)
    return {
      numero,
      tipo: feita?.tipo ?? alvo?.tipo ?? 'NORMAL',
      alvo,
      feita,
      anterior: item.anteriores.find((s) => s.numero === numero),
    }
  })
}

/**
 * Onde os campos começam numa série ainda não marcada. Carga: a da mesma série no treino anterior; senão a sugerida
 * pela ficha; senão a da última série marcada hoje neste exercício; senão vazio (sem carga). Repetições (ou tempo):
 * as da ficha; nas séries a mais, as da última série da ficha.
 */
function valoresIniciais(item: ItemDaFicha, linha: Linha, linhas: Linha[]) {
  const tempo = item.medida === 'TEMPO'
  const alvo = linha.alvo ?? item.series.at(-1)
  const ultimaDeHoje = linhas.filter((l) => l.feita && l.numero < linha.numero).at(-1)?.feita
  const carga =
    linha.anterior?.carga ?? (alvo && alvo.carga > 0 ? alvo.carga : undefined) ?? ultimaDeHoje?.carga ?? 0
  const repeticoes = alvo?.repeticoes ?? ultimaDeHoje?.repeticoes ?? linha.anterior?.repeticoes ?? (tempo ? 30 : 10)
  return { carga: carga > 0 ? kgCampo(carga) : '', valor: textoDoValor(tempo, repeticoes) }
}

/**
 * Aluno: o treino em andamento, como uma tabela por exercício (série, o que fez da última vez, carga, repetições e o
 * visto). Marcar uma série grava na hora e começa o descanso do exercício; tocar no visto de novo desmarca.
 * `aoTerminar` recebe o resumo ao concluir, ou null ao descartar.
 */
export function ExecucaoDoTreino({
  ficha,
  treino: inicial,
  treinados,
  aoTerminar,
}: {
  ficha: Ficha
  treino: Treino
  treinados: Set<number>
  aoTerminar: (resumo: ResumoDoTreino | null) => void
}) {
  const [treino, setTreino] = useState(inicial)
  const [rascunhos, setRascunhos] = useState<Record<string, Rascunho>>({})
  // Quantas linhas cada exercício mostra quando o aluno acrescenta séries (só nesta tela).
  const [acrescentadas, setAcrescentadas] = useState<Record<number, number>>({})
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<Erro | null>(null)
  const [invalido, setInvalido] = useState<string | null>(null)
  const [descanso, setDescanso] = useState<Descanso | null>(null)
  // Texto para leitor de tela: série marcada, recorde, fim do descanso.
  const [aviso, setAviso] = useState('')
  const { confirmar, janela } = useConfirmar()

  const progresso = andamentoDoTreino(ficha, treino)
  const tudoFeito = progresso.atual === null

  const acabarDescanso = useCallback(() => {
    setDescanso(null)
    setAviso('Descanso acabou.')
  }, [])

  function escrever(k: string, campo: keyof Rascunho, texto: string) {
    setRascunhos((atuais) => ({ ...atuais, [k]: { ...atuais[k], [campo]: texto } }))
  }

  function falhar(texto: string, exercicioId: number, campo: string) {
    setErro({ texto, exercicioId })
    setInvalido(campo)
    document.getElementById(campo)?.focus()
  }

  function falhou(falha: unknown, exercicioId: number | null) {
    setErro({
      texto: falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Confira a conexão e tente de novo.',
      exercicioId,
    })
  }

  async function alternar(item: ItemDaFicha, linha: Linha, linhas: Linha[], nome: string) {
    setErro(null)
    setInvalido(null)
    const tempo = item.medida === 'TEMPO'
    const k = chave(item.exercicioId, linha.numero)

    if (linha.feita) {
      const feita = linha.feita
      setOcupado(true)
      try {
        setTreino(await desmarcarSerie(treino.id, feita.id))
        // Os números voltam para os campos, para corrigir e marcar de novo; a linha não some.
        setRascunhos((atuais) => ({
          ...atuais,
          [k]: { carga: feita.carga > 0 ? kgCampo(feita.carga) : '', valor: textoDoValor(tempo, feita.repeticoes) },
        }))
        setAcrescentadas((atuais) => ({ ...atuais, [item.exercicioId]: Math.max(atuais[item.exercicioId] ?? 0, linhas.length) }))
        setAviso(`${maiuscula(nome)} de ${item.nome} desmarcada.`)
      } catch (falha) {
        falhou(falha, item.exercicioId)
      } finally {
        setOcupado(false)
      }
      return
    }

    const iniciais = valoresIniciais(item, linha, linhas)
    const textoDaCarga = rascunhos[k]?.carga ?? iniciais.carga
    const textoDoCampo = (rascunhos[k]?.valor ?? iniciais.valor).trim()
    let repeticoes: number
    if (tempo) {
      const segundos = lerTempo(textoDoCampo)
      if (segundos === null || segundos < 1 || segundos > 7200) {
        return falhar(`Confira o tempo da ${nome}: use minutos e segundos, como 0:45.`, item.exercicioId, idDoCampo(item.exercicioId, linha.numero, 'valor'))
      }
      repeticoes = segundos
    } else {
      repeticoes = Number(textoDoCampo)
      if (!/^\d+$/.test(textoDoCampo) || repeticoes < 1 || repeticoes > 200) {
        return falhar(`Confira as repetições da ${nome}: de 1 a 200.`, item.exercicioId, idDoCampo(item.exercicioId, linha.numero, 'valor'))
      }
    }
    const carga = tempo ? 0 : lerCarga(textoDaCarga)
    if (carga === null || carga > 1000) {
      return falhar(`Confira a carga da ${nome}: de 0 a 1000 kg, como 17,5.`, item.exercicioId, idDoCampo(item.exercicioId, linha.numero, 'carga'))
    }

    setOcupado(true)
    try {
      const novo = await marcarSerie(treino.id, {
        exercicioId: item.exercicioId,
        numero: linha.numero,
        tipo: linha.tipo,
        carga,
        repeticoes,
      })
      const recordeAntes = recordeNovo(item, treino)
      const recordeAgora = recordeNovo(item, novo)
      setTreino(novo)
      setRascunhos((atuais) => {
        const copia = { ...atuais }
        delete copia[k]
        return copia
      })
      // Descansa depois da série, menos antes de um drop-set (que vem logo em seguida) e no fim do treino.
      const proxima = linhas.find((l) => l.numero === linha.numero + 1)
      const descansa = item.descanso > 0 && proxima?.tipo !== 'DROP' && andamentoDoTreino(ficha, novo).atual !== null
      setDescanso(descansa ? { fim: Date.now() + item.descanso * 1000, total: item.descanso } : null)
      setAviso(
        [
          `${maiuscula(nome)} de ${item.nome} marcada.`,
          recordeAgora !== null && recordeAgora !== recordeAntes && `Novo recorde: ${kg(recordeAgora)} kg.`,
          descansa && `Descanso de ${duracao(item.descanso)}.`,
        ]
          .filter(Boolean)
          .join(' '),
      )
    } catch (falha) {
      falhou(falha, item.exercicioId)
    } finally {
      setOcupado(false)
    }
  }

  async function concluir() {
    const faltam = progresso.total - progresso.feitas
    if (faltam > 0) {
      const sim = await confirmar({
        titulo: 'Concluir com séries sem marcar?',
        detalhe: `${faltam === 1 ? 'Falta 1 série' : `Faltam ${faltam} séries`}. Só as marcadas entram no histórico.`,
        acao: 'Concluir treino',
        cancelar: 'Voltar ao treino',
      })
      if (!sim) return
    }
    setErro(null)
    setOcupado(true)
    try {
      aoTerminar(resumoDoTreino(ficha, await concluirTreino(treino.id)))
    } catch (falha) {
      falhou(falha, null)
      setOcupado(false)
    }
  }

  async function descartar() {
    const sim = await confirmar({
      titulo: 'Descartar este treino?',
      detalhe: 'As séries marcadas nele serão apagadas.',
      acao: 'Descartar treino',
    })
    if (!sim) return
    setErro(null)
    setOcupado(true)
    try {
      await descartarTreino(treino.id)
      aoTerminar(null)
    } catch (falha) {
      falhou(falha, null)
      setOcupado(false)
    }
  }

  return (
    <section>
      <header className={estilos.bloco}>
        <p className={estilos.rotulo}>Treino em andamento</p>
        <h1>{ficha.nome}</h1>
        <p className={estilos.andamento}>
          <Decorrido inicio={treino.iniciadoEm} /> · {progresso.feitas} de {progresso.total}{' '}
          {progresso.total === 1 ? 'série' : 'séries'}
        </p>
        <PulsoDaSemana treinados={treinados} emAndamento />
      </header>

      <ol className={estilos.exercicios}>
        {ficha.exercicios.map((item) => {
          const tempo = item.medida === 'TEMPO'
          const linhas = linhasDe(item, treino, acrescentadas[item.exercicioId] ?? 0)
          const marcas = marcasDasSeries(linhas)
          const nomes = nomesDasSeries(linhas)
          const recorde = recordeNovo(item, treino)
          const completo = item.series.every((_, i) => linhas[i]?.feita)
          return (
            <li key={item.exercicioId} className={`${base.cartao} ${estilos.exercicio}`}>
              <div className={estilos.topo}>
                <Boneco nome={item.nome} aparelho={item.aparelho} className={base.aparelhoGrande} animar />
                <div className={estilos.titulo}>
                  <h2>{item.nome}</h2>
                  <p className={estilos.receita}>
                    {resumoDasSeries(item.medida, item.series)} ·{' '}
                    {item.descanso > 0 ? `descanso de ${duracao(item.descanso)}` : 'sem descanso'}
                  </p>
                </div>
                {completo && (
                  <span className={estilos.completo}>
                    <Check />
                    Feito
                  </span>
                )}
              </div>
              {item.observacao && <p className={estilos.observacao}>{item.observacao}</p>}
              {recorde !== null && (
                <p className={estilos.recorde}>
                  <Check />
                  Novo recorde: {kg(recorde)} kg
                </p>
              )}

              <table className={tempo ? `${estilos.tabela} ${estilos.tabelaTempo}` : estilos.tabela}>
                <thead>
                  <tr>
                    <th scope="col">Série</th>
                    <th scope="col">Anterior</th>
                    {!tempo && <th scope="col">kg</th>}
                    <th scope="col">
                      {tempo ? (
                        'Tempo'
                      ) : (
                        <>
                          <span aria-hidden="true">Rep.</span>
                          <span className={series.soLeitor}>Repetições</span>
                        </>
                      )}
                    </th>
                    <th scope="col">
                      <span className={series.soLeitor}>Feita</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((linha, i) => {
                    const k = chave(item.exercicioId, linha.numero)
                    const feita = linha.feita
                    const iniciais = valoresIniciais(item, linha, linhas)
                    const carga = feita ? (feita.carga > 0 ? kgCampo(feita.carga) : '') : (rascunhos[k]?.carga ?? iniciais.carga)
                    const valor = feita ? textoDoValor(tempo, feita.repeticoes) : (rascunhos[k]?.valor ?? iniciais.valor)
                    const idCarga = idDoCampo(item.exercicioId, linha.numero, 'carga')
                    const idValor = idDoCampo(item.exercicioId, linha.numero, 'valor')
                    const daVez = progresso.atual?.item.exercicioId === item.exercicioId && progresso.atual.numero === linha.numero
                    return (
                      <tr key={linha.numero} className={feita ? estilos.feita : undefined}>
                        <td>
                          <span className={series.marca} data-tipo={linha.tipo} aria-hidden="true">
                            {marcas[i]}
                          </span>
                          <span className={series.soLeitor}>{maiuscula(nomes[i])}</span>
                        </td>
                        <td className={estilos.anterior}>
                          {linha.anterior ? (
                            textoDaFeita(item.medida, linha.anterior)
                          ) : (
                            <>
                              <span aria-hidden="true">—</span>
                              <span className={series.soLeitor}>Sem registro</span>
                            </>
                          )}
                        </td>
                        {!tempo && (
                          <td>
                            <input
                              id={idCarga}
                              className={estilos.numero}
                              type="text"
                              inputMode="decimal"
                              value={carga}
                              readOnly={feita !== undefined}
                              placeholder="—"
                              onChange={(e) => escrever(k, 'carga', e.target.value)}
                              aria-label={`Carga em kg, ${nomes[i]} de ${item.nome}`}
                              aria-invalid={invalido === idCarga || undefined}
                            />
                          </td>
                        )}
                        <td>
                          <input
                            id={idValor}
                            className={estilos.numero}
                            type="text"
                            inputMode={tempo ? 'decimal' : 'numeric'}
                            value={valor}
                            readOnly={feita !== undefined}
                            onChange={(e) => escrever(k, 'valor', e.target.value)}
                            aria-label={`${tempo ? 'Tempo' : 'Repetições'}, ${nomes[i]} de ${item.nome}`}
                            aria-invalid={invalido === idValor || undefined}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className={daVez ? `${estilos.visto} ${estilos.vez}` : estilos.visto}
                            aria-pressed={feita !== undefined}
                            aria-label={`${maiuscula(nomes[i])} de ${item.nome} feita`}
                            disabled={ocupado}
                            onClick={() => alternar(item, linha, linhas, nomes[i])}
                          >
                            <Check />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              {erro?.exercicioId === item.exercicioId && (
                <p role="alert" className={base.erro}>
                  {erro.texto}
                </p>
              )}

              <button
                type="button"
                className={estilos.maisSerie}
                disabled={linhas.length >= MAX_SERIES}
                onClick={() => setAcrescentadas((atuais) => ({ ...atuais, [item.exercicioId]: linhas.length + 1 }))}
                aria-label={`Adicionar série em ${item.nome}`}
              >
                <Mais tamanho={18} />
                Adicionar série
              </button>
            </li>
          )
        })}
      </ol>

      {erro?.exercicioId === null && (
        <p role="alert" className={base.erro}>
          {erro.texto}
        </p>
      )}

      <div className={estilos.fim}>
        <p>
          {tudoFeito
            ? 'Todas as séries marcadas. Falta concluir.'
            : `${progresso.feitas} de ${progresso.total} ${progresso.total === 1 ? 'série feita' : 'séries feitas'}.`}
        </p>
        <button
          type="button"
          className={tudoFeito ? base.botao : base.botaoSec}
          disabled={ocupado || treino.series.length === 0}
          onClick={concluir}
        >
          Concluir treino
        </button>
        <button type="button" className={base.botaoSec} disabled={ocupado} onClick={descartar}>
          Descartar
        </button>
      </div>

      {descanso && <BarraDeDescanso descanso={descanso} aoMudar={setDescanso} aoAcabar={acabarDescanso} />}
      <p className={series.soLeitor} role="status">
        {aviso}
      </p>
      {janela}
    </section>
  )
}

/** "Começou há 23 min", atualizado a cada 15 s. */
function Decorrido({ inicio }: { inicio: string }) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const relogioDoTreino = setInterval(() => setAgora(Date.now()), 15000)
    return () => clearInterval(relogioDoTreino)
  }, [])
  const minutos = Math.floor((agora - new Date(inicio).getTime()) / 60000)
  return <>{minutos < 1 ? 'Começou agora' : `Começou há ${tempoDeTreino(minutos)}`}</>
}

/** Presa embaixo da tela enquanto o descanso corre: o tempo que falta, menos e mais 15 s, e pular. */
function BarraDeDescanso({
  descanso,
  aoMudar,
  aoAcabar,
}: {
  descanso: Descanso
  aoMudar: (descanso: Descanso | null) => void
  aoAcabar: () => void
}) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const relogioDoDescanso = setInterval(() => setAgora(Date.now()), 250)
    return () => clearInterval(relogioDoDescanso)
  }, [])
  const restante = Math.max(0, Math.ceil((descanso.fim - agora) / 1000))
  useEffect(() => {
    if (restante === 0) aoAcabar()
  }, [restante, aoAcabar])

  return (
    <div className={estilos.descanso} role="group" aria-label="Descanso">
      <p className={estilos.descansoTempo}>
        <span>Descanso</span>
        <strong role="timer">{relogio(restante)}</strong>
      </p>
      <div className={estilos.descansoBotoes}>
        <button
          type="button"
          aria-label="Menos 15 segundos"
          onClick={() => aoMudar({ ...descanso, fim: descanso.fim - 15000 })}
        >
          −15 s
        </button>
        <button
          type="button"
          aria-label="Mais 15 segundos"
          onClick={() => aoMudar({ fim: descanso.fim + 15000, total: descanso.total + 15 })}
        >
          +15 s
        </button>
        <button type="button" onClick={() => aoMudar(null)}>
          Pular
        </button>
      </div>
      <span className={estilos.trilho} aria-hidden="true">
        <i style={{ width: `${Math.min(100, (restante / descanso.total) * 100)}%` }} />
      </span>
    </div>
  )
}
