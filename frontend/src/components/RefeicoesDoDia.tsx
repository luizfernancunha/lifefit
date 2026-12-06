import { useId, useState } from 'react'
import type { ItemDoDia, RefeicaoDoDia } from '../api/diario'
import almoco from '../assets/refeicoes/almoco.webp'
import cafeDaManha from '../assets/refeicoes/cafe-da-manha.webp'
import jantar from '../assets/refeicoes/jantar.webp'
import lanche from '../assets/refeicoes/lanche.webp'
import { gramas, inteiro } from '../formatos'
import base from '../styles/base.module.css'
import { Check } from './Ajuste'
import { Fechar, Mais, SetaBaixo } from './Icones'
import estilos from './RefeicoesDoDia.module.css'

type Acoes = {
  aoAdicionar: (refeicao: RefeicaoDoDia) => void
  aoTirar: (item: ItemDoDia, refeicao: RefeicaoDoDia) => void
  aoRegistrarPlano: (refeicao: RefeicaoDoDia) => void
  ocupado: boolean
}

/** As fotos que o dono mandou em 30/11/2026, achadas pelo nome da refeição ("Café da tarde" é lanche). */
const FOTOS: { palavras: string[]; foto: string }[] = [
  { palavras: ['lanche', 'tarde', 'colacao'], foto: lanche },
  { palavras: ['cafe', 'manha', 'desjejum'], foto: cafeDaManha },
  { palavras: ['almoco'], foto: almoco },
  { palavras: ['janta'], foto: jantar },
]

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** Pelo nome; refeição do plano com outro nome ("Pré-treino") vai pelo horário; sem horário, fica sem foto. */
function fotoDa(refeicao: RefeicaoDoDia) {
  const nome = normalizar(refeicao.nome)
  const porNome = FOTOS.find((f) => f.palavras.some((p) => nome.includes(p)))
  if (porNome) return porNome.foto
  if (!refeicao.horario) return null
  const hora = Number(refeicao.horario.slice(0, 2))
  if (hora < 10) return cafeDaManha
  if (hora < 15) return almoco
  if (hora < 18) return lanche
  return jantar
}

function somar(itens: ItemDoDia[]) {
  return itens.reduce(
    (total, item) => ({
      proteina: total.proteina + item.proteina,
      carboidrato: total.carboidrato + item.carboidrato,
      gordura: total.gordura + item.gordura,
    }),
    { proteina: 0, carboidrato: 0, gordura: 0 },
  )
}

/**
 * As refeições de um dia numa linha do tempo (referência do dono de 30/11/2026): um círculo por refeição, cheio com o
 * visto quando já há registro, e um cartão com o nome, as calorias, os macronutrientes e a foto à direita. Tocar no
 * cartão abre o que foi comido, o plano do nutricionista e as ações.
 * Sem `acoes`, só mostra (visão do nutricionista ou dia que não dá mais para mudar), e as refeições com registro já
 * começam abertas.
 */
export function RefeicoesDoDia({ refeicoes, acoes }: { refeicoes: RefeicaoDoDia[]; acoes?: Acoes }) {
  const id = useId()
  const [abertas, setAbertas] = useState<Set<string>>(
    () => new Set(acoes ? [] : refeicoes.filter((r) => r.itens.length > 0).map((r) => r.nome)),
  )

  function alternar(nome: string) {
    setAbertas((atual) => {
      const novas = new Set(atual)
      if (!novas.delete(nome)) novas.add(nome)
      return novas
    })
  }

  return (
    <ol className={estilos.linha}>
      {refeicoes.map((refeicao, i) => {
        const feita = refeicao.itens.length > 0
        const plano = refeicao.plano
        const kcalDoPlano = plano !== null && plano.alimentos.length > 0 ? plano.kcal : null
        const planoVisivel = plano !== null && (plano.alimentos.length > 0 || Boolean(plano.observacao))
        // Quem só olha uma refeição vazia e sem plano não tem o que abrir.
        const temDetalhes = acoes !== undefined || feita || planoVisivel
        const aberta = temDetalhes && abertas.has(refeicao.nome)
        const foto = fotoDa(refeicao)
        const detalhes = `${id}-${i}`

        const resumo = (
          <>
            <span className={estilos.texto}>
              {/* Os espaços entre as partes separam as palavras para quem usa leitor de tela. */}
              <span className={estilos.nome}>
                <span className={estilos.nomeTexto}>
                  {refeicao.nome}{' '}
                  {refeicao.horario && <span className={estilos.horario}>{refeicao.horario}</span>}
                </span>
                {temDetalhes && (
                  <span className={estilos.seta}>
                    <SetaBaixo tamanho={18} />
                  </span>
                )}
              </span>{' '}
              {feita ? (
                <>
                  <span className={estilos.kcal}>
                    <strong>{inteiro(refeicao.kcal)}</strong>
                    {kcalDoPlano !== null ? ` de ${inteiro(kcalDoPlano)} kcal` : ' kcal'}
                  </span>{' '}
                  <Macros {...somar(refeicao.itens)} />
                </>
              ) : (
                <span className={estilos.kcal}>
                  {kcalDoPlano !== null ? `No plano: ${inteiro(kcalDoPlano)} kcal` : 'Nada registrado'}
                </span>
              )}
            </span>
            {foto && (
              <span className={estilos.foto}>
                <img src={foto} alt="" />
              </span>
            )}
          </>
        )

        return (
          <li key={refeicao.nome} className={estilos.passo}>
            <span className={feita ? `${estilos.marca} ${estilos.feita}` : estilos.marca} aria-hidden="true">
              {feita && <Check />}
            </span>

            <div className={aberta ? `${estilos.cartao} ${estilos.aberto}` : estilos.cartao}>
              <h3 className={estilos.cabeca}>
                {temDetalhes ? (
                  <button
                    type="button"
                    className={estilos.resumo}
                    aria-expanded={aberta}
                    aria-controls={detalhes}
                    onClick={() => alternar(refeicao.nome)}
                  >
                    {resumo}
                  </button>
                ) : (
                  <span className={estilos.resumo}>{resumo}</span>
                )}
              </h3>

              {temDetalhes && (
                <div id={detalhes} className={estilos.detalhes} hidden={!aberta}>
                  {feita && (
                    <ul className={estilos.itens}>
                      {refeicao.itens.map((item) => (
                        <li key={item.id}>
                          <span className={estilos.alimento}>{item.nome}</span>
                          <span className={estilos.detalhe}>
                            {gramas(item.gramas)} · {inteiro(item.kcal)} kcal
                          </span>
                          {acoes && (
                            <button
                              type="button"
                              className={estilos.tirar}
                              onClick={() => acoes.aoTirar(item, refeicao)}
                              disabled={acoes.ocupado}
                              aria-label={`Tirar ${item.nome} de ${refeicao.nome}`}
                            >
                              <Fechar tamanho={18} />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {plano && planoVisivel && (
                    <div className={estilos.plano}>
                      <p className={estilos.planoTitulo}>No plano</p>
                      {plano.alimentos.length > 0 && (
                        <ul>
                          {plano.alimentos.map((a, j) => (
                            <li key={j}>
                              {a.nome} <span>{gramas(a.gramas)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {plano.observacao && <p className={estilos.observacao}>{plano.observacao}</p>}
                    </div>
                  )}

                  {acoes && (
                    <div className={estilos.acoes}>
                      <button
                        type="button"
                        className={`${base.botaoSec} ${estilos.adicionar}`}
                        onClick={() => acoes.aoAdicionar(refeicao)}
                        disabled={acoes.ocupado}
                      >
                        <Mais tamanho={18} /> Adicionar alimento
                      </button>
                      {kcalDoPlano !== null && (
                        <button
                          type="button"
                          className={base.botaoSec}
                          onClick={() => acoes.aoRegistrarPlano(refeicao)}
                          disabled={acoes.ocupado}
                        >
                          Registrar o do plano
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** "P 30 g | C 60 g | G 20 g", com o nome inteiro para quem usa leitor de tela. */
function Macros({ proteina, carboidrato, gordura }: { proteina: number; carboidrato: number; gordura: number }) {
  return (
    <span className={estilos.macros}>
      <Macro letra="P" nome="proteína" g={proteina} />{' '}
      <Macro letra="C" nome="carboidrato" g={carboidrato} />{' '}
      <Macro letra="G" nome="gordura" g={gordura} />
    </span>
  )
}

function Macro({ letra, nome, g }: { letra: string; nome: string; g: number }) {
  return (
    <span className={estilos.macro}>
      <span className={estilos.letra} aria-hidden="true">
        {letra}
      </span>
      <span className={estilos.soLeitor}>{nome}</span> {inteiro(g)} g
    </span>
  )
}
