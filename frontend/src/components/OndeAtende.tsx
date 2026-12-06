import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import { buscarMeusLocais, buscarPerto, enderecoDoPonto, procurarEndereco, salvarLocais } from '../api/lugares'
import type { AcademiaPerto, Endereco, LocalDeAtendimento, TipoDeLocal } from '../api/lugares'
import {
  celulaDe,
  distanciaEscrita,
  distanciaKm,
  enderecoEscrito,
  guardarOndeEstou,
  linkDoMapa,
  minhaLocalizacao,
  ondeEstouGuardado,
  TIPO_DE_LOCAL,
} from '../lugar'
import type { OndeEstou as Onde } from '../lugar'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import { useConfirmar } from './Confirmar'
import { Alerta } from './Icones'
import { Janela } from './Janela'
import { OndeEstou } from './OndeEstou'
import estilos from './OndeAtende.module.css'

const MAXIMO = 5
const TIPOS: TipoDeLocal[] = ['ACADEMIA', 'PARQUE', 'PRACA', 'CONSULTORIO']
const EXEMPLO: Record<TipoDeLocal, string> = {
  ACADEMIA: 'Academia Corpo Livre',
  PARQUE: 'Parque da Cidade',
  PRACA: 'Praça da Liberdade',
  CONSULTORIO: 'Estúdio Movimento',
}
/** Quantas academias da lista aparecem de cada vez (as mais perto que batem com o nome). */
const OPCOES = 30

/** Um ponto marcado à mão, com o endereço que a busca achou (pode não ter endereço, só o ponto). */
type Marcado = Pick<LocalDeAtendimento, 'endereco' | 'bairro' | 'cidade' | 'uf' | 'latitude' | 'longitude'>

const mensagemDe = (falha: unknown, padrao: string) => (falha instanceof ApiError ? falha.message : padrao)

/** "Smart Fit" e "smart-fít" batem: sem acento, sem maiúscula. */
const simples = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Profissional, em /conta: onde atende presencialmente (academia, parque, praça ou consultório; até 5).
 * Os lugares aparecem no perfil público e em "Perto de você". Cada mudança salva a lista inteira.
 */
export function OndeAtende() {
  const { carga, recarregar } = useCarregar(buscarMeusLocais)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando seus lugares…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não foi possível carregar onde você atende.</strong>
        <button type="button" className={`${base.botaoSec} ${estilos.denovo}`} onClick={recarregar}>
          Tentar de novo
        </button>
      </div>
    )
  }
  return <Lugares inicial={carga.dados} />
}

function Lugares({ inicial }: { inicial: LocalDeAtendimento[] }) {
  const [locais, setLocais] = useState(inicial)
  // null: janela fechada; 'novo': lugar novo; número: a posição do lugar que está sendo editado.
  const [editando, setEditando] = useState<number | 'novo' | null>(null)
  const [tirando, setTirando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const { confirmar, janela } = useConfirmar()

  async function salvarLugar(local: LocalDeAtendimento): Promise<string | null> {
    const lista = typeof editando === 'number' ? locais.map((l, i) => (i === editando ? local : l)) : [...locais, local]
    try {
      setLocais(await salvarLocais(lista))
      setEditando(null)
      return null
    } catch (falha) {
      return mensagemDe(falha, 'Não foi possível salvar. Tente de novo.')
    }
  }

  async function tirar(indice: number) {
    const local = locais[indice]
    const sim = await confirmar({
      titulo: `Tirar "${local.nome}" do seu perfil?`,
      detalhe: 'Os alunos deixam de ver esse lugar no seu perfil e em "Perto de você".',
      acao: 'Tirar lugar',
    })
    if (!sim) return
    setErro(null)
    setTirando(true)
    try {
      setLocais(await salvarLocais(locais.filter((_, i) => i !== indice)))
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível tirar o lugar. Tente de novo.'))
    } finally {
      setTirando(false)
    }
  }

  const atual = typeof editando === 'number' ? locais[editando] : null

  return (
    <>
      {locais.length === 0 ? (
        <p className={base.aviso}>Nenhum lugar cadastrado. Sem lugar, você aparece para os alunos só como online.</p>
      ) : (
        <ul className={base.lista}>
          {locais.map((local, i) => {
            const endereco = enderecoEscrito(local)
            return (
              <li key={local.id ?? i} className={`${base.cartao} ${estilos.lugar}`}>
                <p className={estilos.tipo}>{TIPO_DE_LOCAL[local.tipo]}</p>
                <h3>{local.nome}</h3>
                {endereco && <p>{endereco}</p>}
                {local.observacao && <p className={estilos.observacao}>{local.observacao}</p>}
                <div className={estilos.acoes}>
                  <button type="button" className={base.botaoSec} onClick={() => setEditando(i)}>
                    Editar
                  </button>
                  <button type="button" className={base.botaoSec} onClick={() => tirar(i)} disabled={tirando}>
                    Tirar lugar
                  </button>
                  <a href={linkDoMapa(local)} target="_blank" rel="noopener noreferrer" className={base.link}>
                    Abrir no mapa
                  </a>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      {locais.length < MAXIMO ? (
        <button type="button" className={`${base.botaoSec} ${estilos.adicionar}`} onClick={() => setEditando('novo')}>
          Adicionar lugar
        </button>
      ) : (
        <p className={base.apoio}>Você chegou ao limite de {MAXIMO} lugares. Para pôr outro, tire um.</p>
      )}

      <Janela aberta={editando !== null} titulo={atual ? 'Editar lugar' : 'Novo lugar'} aoFechar={() => setEditando(null)}>
        <EditorDeLugar
          inicial={atual}
          usadas={locais.filter((_, i) => i !== editando).flatMap((l) => (l.academiaId === null ? [] : [l.academiaId]))}
          aoSalvar={salvarLugar}
        />
      </Janela>
      {janela}
    </>
  )
}

/** O lugar já salvo, de volta no formato da lista de academias (para mostrar como "escolhida"). */
function academiaDoLocal(l: LocalDeAtendimento): AcademiaPerto {
  return { ...l, chave: 'atual', doLifeFit: false, profissionais: [] }
}

function EditorDeLugar({
  inicial,
  usadas,
  aoSalvar,
}: {
  inicial: LocalDeAtendimento | null
  /** Academias da lista que já estão em outro lugar do profissional. */
  usadas: number[]
  aoSalvar: (local: LocalDeAtendimento) => Promise<string | null>
}) {
  const [tipo, setTipo] = useState<TipoDeLocal | null>(inicial?.tipo ?? null)
  // Academia: escolhida na lista (do mapa, ou cadastrada por outro profissional) ou marcada à mão.
  const [daLista, setDaLista] = useState(inicial === null || inicial.academiaId !== null)
  const [escolhida, setEscolhida] = useState<AcademiaPerto | null>(
    inicial && inicial.academiaId !== null ? academiaDoLocal(inicial) : null,
  )
  const [marcado, setMarcado] = useState<Marcado | null>(inicial && inicial.academiaId === null ? inicial : null)
  const [nome, setNome] = useState(inicial?.nome ?? '')
  const [observacao, setObservacao] = useState(inicial?.observacao ?? '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const naLista = tipo === 'ACADEMIA' && daLista

  function escolherAcademia(academia: AcademiaPerto | null) {
    setEscolhida(academia)
    if (academia) setNome(academia.nome ?? '')
  }

  function marcar(ponto: Marcado | null, nomeAchado: string | null) {
    setMarcado(ponto)
    if (ponto && nomeAchado && !nome.trim()) setNome(nomeAchado.slice(0, 80))
  }

  async function salvar() {
    setErro(null)
    if (!tipo) {
      setErro('Escolha que lugar é.')
      return
    }
    const ponto = naLista ? escolhida : marcado
    if (!ponto) {
      setErro(
        naLista
          ? 'Escolha a academia na lista, ou toque em "Não achei a minha academia".'
          : 'Marque onde fica o lugar: procure o endereço ou use sua localização.',
      )
      return
    }
    if (nome.trim().length < 2) {
      setErro('Dê um nome ao lugar.')
      return
    }
    setSalvando(true)
    const falha = await aoSalvar({
      id: inicial?.id ?? null,
      tipo,
      nome: nome.trim(),
      academiaId: naLista && escolhida ? escolhida.academiaId : null,
      endereco: ponto.endereco,
      bairro: ponto.bairro,
      cidade: ponto.cidade,
      uf: ponto.uf,
      latitude: ponto.latitude,
      longitude: ponto.longitude,
      observacao: observacao.trim() || null,
    })
    // Deu certo: a janela fecha e este editor some. Só chega aqui com erro.
    if (falha) {
      setErro(falha)
      setSalvando(false)
    }
  }

  const campoDoNome = tipo && (
    <label className={base.campo}>
      <span>Nome do lugar</span>
      <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} placeholder={EXEMPLO[tipo]} />
    </label>
  )

  return (
    <div className={estilos.editor}>
      <fieldset className={estilos.pergunta}>
        <legend>Que lugar é?</legend>
        <div className={estilos.pilulas}>
          {TIPOS.map((t) => (
            <label key={t}>
              <input type="radio" name="tipo-de-lugar" checked={tipo === t} onChange={() => setTipo(t)} />
              <span>{TIPO_DE_LOCAL[t]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {tipo === 'CONSULTORIO' && (
        <p className={estilos.atencao}>
          <Alerta />
          <span>O endereço aparece no seu perfil público. Cadastre só um endereço de trabalho, nunca o da sua casa.</span>
        </p>
      )}

      {tipo &&
        (naLista ? (
          <>
            <EscolherAcademia
              escolhida={escolhida}
              usadas={usadas}
              aoEscolher={escolherAcademia}
              aoNaoAchar={() => setDaLista(false)}
            />
            {escolhida && campoDoNome}
          </>
        ) : (
          <>
            {campoDoNome}
            <MarcarLugar marcado={marcado} aoMarcar={marcar} />
            {tipo === 'ACADEMIA' && (
              <button type="button" className={base.botaoTexto} onClick={() => setDaLista(true)}>
                Procurar na lista de academias
              </button>
            )}
          </>
        ))}

      {tipo && (
        <label className={base.campo}>
          <span>Observação (opcional)</span>
          <textarea value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={200} />
          <small>Dias, horários ou ponto de encontro, como "em frente ao lago". Até 200 caracteres.</small>
        </label>
      )}

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}

      {tipo && (
        <button type="button" className={`${base.botao} ${estilos.salvar}`} onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando…' : 'Salvar lugar'}
        </button>
      )}
    </div>
  )
}

/** Academia: diz onde fica (para a lista mostrar as da região) e escolhe pelo nome. */
function EscolherAcademia({
  escolhida,
  usadas,
  aoEscolher,
  aoNaoAchar,
}: {
  escolhida: AcademiaPerto | null
  usadas: number[]
  aoEscolher: (academia: AcademiaPerto | null) => void
  aoNaoAchar: () => void
}) {
  const [onde, setOnde] = useState<Onde | null>(ondeEstouGuardado)
  const celula = onde ? celulaDe(onde) : null

  function mudarLugar(novo: Onde) {
    guardarOndeEstou(novo)
    setOnde(novo)
  }

  if (escolhida) {
    const endereco = enderecoEscrito(escolhida)
    return (
      <div className={estilos.escolhida}>
        <p className={estilos.rotulo}>Academia</p>
        <p>
          <strong>{escolhida.nome ?? 'Academia sem nome no mapa'}</strong>
        </p>
        {endereco && <p>{endereco}</p>}
        <div className={estilos.acoes}>
          <a href={linkDoMapa(escolhida)} target="_blank" rel="noopener noreferrer" className={base.link}>
            Conferir no mapa
          </a>
          <button type="button" className={base.botaoTexto} onClick={() => aoEscolher(null)}>
            Trocar academia
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={estilos.bloco}>
      <p className={estilos.rotulo}>Ache a academia na lista</p>
      <p className={estilos.ajuda}>Diga perto de onde ela fica, para a lista mostrar as academias da região.</p>
      <OndeEstou valor={onde} aoMudar={mudarLugar} />
      {onde && celula && (
        <AcademiasDaRegiao
          key={`${celula.lat}:${celula.lng}`}
          lat={celula.lat}
          lng={celula.lng}
          onde={onde}
          usadas={usadas}
          aoEscolher={aoEscolher}
        />
      )}
      <button type="button" className={base.botaoTexto} onClick={aoNaoAchar}>
        Não achei a minha academia
      </button>
    </div>
  )
}

/** As academias do quadrado onde a pessoa disse estar e dos vizinhos, filtradas pelo nome, das mais perto. */
function AcademiasDaRegiao({
  lat,
  lng,
  onde,
  usadas,
  aoEscolher,
}: {
  lat: number
  lng: number
  onde: Onde
  usadas: number[]
  aoEscolher: (academia: AcademiaPerto) => void
}) {
  const buscar = useCallback(() => buscarPerto({ lat, lng }, 1), [lat, lng])
  const { carga, recarregar } = useCarregar(buscar)
  const [filtro, setFiltro] = useState('')

  if (carga.fase === 'carregando') return <p className={estilos.ajuda}>Procurando academias…</p>
  if (carga.fase === 'erro') {
    return (
      <p className={estilos.ajuda}>
        Não foi possível carregar a lista.{' '}
        <button type="button" className={base.botaoTexto} onClick={recarregar}>
          Tentar de novo
        </button>
      </p>
    )
  }
  if (carga.dados.academias.length === 0) {
    return (
      <p className={estilos.ajuda}>
        {carga.dados.listaPronta ? 'Não achamos academias nesta região.' : 'A lista de academias ainda está sendo preparada.'}{' '}
        Toque em "Não achei a minha academia" e marque o endereço.
      </p>
    )
  }

  const procurado = simples(filtro.trim())
  const opcoes = carga.dados.academias
    .filter((a) => a.academiaId === null || !usadas.includes(a.academiaId))
    .filter((a) => !procurado || simples(`${a.nome ?? ''} ${a.endereco ?? ''} ${a.bairro ?? ''}`).includes(procurado))
    .map((a) => ({ academia: a, km: distanciaKm(onde, a) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, OPCOES)

  return (
    <>
      <label className={`${base.campo} ${estilos.largo}`}>
        <span>Procurar pelo nome</span>
        <input type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} maxLength={80} />
      </label>
      {opcoes.length === 0 ? (
        <p className={estilos.ajuda}>Nenhuma academia com esse nome por perto.</p>
      ) : (
        <ul className={estilos.opcoes}>
          {opcoes.map(({ academia, km }) => (
            <li key={academia.chave}>
              <button type="button" onClick={() => aoEscolher(academia)}>
                <strong>{academia.nome ?? 'Academia sem nome no mapa'}</strong>
                <span>{[enderecoEscrito(academia), `a ${distanciaEscrita(km)}`].filter(Boolean).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

const marcadoDe = (e: Endereco): Marcado => ({
  endereco: e.endereco,
  bairro: e.bairro,
  cidade: e.cidade,
  uf: e.uf,
  latitude: e.latitude,
  longitude: e.longitude,
})

/** Lugar fora da lista: procura o endereço, ou usa a localização de quem está lá agora. */
function MarcarLugar({
  marcado,
  aoMarcar,
}: {
  marcado: Marcado | null
  aoMarcar: (ponto: Marcado | null, nomeAchado: string | null) => void
}) {
  const [texto, setTexto] = useState('')
  const [achados, setAchados] = useState<Endereco[] | null>(null)
  const [buscando, setBuscando] = useState<'texto' | 'aparelho' | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function procurar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    if (texto.trim().length < 3) {
      setErro('Escreva o endereço ou o nome do lugar, com a cidade.')
      return
    }
    setBuscando('texto')
    try {
      const resultado = await procurarEndereco(texto.trim())
      setAchados(resultado)
      if (resultado.length === 0) setErro('Não achamos esse endereço. Confira e acrescente a cidade.')
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível procurar o endereço. Tente de novo.'))
    } finally {
      setBuscando(null)
    }
  }

  async function estouAqui() {
    setErro(null)
    setBuscando('aparelho')
    try {
      const ponto = await minhaLocalizacao()
      try {
        const achado = await enderecoDoPonto(ponto.latitude, ponto.longitude)
        aoMarcar(marcadoDe(achado), achado.nome)
      } catch {
        // Sem o endereço (busca fora do ar, por exemplo), o ponto já basta.
        aoMarcar({ endereco: null, bairro: null, cidade: null, uf: null, ...ponto }, null)
      }
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não deu para saber onde você está.')
    } finally {
      setBuscando(null)
    }
  }

  if (marcado) {
    return (
      <div className={estilos.escolhida}>
        <p className={estilos.rotulo}>Onde fica</p>
        <p>{enderecoEscrito(marcado) || 'O ponto marcado pela sua localização'}</p>
        <div className={estilos.acoes}>
          <a href={linkDoMapa(marcado)} target="_blank" rel="noopener noreferrer" className={base.link}>
            Conferir no mapa
          </a>
          <button
            type="button"
            className={base.botaoTexto}
            onClick={() => {
              setAchados(null)
              aoMarcar(null, null)
            }}
          >
            Trocar endereço
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={estilos.bloco}>
      <form className={estilos.procurar} onSubmit={procurar}>
        <label className={`${base.campo} ${estilos.largo}`}>
          <span>Endereço ou nome do lugar, com a cidade</span>
          <input
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={160}
            placeholder="Rua das Flores, 100, Campinas"
          />
        </label>
        <button type="submit" className={base.botaoSec} disabled={buscando !== null}>
          {buscando === 'texto' ? 'Procurando…' : 'Procurar endereço'}
        </button>
      </form>

      {achados && achados.length > 0 && (
        <ul className={estilos.opcoes}>
          {achados.map((achado, i) => (
            <li key={`${achado.latitude},${achado.longitude},${i}`}>
              <button type="button" onClick={() => aoMarcar(marcadoDe(achado), achado.nome)}>
                <strong>{achado.nome ?? achado.endereco ?? 'Lugar achado'}</strong>
                <span>{enderecoEscrito(achado) || achado.descricao}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className={base.botaoSec} onClick={estouAqui} disabled={buscando !== null}>
        {buscando === 'aparelho' ? 'Procurando você…' : 'Estou no lugar: usar minha localização'}
      </button>

      {erro && (
        <p role="alert" className={base.erro}>
          {erro}
        </p>
      )}
    </div>
  )
}
