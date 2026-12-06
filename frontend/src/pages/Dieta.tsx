import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Alimento } from '../api/alimentos'
import { FONTE_TACO } from '../api/alimentos'
import { ApiError } from '../api/client'
import {
  apagarRegistro,
  definirAgua,
  meuDia,
  meuPerfil,
  NIVEIS,
  OBJETIVOS,
  ouvirDia,
  registrar,
  registrarDoPlano,
  salvarPerfil,
} from '../api/diario'
import type { Dia, ItemDoDia, Nivel, Objetivo, Perfil, RefeicaoDoDia } from '../api/diario'
import { Agua } from '../components/Agua'
import { BuscaDeAlimento } from '../components/BuscaDeAlimento'
import { Janela } from '../components/Janela'
import { RefeicoesDoDia } from '../components/RefeicoesDoDia'
import { ResumoDoDia } from '../components/ResumoDoDia'
import { SeletorDeDia } from '../components/SeletorDeDia'
import { hojeIso } from '../formatos'
import base from '../styles/base.module.css'
import { useTelaGrande } from '../telaGrande'
import estilos from './Dieta.module.css'

type Carga = { fase: 'carregando' } | { fase: 'erro' } | { fase: 'pronto'; dia: Dia }

/** Aluno: o diário do dia (o que comeu em cada refeição e a água) contra a meta. */
export function Dieta() {
  const [data, setData] = useState(hojeIso)
  const [carga, setCarga] = useState<Carga>({ fase: 'carregando' })
  const [versao, setVersao] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [adicionarEm, setAdicionarEm] = useState<RefeicaoDoDia | null>(null)
  const [dadosAbertos, setDadosAbertos] = useState(false)
  // Em tela grande a água de hoje fica no painel da direita; aqui ela só aparece quando o painel não está à mostra
  // ou quando o dia aberto não é hoje.
  const telaGrande = useTelaGrande()

  useEffect(() => {
    let ativo = true
    meuDia(data).then(
      (dia) => {
        if (ativo) setCarga({ fase: 'pronto', dia })
      },
      () => {
        if (ativo) setCarga({ fase: 'erro' })
      },
    )
    return () => {
      ativo = false
    }
  }, [data, versao])

  // A água do painel da direita grava no mesmo diário: o dia aberto aqui acompanha.
  useEffect(
    () =>
      ouvirDia((novo) => {
        if (novo?.data === data) setCarga({ fase: 'pronto', dia: novo })
      }),
    [data],
  )

  function mudarDia(iso: string) {
    setErro(null)
    setCarga({ fase: 'carregando' })
    setData(iso)
  }

  /** Grava algo e mostra o dia que o servidor devolve. */
  const agir = useCallback(async (acao: () => Promise<Dia>) => {
    setErro(null)
    setOcupado(true)
    try {
      setCarga({ fase: 'pronto', dia: await acao() })
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }, [])

  async function adicionar(alimento: Alimento, quantidade: number) {
    if (!adicionarEm) return
    // Erro aqui fica na janela, que continua aberta.
    const dia = await registrar({ data, refeicao: adicionarEm.nome, alimentoId: alimento.id, gramas: quantidade })
    setCarga({ fase: 'pronto', dia })
    setAdicionarEm(null)
  }

  const dia = carga.fase === 'pronto' ? carga.dia : null

  return (
    <section>
      <div className={estilos.cabecalho}>
        <h1 className={base.titulo}>Dieta</h1>
        <SeletorDeDia data={data} aoMudar={mudarDia} />
      </div>

      {carga.fase === 'carregando' && <p className={base.aviso}>Carregando seu dia…</p>}

      {carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar sua dieta.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={() => setVersao((v) => v + 1)}>
            Tentar de novo
          </button>
        </div>
      )}

      {dia && (
        <>
          <ResumoDoDia
            dia={dia}
            rodape={
              <div className={estilos.origem}>
                <p>
                  {dia.meta.origem === 'NUTRICIONISTA' &&
                    `Meta definida por ${dia.meta.definidaPor ?? 'seu nutricionista'}.`}
                  {dia.meta.origem === 'CALCULADA' && 'Meta estimada pelo app com os seus dados. Seu nutricionista pode ajustar.'}
                  {dia.meta.origem === 'SEM_DADOS' && 'Conte um pouco sobre você para o app estimar a sua meta do dia.'}
                </p>
                <button
                  type="button"
                  className={dia.meta.origem === 'SEM_DADOS' ? base.botao : base.botaoSec}
                  onClick={() => setDadosAbertos(true)}
                >
                  {dia.meta.origem === 'SEM_DADOS' ? 'Calcular minha meta' : 'Meus dados'}
                </button>
              </div>
            }
          />

          {erro && (
            <p role="alert" className={base.erro}>
              {erro}
            </p>
          )}
          {!dia.editavel && (
            <p className={base.aviso}>Dá para mudar só os últimos 30 dias. Este dia fica só para consulta.</p>
          )}

          <h2 className={base.subtitulo}>Refeições</h2>
          <RefeicoesDoDia
            refeicoes={dia.refeicoes}
            acoes={
              dia.editavel
                ? {
                    ocupado,
                    aoAdicionar: setAdicionarEm,
                    aoTirar: (item: ItemDoDia) => void agir(() => apagarRegistro(item.id)),
                    aoRegistrarPlano: (refeicao) => void agir(() => registrarDoPlano({ data, refeicao: refeicao.nome })),
                  }
                : undefined
            }
          />

          {(!telaGrande || data !== hojeIso()) && (
            <Agua
              ml={dia.aguaMl}
              metaMl={dia.meta.aguaMl}
              ocupado={ocupado}
              aoMudar={dia.editavel ? (ml) => void agir(() => definirAgua({ data, ml })) : undefined}
            />
          )}

          <p className={estilos.fonte}>
            {FONTE_TACO} A meta calculada pelo app é uma estimativa geral e não substitui o acompanhamento de um nutricionista.
          </p>

          <BuscaDeAlimento
            aberta={adicionarEm !== null}
            titulo={adicionarEm ? `Adicionar em ${adicionarEm.nome}` : ''}
            aoFechar={() => setAdicionarEm(null)}
            aoEscolher={adicionar}
            comRecentes
          />
          <MeusDados
            aberta={dadosAbertos}
            metaDoNutricionista={dia.meta.origem === 'NUTRICIONISTA'}
            aoFechar={() => setDadosAbertos(false)}
            aoSalvar={() => {
              setDadosAbertos(false)
              setVersao((v) => v + 1)
            }}
          />
        </>
      )}
    </section>
  )
}

/** Janela "Meus dados", usada também pelo Início quando falta o que o app precisa para estimar a meta. */
export function MeusDados({
  aberta,
  metaDoNutricionista,
  aoFechar,
  aoSalvar,
}: {
  aberta: boolean
  metaDoNutricionista: boolean
  aoFechar: () => void
  aoSalvar: () => void
}) {
  return (
    <Janela aberta={aberta} titulo="Meus dados" aoFechar={aoFechar}>
      <FormularioDeDados metaDoNutricionista={metaDoNutricionista} aoSalvar={aoSalvar} />
    </Janela>
  )
}

const VAZIO: Perfil = { sexo: null, idade: null, alturaCm: null, peso: null, nivelAtividade: null, objetivo: null }

function FormularioDeDados({ metaDoNutricionista, aoSalvar }: { metaDoNutricionista: boolean; aoSalvar: () => void }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [textos, setTextos] = useState({ idade: '', altura: '', peso: '' })
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    let ativo = true
    meuPerfil().then(
      (p) => {
        if (!ativo) return
        setPerfil(p)
        setTextos({
          idade: p.idade?.toString() ?? '',
          altura: p.alturaCm?.toString() ?? '',
          peso: p.peso?.toString().replace('.', ',') ?? '',
        })
      },
      () => {
        if (ativo) setPerfil(VAZIO)
      },
    )
    return () => {
      ativo = false
    }
  }, [])

  if (!perfil) return <p className={estilos.carregando}>Carregando…</p>

  const atual = perfil
  const numero = (texto: string) => (texto.trim() === '' ? null : Number(texto.replace(',', '.')))

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      const idade = numero(textos.idade)
      const altura = numero(textos.altura)
      await salvarPerfil({
        ...atual,
        idade: idade === null ? null : Math.round(idade),
        alturaCm: altura === null ? null : Math.round(altura),
        peso: numero(textos.peso),
      })
      aoSalvar()
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.')
      setSalvando(false)
    }
  }

  return (
    <form className={estilos.dados} onSubmit={salvar}>
      <p className={estilos.explica}>
        O app usa estes dados para estimar quantas calorias, quanta proteína e quanta água você precisa por dia, e para
        sugerir um treino. O peso também entra na sua Evolução.
        {metaDoNutricionista && ' Hoje vale a meta que o seu nutricionista definiu; estes dados ficam para ele consultar.'}
      </p>

      <fieldset className={estilos.opcoes}>
        <legend>Sexo, para o cálculo</legend>
        {(['F', 'M'] as const).map((sexo) => (
          <label key={sexo}>
            <input
              type="radio"
              name="sexo"
              checked={atual.sexo === sexo}
              onChange={() => setPerfil({ ...atual, sexo })}
              required
            />
            <span>{sexo === 'F' ? 'Feminino' : 'Masculino'}</span>
          </label>
        ))}
      </fieldset>

      <div className={estilos.tres}>
        <label className={base.campo}>
          <span>Idade</span>
          <input
            type="text"
            inputMode="numeric"
            value={textos.idade}
            onChange={(e) => setTextos({ ...textos, idade: e.target.value })}
            required
            autoFocus
          />
        </label>
        <label className={base.campo}>
          <span>Altura (cm)</span>
          <input
            type="text"
            inputMode="numeric"
            value={textos.altura}
            onChange={(e) => setTextos({ ...textos, altura: e.target.value })}
            required
          />
        </label>
        <label className={base.campo}>
          <span>Peso (kg)</span>
          <input
            type="text"
            inputMode="decimal"
            value={textos.peso}
            onChange={(e) => setTextos({ ...textos, peso: e.target.value })}
            required
          />
        </label>
      </div>

      <label className={`${base.campo} ${estilos.escolha}`}>
        <span>Atividade física</span>
        <select
          value={atual.nivelAtividade ?? ''}
          onChange={(e) => setPerfil({ ...atual, nivelAtividade: (e.target.value || null) as Nivel | null })}
          required
        >
          <option value="">Escolha</option>
          {(Object.keys(NIVEIS) as Nivel[]).map((nivel) => (
            <option key={nivel} value={nivel}>
              {NIVEIS[nivel]}
            </option>
          ))}
        </select>
      </label>

      <fieldset className={estilos.opcoes}>
        <legend>Objetivo</legend>
        {(Object.keys(OBJETIVOS) as Objetivo[]).map((objetivo) => (
          <label key={objetivo}>
            <input
              type="radio"
              name="objetivo"
              checked={atual.objetivo === objetivo}
              onChange={() => setPerfil({ ...atual, objetivo })}
              required
            />
            <span>{OBJETIVOS[objetivo]}</span>
          </label>
        ))}
      </fieldset>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      <button type="submit" className={`${base.botao} ${estilos.largo}`} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar e calcular'}
      </button>
    </form>
  )
}
