import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { NIVEIS, OBJETIVOS } from '../api/diario'
import { dadosDoAluno } from '../api/evolucao'
import type { DadosDoAluno } from '../api/evolucao'
import { apagarFicha, fichasDoAluno, listarExercicios, treinosDoAluno } from '../api/treino'
import type { Ficha } from '../api/treino'
import { listarVinculos } from '../api/vinculos'
import Boneco from '../components/Boneco'
import { useConfirmar } from '../components/Confirmar'
import { TreinosFeitos } from '../components/TreinosFeitos'
import { autoria, doTreinador, kg, resumoDasSeries } from '../fichas'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './FichasDoAluno.module.css'

/**
 * Treinador: os dados do aluno (de "Meus dados"), as fichas de um aluno ativo (as de treinador, que ele monta e
 * muda, e as do próprio aluno, só para ver) e os treinos que o aluno já fez. Montar e mudar uma ficha abre o editor
 * (`EditarFicha.tsx`).
 */
export function FichasDoAluno() {
  const alunoId = Number(useParams().alunoId)
  const buscar = useCallback(
    () =>
      Promise.all([
        fichasDoAluno(alunoId),
        listarExercicios(),
        treinosDoAluno(alunoId),
        listarVinculos(),
        // Os dados só completam a tela; se falharem, o resto segue e o cartão diz que não carregou.
        dadosDoAluno(alunoId).catch((): DadosDoAluno | null => null),
      ]),
    [alunoId],
  )
  const { carga, recarregar } = useCarregar(buscar)
  const [erro, setErro] = useState<string | null>(null)
  const { confirmar, janela } = useConfirmar()

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível abrir as fichas deste aluno.</strong>
        Só dá para montar treino de quem tem acompanhamento ativo com você.{' '}
        <Link to="/alunos" className={base.link}>
          Voltar para alunos
        </Link>
      </div>
    )
  }

  const [fichas, catalogo, treinos, vinculos, dados] = carga.dados
  const aluno = vinculos.find((v) => v.aluno.id === alunoId)?.aluno
  const deTreinador = fichas.filter(doTreinador)
  const doAluno = fichas.filter((f) => !doTreinador(f))

  async function apagar(ficha: Ficha) {
    const confirmou = await confirmar({
      titulo: `Apagar a ficha "${ficha.nome}"?`,
      detalhe:
        'Os treinos já feitos continuam no histórico do aluno. Se houver um treino desta ficha em andamento, ele é descartado.',
      acao: 'Apagar ficha',
    })
    if (!confirmou) return
    setErro(null)
    try {
      await apagarFicha(ficha.id)
      recarregar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível apagar. Tente de novo.')
    }
  }

  return (
    <section>
      <Link to="/alunos" className={base.link}>
        Todos os alunos
      </Link>
      <h1 className={base.titulo} style={{ marginTop: 14 }}>
        Treino de {aluno?.nome ?? 'aluno'}
      </h1>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      <h2 className={base.subtitulo}>Dados do aluno</h2>
      <p className={base.apoio}>Preenchidos pelo aluno em "Meus dados".</p>
      <CartaoDosDados dados={dados} />

      <h2 className={base.subtitulo}>Fichas de treinador</h2>
      <p className={base.apoio}>Você monta e muda estas fichas; o aluno treina com elas no app.</p>
      {deTreinador.some((ficha) => ficha.deTreinadorAnterior) && (
        <p className={base.aviso}>
          <strong>Há fichas de um treinador anterior.</strong>
          Elas saem quando você salvar a primeira ficha sua. Para aproveitar uma, edite e salve: ela passa a ser sua.
        </p>
      )}
      {deTreinador.length === 0 ? (
        <p className={base.aviso}>
          <strong>Nenhuma ficha de treinador ainda.</strong>
          Monte a primeira: o aluno vê no app assim que você salvar.
        </p>
      ) : (
        <ul className={base.lista}>
          {deTreinador.map((ficha) => (
            <CartaoDaFicha key={ficha.id} ficha={ficha}>
              {/* O nome da ficha vai no rótulo: com várias fichas, o leitor de tela ouviria só "Editar, Editar". */}
              <Link
                to={`/alunos/${alunoId}/fichas/${ficha.id}`}
                className={base.botaoSec}
                aria-label={`Editar a ficha ${ficha.nome}`}
              >
                Editar
              </Link>
              <button
                type="button"
                className={base.botaoSec}
                aria-label={`Apagar a ficha ${ficha.nome}`}
                onClick={() => apagar(ficha)}
              >
                Apagar
              </button>
            </CartaoDaFicha>
          ))}
        </ul>
      )}
      <p className={estilos.nova}>
        <Link to={`/alunos/${alunoId}/fichas/nova`} className={base.botao}>
          Nova ficha
        </Link>
      </p>

      {doAluno.length > 0 && (
        <>
          <h2 className={base.subtitulo}>Fichas do próprio aluno</h2>
          <p className={base.apoio}>Montadas pelo aluno ou sugeridas pelo app. Você vê, mas só o aluno muda.</p>
          <ul className={base.lista}>
            {doAluno.map((ficha) => (
              <CartaoDaFicha key={ficha.id} ficha={ficha} />
            ))}
          </ul>
        </>
      )}

      <h2 className={base.subtitulo}>Treinos feitos</h2>
      {treinos.length === 0 ? (
        <p className={base.aviso}>O aluno ainda não concluiu nenhum treino.</p>
      ) : (
        <TreinosFeitos treinos={treinos} catalogo={catalogo} />
      )}

      {janela}
    </section>
  )
}

/** Objetivo, nível de atividade, idade, altura e peso do aluno; o que ele não preencheu aparece como "Não informado". */
function CartaoDosDados({ dados }: { dados: DadosDoAluno | null }) {
  if (!dados) return <p className={base.aviso}>Não foi possível carregar os dados do aluno.</p>

  const linhas: [string, string | null][] = [
    ['Objetivo', dados.objetivo ? OBJETIVOS[dados.objetivo] : null],
    ['Nível de atividade', dados.nivelAtividade ? NIVEIS[dados.nivelAtividade] : null],
    ['Idade', dados.idade != null ? `${dados.idade} anos` : null],
    ['Altura', dados.alturaCm != null ? `${dados.alturaCm} cm` : null],
    ['Peso', dados.peso != null ? `${kg(dados.peso)} kg` : null],
  ]
  if (linhas.every(([, valor]) => valor === null)) {
    return <p className={base.aviso}>O aluno ainda não preencheu "Meus dados".</p>
  }

  return (
    <dl className={`${base.cartao} ${estilos.dados}`}>
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt>{rotulo}</dt>
          <dd className={valor === null ? estilos.semValor : undefined}>{valor ?? 'Não informado'}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A ficha com cada exercício e o resumo das séries ("1 aquecimento + 3 × 12 · 20 kg"). */
function CartaoDaFicha({ ficha, children }: { ficha: Ficha; children?: ReactNode }) {
  return (
    <li className={base.cartao}>
      <div className={estilos.fichaTopo}>
        <div>
          <h3>{ficha.nome}</h3>
          <p className={estilos.autor}>{autoria(ficha, false)}</p>
        </div>
        {children && <div className={estilos.acoes}>{children}</div>}
      </div>
      <ol className={estilos.resumo}>
        {ficha.exercicios.map((ex) => (
          <li key={ex.exercicioId}>
            <Boneco nome={ex.nome} aparelho={ex.aparelho} className={base.aparelho} />
            <span className={estilos.nomeDoExercicio}>{ex.nome}</span>
            <span>{resumoDasSeries(ex.medida, ex.series)}</span>
          </li>
        ))}
      </ol>
    </li>
  )
}
