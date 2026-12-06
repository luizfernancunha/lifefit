/* Regras e textos das fichas de treino, usados pelo aluno e pelo treinador. */

import type { Ficha, ItemDaFicha, Medida, Serie, SerieAlvo, TipoDeSerie, Treino } from './api/treino'

const KG = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const VOLUME = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** 17.5 vira "17,5". */
export const kg = (n: number) => KG.format(n)

/** 4320 vira "4.320 kg". */
export const volume = (n: number) => `${VOLUME.format(n)} kg`

/** O que cada tipo de série quer dizer; a letra aparece no lugar do número da série. */
export const TIPOS: Record<TipoDeSerie, { letra: string | null; nome: string; explicacao: string }> = {
  NORMAL: { letra: null, nome: 'Normal', explicacao: 'Série de trabalho.' },
  AQUECIMENTO: { letra: 'A', nome: 'Aquecimento', explicacao: 'Mais leve, antes das séries de trabalho.' },
  FALHA: { letra: 'F', nome: 'Até a falha', explicacao: 'Até não conseguir fazer mais uma repetição com boa técnica.' },
  DROP: { letra: 'D', nome: 'Drop-set', explicacao: 'Logo depois da anterior, com menos carga e sem descanso.' },
}

export const ORDEM_DOS_TIPOS: TipoDeSerie[] = ['NORMAL', 'AQUECIMENTO', 'FALHA', 'DROP']

/**
 * O que aparece no lugar de cada série: as normais numeradas entre elas (1, 2, 3), as outras pela letra (A, F, D).
 * Assim um aquecimento antes não empurra a numeração.
 */
export function marcasDasSeries(series: { tipo: TipoDeSerie }[]) {
  let normais = 0
  return series.map((s) => TIPOS[s.tipo].letra ?? String(++normais))
}

const NOME_DA_SERIE: Record<Exclude<TipoDeSerie, 'NORMAL'>, string> = {
  AQUECIMENTO: 'série de aquecimento',
  FALHA: 'série até a falha',
  DROP: 'drop-set',
}

/** Nome de cada série, em minúsculas, para os rótulos: "série 2", "série de aquecimento", "drop-set". */
export function nomesDasSeries(series: { tipo: TipoDeSerie }[]) {
  let normais = 0
  return series.map((s) => (s.tipo === 'NORMAL' ? `série ${++normais}` : NOME_DA_SERIE[s.tipo]))
}

/** 30 vira "30 s"; 90, "1 min 30 s"; 1200, "20 min". */
export function duracao(segundos: number) {
  const min = Math.floor(segundos / 60)
  const s = segundos % 60
  if (min === 0) return `${s} s`
  return s === 0 ? `${min} min` : `${min} min ${s} s`
}

/** 90 vira "1:30", para os campos de tempo. */
export const relogio = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`

/**
 * "1:30" vira 90; "45", 45 (segundos). No teclado de números do celular não há dois-pontos, então "1,30" e "1.30"
 * também valem 1:30 (com dois dígitos depois da vírgula). Texto que não é tempo vira null.
 */
export function lerTempo(texto: string) {
  const limpo = texto.trim()
  const partes = /^(\d{1,3}):([0-5]?\d)$/.exec(limpo) ?? /^(\d{1,3})[.,]([0-5]\d)$/.exec(limpo)
  if (partes) return Number(partes[1]) * 60 + Number(partes[2])
  return /^\d{1,4}$/.test(limpo) ? Number(limpo) : null
}

const KG_CAMPO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false })

/** 17.5 vira "17,5" e 1000, "1000" (sem o ponto de milhar), para os campos de carga. */
export const kgCampo = (n: number) => KG_CAMPO.format(n)

/** "17,5" ou "17.5" viram 17.5; vazio vira 0; texto que não é número vira null. */
export function lerCarga(texto: string) {
  const limpo = texto.trim()
  if (limpo === '') return 0
  // Com vírgula, o ponto é de milhar ("1.000,5"); sem vírgula, o ponto é a casa decimal ("17.5").
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  return /^\d+(\.\d+)?$/.test(normal) ? Number(normal) : null
}

/** O valor de uma série como texto: "12", ou o tempo nos exercícios de tempo. */
export const valorDaSerie = (medida: Medida, repeticoes: number) => (medida === 'TEMPO' ? duracao(repeticoes) : String(repeticoes))

/** "60 kg × 8", "8" (sem carga) ou "30 s": uma série feita, para o "da última vez". */
export function textoDaFeita(medida: Medida, serie: Pick<Serie, 'carga' | 'repeticoes'>) {
  if (medida === 'TEMPO') return duracao(serie.repeticoes)
  return serie.carga > 0 ? `${kg(serie.carga)} kg × ${serie.repeticoes}` : `${serie.repeticoes} repetições`
}

/**
 * O resumo das séries previstas de um exercício: "3 × 12 · 20 kg", "1 aquecimento + 4 séries: 12, 10, 8, 6",
 * "3 × 12 (1 até a falha)", "20 min".
 */
export function resumoDasSeries(medida: Medida, series: SerieAlvo[]) {
  const aquecimentos = series.filter((s) => s.tipo === 'AQUECIMENTO').length
  const trabalho = series.filter((s) => s.tipo !== 'AQUECIMENTO')
  const partes: string[] = []
  if (trabalho.length > 0) {
    const iguais = trabalho.every((s) => s.repeticoes === trabalho[0].repeticoes)
    const valor = (s: SerieAlvo) => valorDaSerie(medida, s.repeticoes)
    if (iguais && trabalho.length === 1 && medida === 'TEMPO') partes.push(valor(trabalho[0]))
    else if (iguais) partes.push(`${trabalho.length} × ${valor(trabalho[0])}`)
    else partes.push(`${trabalho.length} séries: ${trabalho.map(valor).join(', ')}`)
    const cargas = trabalho.map((s) => s.carga).filter((c) => c > 0)
    if (cargas.length > 0) {
      const menor = Math.min(...cargas)
      const maior = Math.max(...cargas)
      partes.push(menor === maior ? `${kg(menor)} kg` : `${kg(menor)} a ${kg(maior)} kg`)
    }
  }
  let texto = partes.join(' · ')
  const especiais: string[] = []
  const falhas = trabalho.filter((s) => s.tipo === 'FALHA').length
  const drops = trabalho.filter((s) => s.tipo === 'DROP').length
  if (falhas > 0) especiais.push(`${falhas} até a falha`)
  if (drops > 0) especiais.push(`${drops} drop-set${drops > 1 ? 's' : ''}`)
  if (especiais.length > 0) texto += ` (${especiais.join(', ')})`
  if (aquecimentos > 0) {
    const nome = aquecimentos === 1 ? '1 aquecimento' : `${aquecimentos} aquecimentos`
    texto = texto ? `${nome} + ${texto}` : nome
  }
  return texto
}

/** "5 exercícios: Supino reto, Crucifixo e mais 3". */
const LISTA = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })
export function resumoDaFicha(ficha: { exercicios: { nome: string }[] }) {
  const nomes = ficha.exercicios.map((item) => item.nome)
  if (nomes.length === 0) return 'Nenhum exercício na ficha'
  const quantos = `${nomes.length} ${nomes.length === 1 ? 'exercício' : 'exercícios'}`
  const mostrados = nomes.length <= 3 ? LISTA.format(nomes) : `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`
  return `${quantos}: ${mostrados}`
}

/** Quem montou, para mostrar no cartão da ficha. */
export function autoria(ficha: Pick<Ficha, 'origem' | 'autor'>, paraOAluno: boolean) {
  if (ficha.origem === 'APP') return 'Sugerida pelo app'
  if (ficha.origem === 'ALUNO') return paraOAluno ? 'Montada por você' : 'Montada pelo aluno'
  return ficha.autor ? `Montada por ${ficha.autor}` : 'Montada por um treinador'
}

export const doTreinador = (ficha: Pick<Ficha, 'origem'>) => ficha.origem === 'TREINADOR'

/**
 * A ficha da vez: a que vem depois da última feita, dentro do mesmo grupo (as do treinador, ou as do aluno),
 * na ordem de cada um; depois da última, volta para a primeira. Sem treino numa ficha que ainda existe, é a primeira
 * do treinador, ou a primeira do aluno se ele não tem ficha de treinador.
 */
export function fichaDaVez(fichas: Ficha[], historico: Treino[]) {
  const ultimo = historico.find((treino) => fichas.some((f) => f.id === treino.fichaId))
  if (!ultimo) return fichas.find(doTreinador) ?? fichas[0]
  const daUltima = fichas.find((f) => f.id === ultimo.fichaId)!
  const grupo = fichas.filter((f) => doTreinador(f) === doTreinador(daUltima))
  return grupo[(grupo.indexOf(daUltima) + 1) % grupo.length]
}

/** As séries feitas de um exercício neste treino, pelo número da série. */
export function feitasDe(treino: Treino, exercicioId: number) {
  const porNumero = new Map<number, Serie>()
  for (const serie of treino.series) if (serie.exercicioId === exercicioId) porNumero.set(serie.numero, serie)
  return porNumero
}

/**
 * Quanto do treino já foi: séries feitas, o total (as da ficha mais as que o aluno acrescentou e marcou) e o
 * exercício da vez, o primeiro com alguma série da ficha ainda por fazer, com o número dela.
 */
export function andamentoDoTreino(ficha: Ficha, treino: Treino) {
  let total = 0
  let feitas = 0
  let atual: { item: ItemDaFicha; numero: number } | null = null
  for (const item of ficha.exercicios) {
    const marcadas = feitasDe(treino, item.exercicioId)
    const extras = [...marcadas.keys()].filter((n) => n > item.series.length).length
    total += item.series.length + extras
    feitas += marcadas.size
    if (!atual) {
      const falta = item.series.findIndex((_, i) => !marcadas.has(i + 1))
      if (falta >= 0) atual = { item, numero: falta + 1 }
    }
  }
  return { total, feitas, atual }
}

/** Soma de carga × repetições das séries feitas, fora o aquecimento e os exercícios de tempo. */
export function volumeDe(series: Serie[], medidas: Map<number, Medida>) {
  return series
    .filter((s) => s.tipo !== 'AQUECIMENTO' && medidas.get(s.exercicioId) !== 'TEMPO')
    .reduce((soma, s) => soma + s.carga * s.repeticoes, 0)
}

/** Duração entre dois instantes da API, em minutos inteiros (pelo menos 1). */
export function minutosEntre(inicio: string, fim: string | number) {
  const ms = (typeof fim === 'number' ? fim : new Date(fim).getTime()) - new Date(inicio).getTime()
  return Math.max(1, Math.round(ms / 60000))
}

/** 48 vira "48 min"; 75, "1 h 15 min". */
export function tempoDeTreino(minutos: number) {
  if (minutos < 60) return `${minutos} min`
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** A maior carga feita num exercício, fora o aquecimento; 0 se nenhuma série teve carga. */
export const maiorCarga = (series: Serie[], exercicioId: number) =>
  series
    .filter((s) => s.exercicioId === exercicioId && s.tipo !== 'AQUECIMENTO')
    .reduce((maior, s) => Math.max(maior, s.carga), 0)

/**
 * O recorde novo de um exercício neste treino: a maior carga, quando passa da maior de antes. Sem recorde de antes
 * (primeira vez com carga), não conta, senão todo primeiro treino seria só recordes.
 */
export function recordeNovo(item: ItemDaFicha, treino: Treino) {
  if (item.medida === 'TEMPO' || item.recorde === null) return null
  const maior = maiorCarga(treino.series, item.exercicioId)
  return maior > item.recorde ? maior : null
}

/** Uma série feita com o tipo, quando não é normal: "20 kg × 12 (aquecimento)". */
export function textoComTipo(medida: Medida, serie: Serie) {
  const texto = textoDaFeita(medida, serie)
  return serie.tipo === 'NORMAL' ? texto : `${texto} (${TIPOS[serie.tipo].nome.toLowerCase()})`
}

/** Índice do dia na semana, de segunda (0) a domingo (6). */
export const diaDaSemana = (data: Date) => (data.getDay() + 6) % 7

/** Quais dias desta semana (segunda a domingo) tiveram treino concluído. */
export function diasTreinados(historico: Treino[]) {
  const hoje = new Date()
  const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - diaDaSemana(hoje))
  const dias = new Set<number>()
  for (const treino of historico) {
    if (!treino.concluidoEm) continue
    const quando = new Date(treino.concluidoEm)
    if (quando >= segunda) dias.add(diaDaSemana(quando))
  }
  return dias
}

/** O que aparece logo depois de concluir: duração, séries, volume e os recordes novos. */
export type ResumoDoTreino = {
  nome: string
  minutos: number
  series: number
  volume: number
  recordes: { nome: string; carga: number }[]
}

export function resumoDoTreino(ficha: Ficha, treino: Treino): ResumoDoTreino {
  const medidas = new Map(ficha.exercicios.map((item) => [item.exercicioId, item.medida]))
  return {
    nome: treino.fichaNome,
    minutos: minutosEntre(treino.iniciadoEm, treino.concluidoEm ?? Date.now()),
    series: treino.series.length,
    volume: volumeDe(treino.series, medidas),
    recordes: ficha.exercicios.flatMap((item) => {
      const carga = recordeNovo(item, treino)
      return carga === null ? [] : [{ nome: item.nome, carga }]
    }),
  }
}
