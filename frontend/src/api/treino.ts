import { api } from './client'

/** Repetições (com ou sem carga) ou tempo, como a prancha e o cardio. */
export type Medida = 'REPETICOES' | 'TEMPO'
export type TipoDeSerie = 'NORMAL' | 'AQUECIMENTO' | 'FALHA' | 'DROP'
/** Quem montou a ficha: o treinador, o próprio aluno ou o gerador de treino do app. */
export type Origem = 'TREINADOR' | 'ALUNO' | 'APP'

/** `aparelho`: o desenho do aparelho (components/Aparelho.tsx), ou null. */
export type Exercicio = { id: number; nome: string; categoria: string; medida: Medida; aparelho: string | null }

/** Uma série feita: o que o aluno fez de verdade. `numero` é a posição da série no exercício (1, 2, 3...). */
export type Serie = {
  id: number
  exercicioId: number
  numero: number
  tipo: TipoDeSerie
  carga: number
  /** Nos exercícios de tempo, segundos. */
  repeticoes: number
}

/** Uma série prevista na ficha. Nos exercícios de tempo, `repeticoes` são segundos; `carga` 0 é sem carga sugerida. */
export type SerieAlvo = { tipo: TipoDeSerie; repeticoes: number; carga: number }

/** Um exercício dentro da ficha, com as séries previstas uma a uma. */
export type ItemDaFicha = {
  exercicioId: number
  nome: string
  categoria: string
  medida: Medida
  aparelho: string | null
  /** Descanso entre as séries, em segundos. */
  descanso: number
  observacao: string | null
  series: SerieAlvo[]
  /** As séries que o aluno fez neste exercício no último treino em que ele apareceu (fora o que está em andamento). */
  anteriores: Serie[]
  /** A maior carga que o aluno já registrou neste exercício, ou null. */
  recorde: number | null
}

export type Ficha = {
  id: number
  nome: string
  origem: Origem
  /** Nas fichas de treinador, o nome dele; null se a conta não existe mais. */
  autor: string | null
  exercicios: ItemDaFicha[]
  /**
   * Ficha de um treinador que não acompanha mais o aluno. Fica até o treinador novo montar a primeira ficha dele,
   * e o aluno pode apagá-la (mas não mudar).
   */
  deTreinadorAnterior: boolean
}

export type Treino = {
  id: number
  fichaId: number
  fichaNome: string
  iniciadoEm: string
  /** null enquanto o treino está em andamento. */
  concluidoEm: string | null
  series: Serie[]
}

export type DadosDaFicha = {
  nome: string
  exercicios: { exercicioId: number; descanso: number; observacao: string | null; series: SerieAlvo[] }[]
}

export const listarExercicios = () => api<Exercicio[]>('/api/exercicios')

// Treinador
export const fichasDoAluno = (alunoId: number) => api<Ficha[]>(`/api/alunos/${alunoId}/fichas`)
export const treinosDoAluno = (alunoId: number) => api<Treino[]>(`/api/alunos/${alunoId}/treinos`)
export const criarFicha = (alunoId: number, dados: DadosDaFicha) =>
  api<Ficha>(`/api/alunos/${alunoId}/fichas`, { method: 'POST', body: dados })

// Aluno
export const minhasFichas = () => api<Ficha[]>('/api/treino/fichas')
export const criarMinhaFicha = (dados: DadosDaFicha) => api<Ficha>('/api/treino/fichas', { method: 'POST', body: dados })
export const treinoEmAndamento = async () => (await api<Treino | undefined>('/api/treino/andamento')) ?? null
export const meuHistorico = () => api<Treino[]>('/api/treino/historico')
export const iniciarTreino = (fichaId: number) =>
  api<Treino>(`/api/treino/fichas/${fichaId}/iniciar`, { method: 'POST' })
/** Marca a série `numero` do exercício; marcar de novo a mesma troca os valores. */
export const marcarSerie = (treinoId: number, serie: Omit<Serie, 'id'>) =>
  api<Treino>(`/api/treino/${treinoId}/series`, { method: 'POST', body: serie })
export const desmarcarSerie = (treinoId: number, serieId: number) =>
  api<Treino>(`/api/treino/${treinoId}/series/${serieId}`, { method: 'DELETE' })
export const concluirTreino = (treinoId: number) => api<Treino>(`/api/treino/${treinoId}/concluir`, { method: 'POST' })
export const descartarTreino = (treinoId: number) => api<void>(`/api/treino/${treinoId}`, { method: 'DELETE' })

// Os dois: o treinador muda as fichas de treinador; o aluno, as dele e as do app.
export const salvarFicha = (id: number, dados: DadosDaFicha) =>
  api<Ficha>(`/api/fichas/${id}`, { method: 'PUT', body: dados })
export const apagarFicha = (id: number) => api<void>(`/api/fichas/${id}`, { method: 'DELETE' })

// Gerador de treino do app (aluno)
export type Experiencia = 'INICIANTE' | 'INTERMEDIARIO' | 'AVANCADO'
export type Local = 'ACADEMIA' | 'CASA_HALTERES' | 'CASA'
export type Respostas = { dias: number; experiencia: Experiencia; local: Local; minutos: number }
/** As respostas salvas da última vez (campos nulos se nunca salvou) e o que falta em "Meus dados" para gerar. */
export type EstadoDoGerador = {
  respostas: { [Campo in keyof Respostas]: Respostas[Campo] | null }
  faltam: string[]
}
/** Uma ficha da sugestão, ainda sem id (não foi gravada). */
export type FichaSugerida = Omit<Ficha, 'id'> & { id: null }
export type Sugestao = { fichas: FichaSugerida[]; motivos: string[] }

export const estadoDoGerador = () => api<EstadoDoGerador>('/api/treino/gerador')
export const sugerirTreino = (respostas: Respostas) =>
  api<Sugestao>('/api/treino/gerador', { method: 'POST', body: respostas })
/** `substituir`: tira antes as fichas do próprio aluno (as dele e as do app); as do treinador ficam. */
export const salvarSugestao = (respostas: Respostas, substituir: boolean) =>
  api<Ficha[]>('/api/treino/gerador/salvar', { method: 'POST', body: { ...respostas, substituir } })
