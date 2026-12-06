import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { criarFicha, criarMinhaFicha, fichasDoAluno, listarExercicios, minhasFichas, salvarFicha } from '../api/treino'
import { listarVinculos } from '../api/vinculos'
import { EditorDeFicha } from '../components/EditorDeFicha'
import { autoria, doTreinador } from '../fichas'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'

/** Aluno: ficha nova (`/treino/fichas/nova`) ou uma dele ou do app para mudar (`/treino/fichas/:fichaId`). */
export function EditarMinhaFicha() {
  const { fichaId } = useParams()
  const id = fichaId === undefined ? null : Number(fichaId)
  const navegar = useNavigate()
  const buscar = useCallback(() => Promise.all([minhasFichas(), listarExercicios()]), [])
  const { carga } = useCarregar(buscar)
  const voltar = { para: '/treino', texto: 'Voltar para o treino' }

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') return <Aviso titulo="Não foi possível abrir a ficha." voltar={voltar} />

  const [fichas, catalogo] = carga.dados
  const ficha = id === null ? null : fichas.find((f) => f.id === id)
  if (ficha === undefined) return <Aviso titulo="Esta ficha não existe mais." voltar={voltar} />
  if (ficha && doTreinador(ficha)) {
    return (
      <Aviso
        titulo={`${autoria(ficha, true)}.`}
        detalhe="Quem muda esta ficha é o treinador. Se quiser algo diferente, converse pelo app ou monte uma ficha sua."
        voltar={voltar}
      />
    )
  }

  return (
    <EditorDeFicha
      titulo={ficha ? 'Editar ficha' : 'Nova ficha'}
      apoio={
        ficha === null
          ? 'Escolha os exercícios e monte as séries do seu jeito.'
          : ficha.origem === 'APP'
            ? 'Esta ficha foi sugerida pelo app. Ao salvar, ela passa a contar como montada por você.'
            : undefined
      }
      voltar={voltar.texto}
      inicial={ficha}
      catalogo={catalogo}
      salvar={(dados) => (ficha ? salvarFicha(ficha.id, dados) : criarMinhaFicha(dados))}
      aoSair={() => navegar(voltar.para)}
    />
  )
}

/** Treinador: ficha nova para um aluno ativo, ou uma ficha de treinador dele para mudar. */
export function EditarFichaDoAluno() {
  const params = useParams()
  const alunoId = Number(params.alunoId)
  const id = params.fichaId === undefined ? null : Number(params.fichaId)
  const navegar = useNavigate()
  const buscar = useCallback(
    () => Promise.all([fichasDoAluno(alunoId), listarExercicios(), listarVinculos()]),
    [alunoId],
  )
  const { carga } = useCarregar(buscar)
  const voltar = { para: `/alunos/${alunoId}/fichas`, texto: 'Voltar para as fichas' }

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <Aviso
        titulo="Não foi possível abrir a ficha."
        detalhe="Só dá para montar treino de quem tem acompanhamento ativo com você."
        voltar={{ para: '/alunos', texto: 'Voltar para alunos' }}
      />
    )
  }

  const [fichas, catalogo, vinculos] = carga.dados
  const nome = vinculos.find((v) => v.aluno.id === alunoId)?.aluno.nome
  const ficha = id === null ? null : fichas.find((f) => f.id === id)
  if (ficha === undefined) return <Aviso titulo="Esta ficha não existe mais." voltar={voltar} />
  if (ficha && !doTreinador(ficha)) {
    return (
      <Aviso
        titulo={`${autoria(ficha, false)}.`}
        detalhe="Quem muda esta ficha é o próprio aluno. Você pode montar outra, que aparece ao lado desta."
        voltar={voltar}
      />
    )
  }

  return (
    <EditorDeFicha
      titulo={ficha ? 'Editar ficha' : 'Nova ficha'}
      apoio={
        ficha
          ? nome && `Ficha de ${nome}.`
          : `${nome ? `Para ${nome}. ` : ''}A ficha aparece no app do aluno assim que você salvar.`
      }
      voltar={voltar.texto}
      inicial={ficha}
      catalogo={catalogo}
      salvar={(dados) => (ficha ? salvarFicha(ficha.id, dados) : criarFicha(alunoId, dados))}
      aoSair={() => navegar(voltar.para)}
    />
  )
}

function Aviso({ titulo, detalhe, voltar }: { titulo: string; detalhe?: string; voltar: { para: string; texto: string } }) {
  return (
    <div className={base.aviso}>
      <strong>{titulo}</strong>
      {detalhe && <>{detalhe} </>}
      <Link to={voltar.para} className={base.link}>
        {voltar.texto}
      </Link>
    </div>
  )
}
