import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { evolucaoDoAluno } from '../api/evolucao'
import { listarVinculos } from '../api/vinculos'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import { PainelEvolucao } from './Evolucao'

/** Treinador e nutricionista: a evolução de um aluno ativo, só para leitura. */
export function EvolucaoDoAluno() {
  const alunoId = Number(useParams().alunoId)
  const buscar = useCallback(() => Promise.all([evolucaoDoAluno(alunoId), listarVinculos()]), [alunoId])
  const { carga } = useCarregar(buscar)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível abrir a evolução deste aluno.</strong>
        Só dá para ver a de quem tem acompanhamento ativo com você.{' '}
        <Link to="/alunos" className={base.link}>
          Voltar para alunos
        </Link>
      </div>
    )
  }

  const [medidas, vinculos] = carga.dados
  const aluno = vinculos.find((v) => v.aluno.id === alunoId)?.aluno
  return (
    <section>
      <Link to="/alunos" className={base.link}>
        Todos os alunos
      </Link>
      <h1 className={base.titulo} style={{ marginTop: 14 }}>
        Evolução de {aluno?.nome ?? 'aluno'}
      </h1>
      <PainelEvolucao medidas={medidas} />
    </section>
  )
}
