import { useState } from 'react'
import type { Exercicio } from '../api/treino'
import base from '../styles/base.module.css'
import { Check } from './Ajuste'
import Boneco from './Boneco'
import estilos from './EscolherExercicios.module.css'
import { Lupa } from './Icones'
import { Janela } from './Janela'

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Janela de escolher exercícios do catálogo: busca pelo nome (sem ligar para acento), filtro por grupo e vários de
 * uma vez. Os que já estão na ficha aparecem marcados e não dão para escolher de novo.
 */
export function EscolherExercicios({
  aberta,
  catalogo,
  naFicha,
  aoFechar,
  aoEscolher,
}: {
  aberta: boolean
  catalogo: Exercicio[]
  naFicha: Set<number>
  aoFechar: () => void
  aoEscolher: (exercicios: Exercicio[]) => void
}) {
  return (
    <Janela aberta={aberta} titulo="Adicionar exercícios" aoFechar={aoFechar}>
      <Conteudo catalogo={catalogo} naFicha={naFicha} aoEscolher={aoEscolher} />
    </Janela>
  )
}

function Conteudo({
  catalogo,
  naFicha,
  aoEscolher,
}: {
  catalogo: Exercicio[]
  naFicha: Set<number>
  aoEscolher: (exercicios: Exercicio[]) => void
}) {
  const [texto, setTexto] = useState('')
  const [grupo, setGrupo] = useState<string | null>(null)
  // Na ordem em que foram escolhidos: é a ordem em que entram na ficha.
  const [escolhidos, setEscolhidos] = useState<number[]>([])

  const grupos = [...new Set(catalogo.map((ex) => ex.categoria))]
  const termos = semAcento(texto).split(/\s+/).filter(Boolean)
  const visiveis = catalogo.filter(
    (ex) => (grupo === null || ex.categoria === grupo) && termos.every((termo) => semAcento(ex.nome).includes(termo)),
  )

  const alternar = (id: number) =>
    setEscolhidos((atuais) => (atuais.includes(id) ? atuais.filter((outro) => outro !== id) : [...atuais, id]))

  const quantos = escolhidos.length

  return (
    <div className={estilos.escolher}>
      <label className={estilos.campoBusca}>
        <Lupa />
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar exercício"
          aria-label="Buscar exercício"
          data-foco-inicial
        />
      </label>

      <div className={estilos.grupos} role="group" aria-label="Grupo muscular">
        <button type="button" aria-pressed={grupo === null} onClick={() => setGrupo(null)}>
          Todos
        </button>
        {grupos.map((nome) => (
          <button key={nome} type="button" aria-pressed={grupo === nome} onClick={() => setGrupo(nome)}>
            {nome}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <p className={estilos.dica}>
          Nenhum exercício com esse nome{grupo && ` em ${grupo}`}.
        </p>
      ) : (
        <ul className={estilos.lista}>
          {visiveis.map((ex) => {
            const jaEsta = naFicha.has(ex.id)
            const marcado = escolhidos.includes(ex.id)
            return (
              <li key={ex.id}>
                <button
                  type="button"
                  aria-pressed={jaEsta ? undefined : marcado}
                  disabled={jaEsta}
                  onClick={() => alternar(ex.id)}
                >
                  <Boneco nome={ex.nome} aparelho={ex.aparelho} className={base.aparelho} />
                  <span className={estilos.textos}>
                    <span className={estilos.nome}>{ex.nome}</span>
                    <span className={estilos.detalhe}>{jaEsta ? 'Já está na ficha' : ex.categoria}</span>
                  </span>
                  <span className={marcado || jaEsta ? `${estilos.caixa} ${estilos.marcada}` : estilos.caixa} aria-hidden="true">
                    {(marcado || jaEsta) && <Check />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className={estilos.rodape}>
        <button
          type="button"
          className={base.botao}
          disabled={quantos === 0}
          onClick={() => aoEscolher(escolhidos.map((id) => catalogo.find((ex) => ex.id === id)!))}
        >
          {quantos === 0 ? 'Escolha os exercícios' : quantos === 1 ? 'Adicionar 1 exercício' : `Adicionar ${quantos} exercícios`}
        </button>
      </div>
    </div>
  )
}
