import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { FONTE_TACO, porcao, somar } from '../api/alimentos'
import type { Alimento, Valores } from '../api/alimentos'
import { ApiError } from '../api/client'
import { diaDoAluno, definirMetas, metasDoAluno, NIVEIS, OBJETIVOS, voltarMetaCalculada } from '../api/diario'
import type { Meta, MetaPropria, Metas } from '../api/diario'
import { dietaDoAluno, salvarDieta } from '../api/dieta'
import type { RefeicaoDoPlano } from '../api/dieta'
import { listarVinculos } from '../api/vinculos'
import { Agua } from '../components/Agua'
import { BuscaDeAlimento } from '../components/BuscaDeAlimento'
import { Alerta, Fechar, Mais } from '../components/Icones'
import { RefeicoesDoDia } from '../components/RefeicoesDoDia'
import { ResumoDoDia } from '../components/ResumoDoDia'
import { SeletorDeDia } from '../components/SeletorDeDia'
import { gramas, hojeIso, inteiro } from '../formatos'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './Dieta.module.css'

type Aba = 'plano' | 'diario' | 'meta'
const ABAS: { aba: Aba; rotulo: string }[] = [
  { aba: 'plano', rotulo: 'Plano' },
  { aba: 'diario', rotulo: 'O que comeu' },
  { aba: 'meta', rotulo: 'Meta' },
]

/** Nutricionista: o plano alimentar de um aluno ativo, o diário dele e a meta do dia. */
export function DietaDoAluno() {
  const alunoId = Number(useParams().alunoId)
  const [params] = useSearchParams()
  const aba: Aba = params.get('aba') === 'diario' ? 'diario' : params.get('aba') === 'meta' ? 'meta' : 'plano'
  const buscar = useCallback(
    () => Promise.all([dietaDoAluno(alunoId), metasDoAluno(alunoId), listarVinculos()]),
    [alunoId],
  )
  const { carga, recarregar } = useCarregar(buscar)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível abrir a dieta deste aluno.</strong>
        Só dá para cuidar da dieta de quem tem acompanhamento ativo com você.{' '}
        <Link to="/alunos" className={base.link}>
          Voltar para alunos
        </Link>
      </div>
    )
  }

  const [refeicoes, metas, vinculos] = carga.dados
  const nome = vinculos.find((v) => v.aluno.id === alunoId)?.aluno.nome ?? 'aluno'
  return (
    <section>
      <Link to="/alunos" className={base.link}>
        Todos os alunos
      </Link>
      <h1 className={base.titulo} style={{ marginTop: 14 }}>
        Dieta de {nome}
      </h1>

      <nav className={estilos.abas} aria-label="Partes da dieta">
        {ABAS.map((item) => (
          <Link key={item.aba} to={`?aba=${item.aba}`} aria-current={item.aba === aba ? 'page' : undefined} replace>
            {item.rotulo}
          </Link>
        ))}
      </nav>

      <div className={estilos.painel}>
        {aba === 'plano' && <EditorDoPlano alunoId={alunoId} inicial={refeicoes} meta={metas.atual} />}
        {aba === 'diario' && <DiarioDoAluno alunoId={alunoId} nome={nome} />}
        {aba === 'meta' && <MetaDoAluno alunoId={alunoId} nome={nome} inicial={metas} aoMudar={recarregar} />}
      </div>
    </section>
  )
}

// ----- Plano -----

type ItemEditavel = { chave: number; alimentoId: number; nome: string; por100: Valores; gramas: string }
type RefeicaoEditavel = { chave: number; nome: string; horario: string; observacao: string; itens: ItemEditavel[] }

const SUGESTOES = ['Café da manhã', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia']
const numero = (texto: string) => Number(texto.replace(',', '.'))

let proximaChave = 0
const novaChave = () => ++proximaChave

function EditorDoPlano({ alunoId, inicial, meta }: { alunoId: number; inicial: RefeicaoDoPlano[]; meta: Meta }) {
  const [refeicoes, setRefeicoes] = useState<RefeicaoEditavel[]>(() =>
    inicial.map((r) => ({
      chave: novaChave(),
      nome: r.nome,
      horario: r.horario ?? '',
      observacao: r.observacao ?? '',
      itens: r.alimentos.map((a) => ({
        chave: novaChave(),
        alimentoId: a.alimentoId,
        nome: a.nome,
        por100: a.por100,
        gramas: String(a.gramas).replace('.', ','),
      })),
    })),
  )
  const [adicionarEm, setAdicionarEm] = useState<RefeicaoEditavel | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const valoresDe = (item: ItemEditavel) => porcao(item.por100, Number.isFinite(numero(item.gramas)) ? numero(item.gramas) : 0)
  const totalDe = (r: RefeicaoEditavel) => somar(r.itens.map(valoresDe))
  const total = somar(refeicoes.map(totalDe))

  function mudar(chave: number, mudanca: (r: RefeicaoEditavel) => RefeicaoEditavel) {
    setSalvo(false)
    setRefeicoes((atuais) => atuais.map((r) => (r.chave === chave ? mudanca(r) : r)))
  }

  function adicionarRefeicao() {
    setSalvo(false)
    const usados = new Set(refeicoes.map((r) => r.nome.trim().toLowerCase()))
    const nome = SUGESTOES.find((s) => !usados.has(s.toLowerCase())) ?? ''
    setRefeicoes((atuais) => [...atuais, { chave: novaChave(), nome, horario: '', observacao: '', itens: [] }])
  }

  async function adicionarAlimento(alimento: Alimento, quantidade: number) {
    if (!adicionarEm) return
    const item: ItemEditavel = {
      chave: novaChave(),
      alimentoId: alimento.id,
      nome: alimento.nome,
      por100: alimento,
      gramas: String(quantidade).replace('.', ','),
    }
    mudar(adicionarEm.chave, (r) => ({ ...r, itens: [...r.itens, item] }))
    setAdicionarEm(null)
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvo(false)
    setSalvando(true)
    try {
      await salvarDieta(
        alunoId,
        refeicoes.map((r) => ({
          nome: r.nome,
          horario: r.horario || null,
          observacao: r.observacao.trim() || null,
          alimentos: r.itens.map((i) => ({ alimentoId: i.alimentoId, gramas: numero(i.gramas) })),
        })),
      )
      setSalvo(true)
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className={estilos.totalPlano}>
        <span>
          Plano: <strong>{inteiro(total.kcal)}</strong> kcal
        </span>
        <span>{meta.kcal !== null ? `Meta: ${inteiro(meta.kcal)} kcal` : 'Sem meta ainda'}</span>
        <span>
          {inteiro(total.carboidrato)} g de carboidrato, {inteiro(total.proteina)} g de proteína,{' '}
          {inteiro(total.gordura)} g de gordura
        </span>
      </div>

      <form className={estilos.editor} onSubmit={salvar}>
        {refeicoes.length === 0 && (
          <p className={base.aviso}>
            <strong>Nenhuma refeição ainda.</strong>
            Adicione a primeira; o aluno vê o plano na tela dele e registra o que comeu a partir dele.
          </p>
        )}

        {refeicoes.map((refeicao) => {
          const soma = totalDe(refeicao)
          return (
            <fieldset key={refeicao.chave} className={`${base.cartao} ${estilos.refeicao}`}>
              <div className={estilos.linhaTopo}>
                <label className={base.campo}>
                  <span>Refeição</span>
                  <input
                    type="text"
                    value={refeicao.nome}
                    onChange={(e) => mudar(refeicao.chave, (r) => ({ ...r, nome: e.target.value }))}
                    maxLength={40}
                    placeholder="Café da manhã"
                    required
                  />
                </label>
                <label className={base.campo}>
                  <span>Horário</span>
                  <input
                    type="time"
                    value={refeicao.horario}
                    onChange={(e) => mudar(refeicao.chave, (r) => ({ ...r, horario: e.target.value }))}
                  />
                </label>
              </div>

              {refeicao.itens.length > 0 && (
                <ul className={estilos.alimentosDoPlano}>
                  {refeicao.itens.map((item) => (
                    <li key={item.chave}>
                      <span className={estilos.nome}>{item.nome}</span>
                      <span className={estilos.detalhe}>{inteiro(valoresDe(item).kcal)} kcal</span>
                      <label className={estilos.gramasDoPlano}>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.gramas}
                          onChange={(e) =>
                            mudar(refeicao.chave, (r) => ({
                              ...r,
                              itens: r.itens.map((i) => (i.chave === item.chave ? { ...i, gramas: e.target.value } : i)),
                            }))
                          }
                          aria-label={`Gramas de ${item.nome}`}
                          required
                        />
                        g
                      </label>
                      <button
                        type="button"
                        className={estilos.tirar}
                        onClick={() =>
                          mudar(refeicao.chave, (r) => ({ ...r, itens: r.itens.filter((i) => i.chave !== item.chave) }))
                        }
                        aria-label={`Tirar ${item.nome} de ${refeicao.nome || 'esta refeição'}`}
                      >
                        <Fechar tamanho={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {refeicao.itens.length > 0 && (
                <p className={estilos.somaRefeicao}>
                  <strong>{inteiro(soma.kcal)} kcal</strong>: {inteiro(soma.carboidrato)} g de carboidrato,{' '}
                  {inteiro(soma.proteina)} g de proteína, {inteiro(soma.gordura)} g de gordura
                </p>
              )}

              <button
                type="button"
                className={`${base.botaoSec} ${estilos.botaoIcone}`}
                style={{ justifySelf: 'start' }}
                onClick={() => setAdicionarEm(refeicao)}
                disabled={refeicao.itens.length >= 30}
              >
                <Mais tamanho={18} /> Adicionar alimento
              </button>

              <label className={base.campo}>
                <span>Observação (opcional)</span>
                <textarea
                  value={refeicao.observacao}
                  onChange={(e) => mudar(refeicao.chave, (r) => ({ ...r, observacao: e.target.value }))}
                  maxLength={1500}
                  rows={2}
                  style={{ minHeight: 72 }}
                  placeholder="Ex.: pode trocar o arroz por batata."
                />
              </label>

              <button
                type="button"
                className={estilos.linkBotao}
                onClick={() => {
                  setSalvo(false)
                  setRefeicoes((atuais) => atuais.filter((r) => r.chave !== refeicao.chave))
                }}
              >
                Remover refeição
              </button>
            </fieldset>
          )
        })}

        {erro && (
          <p role="alert" className={base.erro}>
            {erro}
          </p>
        )}
        {salvo && (
          <p role="status" className={base.aviso}>
            Plano salvo. O aluno já vê as refeições.
          </p>
        )}

        <div className={base.acoes}>
          <button type="button" className={base.botaoSec} onClick={adicionarRefeicao} disabled={refeicoes.length >= 12}>
            Adicionar refeição
          </button>
          <button type="submit" className={base.botao} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar plano'}
          </button>
        </div>

        <p className={estilos.fonte}>{FONTE_TACO}</p>
      </form>

      <BuscaDeAlimento
        aberta={adicionarEm !== null}
        titulo={adicionarEm ? `Adicionar em ${adicionarEm.nome || 'refeição'}` : ''}
        aoFechar={() => setAdicionarEm(null)}
        aoEscolher={adicionarAlimento}
      />
    </>
  )
}

// ----- O que o aluno comeu -----

function DiarioDoAluno({ alunoId, nome }: { alunoId: number; nome: string }) {
  const [data, setData] = useState(hojeIso)
  const buscar = useCallback(() => diaDoAluno(alunoId, data), [alunoId, data])
  const { carga, recarregar } = useCarregar(buscar)
  // Ao trocar de dia, o dia anterior continua na carga até o novo chegar.
  const desteDia = carga.fase === 'pronto' && carga.dados.data === data

  return (
    <>
      <SeletorDeDia data={data} aoMudar={setData} />
      {(carga.fase === 'carregando' || (carga.fase === 'pronto' && !desteDia)) && (
        <p className={base.aviso}>Carregando…</p>
      )}
      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar o diário.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {carga.fase === 'pronto' && carga.dados.data === data && (
        <>
          <ResumoDoDia dia={carga.dados} />
          {carga.dados.refeicoes.every((r) => r.itens.length === 0) && carga.dados.aguaMl === 0 ? (
            <p className={base.aviso}>
              <strong>{nome} não registrou nada neste dia.</strong>
              O que o aluno marca na tela de dieta aparece aqui.
            </p>
          ) : (
            <>
              <h2 className={base.subtitulo}>Refeições</h2>
              <RefeicoesDoDia refeicoes={carga.dados.refeicoes} />
              <Agua ml={carga.dados.aguaMl} metaMl={carga.dados.meta.aguaMl} />
            </>
          )}
        </>
      )}
    </>
  )
}

// ----- Meta -----

type Campo = keyof MetaPropria
const CAMPOS: { campo: Campo; rotulo: string }[] = [
  { campo: 'kcal', rotulo: 'Calorias (kcal)' },
  { campo: 'proteina', rotulo: 'Proteína (g)' },
  { campo: 'carboidrato', rotulo: 'Carboidrato (g)' },
  { campo: 'gordura', rotulo: 'Gordura (g)' },
  { campo: 'aguaMl', rotulo: 'Água (ml)' },
]

function textosDe(meta: Meta | MetaPropria | null): Record<Campo, string> {
  const valor = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n))
  return {
    kcal: valor(meta?.kcal),
    proteina: valor(meta?.proteina),
    carboidrato: valor(meta?.carboidrato),
    gordura: valor(meta?.gordura),
    aguaMl: valor(meta?.aguaMl),
  }
}

function MetaDoAluno({
  alunoId,
  nome,
  inicial,
  aoMudar,
}: {
  alunoId: number
  nome: string
  inicial: Metas
  aoMudar: () => void
}) {
  const [metas, setMetas] = useState(inicial)
  const [textos, setTextos] = useState(() => textosDe(inicial.atual))
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const valores = {
    kcal: Math.round(numero(textos.kcal)),
    proteina: Math.round(numero(textos.proteina)),
    carboidrato: Math.round(numero(textos.carboidrato)),
    gordura: Math.round(numero(textos.gordura)),
    aguaMl: Math.round(numero(textos.aguaMl)),
  }
  const somaMacros = valores.proteina * 4 + valores.carboidrato * 4 + valores.gordura * 9
  const conferivel = [valores.kcal, valores.proteina, valores.carboidrato, valores.gordura].every(
    (n) => Number.isFinite(n) && n > 0,
  )
  const diferente = conferivel && Math.abs(somaMacros - valores.kcal) > valores.kcal * 0.05

  async function enviar(acao: () => Promise<Metas>, mensagem: string) {
    setErro(null)
    setAviso(null)
    setEnviando(true)
    try {
      const novas = await acao()
      setMetas(novas)
      setTextos(textosDe(novas.atual))
      setAviso(mensagem)
      aoMudar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault()
    void enviar(() => definirMetas(alunoId, valores), `Meta salva. ${nome} já vê a nova meta.`)
  }

  const { perfil, atual, calculada } = metas
  const temDados = perfil.sexo && perfil.idade && perfil.alturaCm && perfil.peso && perfil.nivelAtividade && perfil.objetivo

  return (
    <form className={estilos.metas} onSubmit={salvar}>
      <p className={base.aviso} style={{ marginTop: 0 }}>
        <strong>
          {atual.origem === 'NUTRICIONISTA' && `Vale a meta definida por ${atual.definidaPor ?? 'você'}.`}
          {atual.origem === 'CALCULADA' && 'Vale a meta calculada pelo app.'}
          {atual.origem === 'SEM_DADOS' && 'Ainda não há meta.'}
        </strong>
        {atual.origem === 'SEM_DADOS'
          ? `${nome} ainda não preencheu os dados para o cálculo. Você pode definir a meta direto aqui.`
          : 'Ao salvar, a sua meta passa a valer no lugar da calculada.'}
      </p>

      <div className={estilos.dadosDoAluno}>
        <strong>Dados de {nome}</strong>
        {temDados
          ? `${perfil.sexo === 'F' ? 'Feminino' : 'Masculino'}, ${perfil.idade} anos, ${perfil.alturaCm} cm, ${String(perfil.peso).replace('.', ',')} kg. ${NIVEIS[perfil.nivelAtividade!]}. Objetivo: ${OBJETIVOS[perfil.objetivo!].toLowerCase()}.`
          : 'Não preenchidos.'}
        {calculada && (
          <>
            {' '}
            Cálculo do app: {inteiro(calculada.kcal)} kcal, {gramas(calculada.proteina)} de proteína,{' '}
            {gramas(calculada.carboidrato)} de carboidrato, {gramas(calculada.gordura)} de gordura e{' '}
            {inteiro(calculada.aguaMl)} ml de água.
          </>
        )}
      </div>

      <div className={estilos.cinco}>
        {CAMPOS.map(({ campo, rotulo }) => (
          <label key={campo} className={base.campo}>
            <span>{rotulo}</span>
            <input
              type="text"
              inputMode="numeric"
              value={textos[campo]}
              onChange={(e) => {
                setAviso(null)
                setTextos({ ...textos, [campo]: e.target.value })
              }}
              required
            />
          </label>
        ))}
      </div>

      {conferivel && (
        <p className={estilos.conferencia}>
          {diferente && <Alerta tamanho={18} />}
          <span>
            Proteína, carboidrato e gordura somam {inteiro(somaMacros)} kcal
            {diferente ? `, diferente das ${inteiro(valores.kcal)} kcal do dia.` : '.'}
          </span>
        </p>
      )}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className={base.aviso}>
          {aviso}
        </p>
      )}

      <div className={base.acoes}>
        <button type="submit" className={base.botao} disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar meta'}
        </button>
        {calculada && (
          <button
            type="button"
            className={base.botaoSec}
            onClick={() => {
              setAviso(null)
              setTextos(textosDe(calculada))
            }}
          >
            Preencher com o cálculo
          </button>
        )}
      </div>
      {atual.origem === 'NUTRICIONISTA' && (
        <button
          type="button"
          className={estilos.linkBotao}
          disabled={enviando}
          onClick={() =>
            void enviar(() => voltarMetaCalculada(alunoId), 'Pronto. Voltou a valer a meta calculada pelo app.')
          }
        >
          Voltar para a meta calculada pelo app
        </button>
      )}
    </form>
  )
}
