import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { apagarMedida, minhaEvolucao, registrarMedida } from '../api/evolucao'
import type { Medida } from '../api/evolucao'
import { useConfirmar } from '../components/Confirmar'
import { GraficoLinha } from '../components/GraficoLinha'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './Evolucao.module.css'

type Serie = 'peso' | 'cintura' | 'quadril' | 'braco' | 'coxa'

const SERIES: { chave: Serie; nome: string; unidade: string }[] = [
  { chave: 'peso', nome: 'Peso', unidade: 'kg' },
  { chave: 'cintura', nome: 'Cintura', unidade: 'cm' },
  { chave: 'quadril', nome: 'Quadril', unidade: 'cm' },
  { chave: 'braco', nome: 'Braço', unidade: 'cm' },
  { chave: 'coxa', nome: 'Coxa', unidade: 'cm' },
]

const MEDIDAS = SERIES.slice(1)

/** "2026-11-13" vira "13/11". */
const diaMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`
const dataLonga = (data: string) => `${diaMes(data)}/${data.slice(0, 4)}`
const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

/** Aluno: registra peso e medidas e vê como eles mudaram. */
export function Evolucao() {
  const { carga, recarregar } = useCarregar(minhaEvolucao)

  return (
    <section>
      <h1 className={base.titulo}>Evolução</h1>
      <p className={base.apoio}>Seus profissionais também acompanham o que você registra aqui.</p>

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando sua evolução…</p>}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar sua evolução.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {carga.fase === 'pronto' && (
        <>
          <Registro aoSalvar={recarregar} />
          <PainelEvolucao medidas={carga.dados} aoApagar={recarregar} />
        </>
      )}
    </section>
  )
}

function Registro({ aoSalvar }: { aoSalvar: () => void }) {
  const [hoje] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const [data, setData] = useState(hoje)
  const [peso, setPeso] = useState('')
  const [medidas, setMedidas] = useState<Record<string, string>>({})
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const lerNumero = (texto: string | undefined) => (texto && texto.trim() ? Number(texto.replace(',', '.')) : null)

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      await registrarMedida({
        data,
        peso: Number(peso.replace(',', '.')),
        cintura: lerNumero(medidas.cintura),
        quadril: lerNumero(medidas.quadril),
        braco: lerNumero(medidas.braco),
        coxa: lerNumero(medidas.coxa),
      })
      setPeso('')
      setMedidas({})
      aoSalvar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível registrar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form className={`${base.cartao} ${estilos.registro}`} onSubmit={salvar}>
      <h2 className={estilos.tituloCartao}>Novo registro</h2>
      <div className={estilos.duas}>
        <label className={base.campo}>
          <span>Peso (kg)</span>
          <input
            type="text"
            inputMode="decimal"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            placeholder="72,4"
            pattern="[0-9]{2,3}([,.][0-9])?"
            title="Peso como 72,4"
            required
          />
        </label>
        <label className={base.campo}>
          <span>Data</span>
          <input type="date" value={data} max={hoje} onChange={(e) => setData(e.target.value)} required />
        </label>
      </div>
      <details className={estilos.opcional}>
        <summary>Medidas em cm (opcional)</summary>
        <div className={estilos.quatro}>
          {MEDIDAS.map((m) => (
            <label key={m.chave} className={base.campo}>
              <span>{m.nome}</span>
              <input
                type="text"
                inputMode="decimal"
                value={medidas[m.chave] ?? ''}
                onChange={(e) => setMedidas((atuais) => ({ ...atuais, [m.chave]: e.target.value }))}
                pattern="[0-9]{2,3}([,.][0-9])?"
                title="Medida como 80,5"
              />
            </label>
          ))}
        </div>
      </details>
      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      <button type="submit" className={base.botao} disabled={salvando} style={{ justifySelf: 'start' }}>
        {salvando ? 'Registrando…' : 'Registrar'}
      </button>
      <small className={estilos.nota}>Se já houver registro nessa data, ele é substituído.</small>
    </form>
  )
}

/** Resumo, gráfico e histórico. Usado pelo aluno (com apagar) e pelos profissionais (só leitura). */
export function PainelEvolucao({ medidas, aoApagar }: { medidas: Medida[]; aoApagar?: () => void }) {
  const [serie, setSerie] = useState<Serie>('peso')
  const [erro, setErro] = useState<string | null>(null)
  const { confirmar, janela } = useConfirmar()

  if (medidas.length === 0) {
    return (
      <p className={base.aviso} style={{ marginTop: 20 }}>
        <strong>Nenhum registro ainda.</strong>
        {aoApagar ? 'Registre seu peso para começar o gráfico.' : 'Quando o aluno registrar o peso, ele aparece aqui.'}
      </p>
    )
  }

  const disponiveis = SERIES.filter((s) => medidas.filter((m) => m[s.chave] !== null).length >= 2)
  const atual = SERIES.find((s) => s.chave === serie && disponiveis.includes(s)) ?? disponiveis[0]
  const pontos = atual
    ? medidas.filter((m) => m[atual.chave] !== null).map((m) => ({ rotulo: diaMes(m.data), valor: m[atual.chave] as number }))
    : []

  const primeiro = medidas[0]
  const ultimo = medidas[medidas.length - 1]
  const variacao = ultimo.peso - primeiro.peso

  async function apagar(medida: Medida) {
    if (!aoApagar) return
    const confirmou = await confirmar({
      titulo: `Apagar o registro de ${dataLonga(medida.data)}?`,
      acao: 'Apagar registro',
    })
    if (!confirmou) return
    setErro(null)
    try {
      await apagarMedida(medida.id)
      aoApagar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível apagar. Tente de novo.')
    }
  }

  return (
    <>
      <div className={`${base.cartao} ${estilos.painel}`}>
        <div className={estilos.resumo}>
          <div>
            <span>Peso atual</span>
            <strong>{numero(ultimo.peso)} kg</strong>
          </div>
          {medidas.length > 1 && (
            <div>
              <span>Desde {dataLonga(primeiro.data)}</span>
              <strong>
                {variacao > 0 ? '+' : variacao < 0 ? '−' : ''}
                {numero(Math.abs(variacao))} kg
              </strong>
            </div>
          )}
        </div>

        {atual ? (
          <>
            {disponiveis.length > 1 && (
              <div className={estilos.series} role="group" aria-label="O que mostrar no gráfico">
                {disponiveis.map((s) => (
                  <button
                    key={s.chave}
                    type="button"
                    aria-pressed={s.chave === atual.chave}
                    onClick={() => setSerie(s.chave)}
                  >
                    {s.nome}
                  </button>
                ))}
              </div>
            )}
            <GraficoLinha pontos={pontos} unidade={atual.unidade} nome={atual.nome} />
          </>
        ) : (
          <p className={estilos.nota}>O gráfico aparece a partir do segundo registro.</p>
        )}
      </div>

      <h2 className={base.subtitulo}>Registros</h2>
      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      <ul className={estilos.historico}>
        {[...medidas].reverse().map((m) => {
          const extras = MEDIDAS.filter((s) => m[s.chave] !== null)
            .map((s) => `${s.nome} ${numero(m[s.chave] as number)}`)
            .join(' · ')
          return (
            <li key={m.id}>
              <div>
                <strong>{numero(m.peso)} kg</strong>
                <span>
                  {dataLonga(m.data)}
                  {extras && ` · ${extras} cm`}
                </span>
              </div>
              {aoApagar && (
                <button type="button" className={estilos.apagar} onClick={() => apagar(m)}>
                  Apagar
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {janela}
    </>
  )
}
