import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listarProfissionais } from '../api/profissionais'
import type { Profissional } from '../api/profissionais'
import { EM_ABERTO, listarVinculos } from '../api/vinculos'
import type { Vinculo } from '../api/vinculos'
import { Avatar } from '../components/Avatar'
import { Lupa, Pino, SetaDireita } from '../components/Icones'
import { SeusProfissionais } from '../components/SeusProfissionais'
import base from '../styles/base.module.css'
import { PAPEL, reais } from '../textos'
import { useCarregar } from '../useCarregar'
import estilos from './Profissionais.module.css'

type Tipo = Profissional['tipo']
type Papel = 'todos' | Tipo

/** Sempre nessa ordem, cada papel na sua seção. */
const TIPOS: Tipo[] = ['treinador', 'nutricionista']

const PALAVRAS: Record<Tipo, { titulo: string; plural: string; singular: string }> = {
  treinador: { titulo: 'Treinadores', plural: 'treinadores', singular: 'treinador' },
  nutricionista: { titulo: 'Nutricionistas', plural: 'nutricionistas', singular: 'nutricionista' },
}

const PILULAS: { papel: Papel; rotulo: string }[] = [
  { papel: 'todos', rotulo: 'Todos' },
  { papel: 'treinador', rotulo: 'Treinadores' },
  { papel: 'nutricionista', rotulo: 'Nutricionistas' },
]

const semAcento = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** Cada palavra buscada tem de aparecer no nome ou na especialidade, sem ligar para acento nem maiúscula. */
function combina(profissional: Profissional, termos: string[]) {
  const onde = semAcento(`${profissional.nome} ${profissional.especialidade ?? ''}`)
  return termos.every((termo) => onde.includes(termo))
}

/**
 * Aluno: no alto, os profissionais dele (o mesmo "Seus profissionais" do Início, com cancelar e encerrar, e uma vaga
 * para cada papel que falta); embaixo, os outros, separados em treinadores e nutricionistas (decidido pelo dono em
 * 30/11/2026: o aluno procura um de cada), com busca por nome ou especialidade, pílulas de papel e o filtro de quem
 * atende presencialmente. O papel escolhido fica no endereço (`?papel=treinador`), para o Início levar direto a ele.
 * As duas partes carregam separadas: se os vínculos falharem, a lista aparece inteira.
 */
export function Profissionais() {
  const profissionais = useCarregar(listarProfissionais)
  const vinculos = useCarregar(listarVinculos)
  const [params, setParams] = useSearchParams()
  const [soPresencial, setSoPresencial] = useState(false)
  const [busca, setBusca] = useState('')
  const tituloDaLista = useRef<HTMLHeadingElement>(null)

  const doEndereco = params.get('papel')
  const papel: Papel = doEndereco === 'treinador' || doEndereco === 'nutricionista' ? doEndereco : 'todos'

  function escolherPapel(novo: Papel) {
    setParams(novo === 'todos' ? {} : { papel: novo }, { replace: true })
  }

  /** A vaga de "Seus profissionais" leva à lista já no papel dela. */
  function verPapel(tipo: Tipo) {
    escolherPapel(tipo)
    tituloDaLista.current?.focus()
  }

  const abertos = vinculos.carga.fase === 'pronto' ? vinculos.carga.dados.filter((v) => EM_ABERTO.includes(v.status)) : []
  const meus = new Set(abertos.map((v) => v.profissional.id))
  const lista = profissionais.carga.fase === 'pronto' ? profissionais.carga.dados : null
  const termos = semAcento(busca).split(/\s+/).filter(Boolean)
  const tipos = papel === 'todos' ? TIPOS : [papel]

  const secoes = lista
    ? tipos.map((tipo) => {
        const todos = lista.filter((p) => p.tipo === tipo)
        const outros = todos.filter((p) => !meus.has(p.id))
        const mostrados = outros.filter((p) => (!soPresencial || p.locais.length > 0) && combina(p, termos))
        return { tipo, todos, outros, mostrados }
      })
    : []
  const quantos = secoes.reduce((soma, secao) => soma + secao.mostrados.length, 0)

  return (
    <section className={estilos.pagina}>
      <h1 className={base.titulo}>Profissionais</h1>
      <p className={`${base.apoio} ${estilos.apoio}`}>
        Você pode ter um treinador e um nutricionista. Abra o perfil para ver a apresentação e pedir acompanhamento.
      </p>

      <SeusProfissionais
        carga={vinculos.carga}
        recarregar={vinculos.recarregar}
        naPaginaDeProfissionais
        verPapel={verPapel}
      />

      <h2 ref={tituloDaLista} tabIndex={-1} className={`${base.subtitulo} ${estilos.tituloDaLista}`}>
        {meus.size > 0 ? 'Outros profissionais' : 'Todos os profissionais'}
      </h2>

      <div className={estilos.barra}>
        <label className={estilos.busca}>
          <Lupa />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou especialidade"
            aria-label="Buscar por nome ou especialidade"
          />
        </label>

        <Link to="/perto" className={`${base.botaoSec} ${estilos.perto}`}>
          <Pino tamanho={18} />
          Perto de você
        </Link>

        <div className={estilos.filtros}>
          <div className={estilos.pilulas} role="group" aria-label="Papel">
            {PILULAS.map((pilula) => (
              <button
                key={pilula.papel}
                type="button"
                aria-pressed={papel === pilula.papel}
                onClick={() => escolherPapel(pilula.papel)}
              >
                {pilula.rotulo}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={estilos.presencial}
            aria-pressed={soPresencial}
            onClick={() => setSoPresencial(!soPresencial)}
          >
            <Pino tamanho={16} />
            Atendem presencialmente
          </button>
        </div>
      </div>

      {/* Quem não enxerga a lista mudar ouve quantos sobraram depois de buscar ou filtrar. */}
      <p className={estilos.soLeitor} aria-live="polite">
        {lista && (termos.length > 0 || soPresencial || papel !== 'todos')
          ? `${quantos} ${quantos === 1 ? 'profissional' : 'profissionais'} na lista`
          : ''}
      </p>

      {profissionais.carga.fase === 'carregando' && <p className={base.aviso}>Carregando profissionais…</p>}

      {profissionais.carga.fase === 'erro' && (
        <div className={base.aviso}>
          <strong>Não foi possível carregar os profissionais.</strong>
          <button type="button" className={base.botaoSec} style={{ marginTop: 12 }} onClick={profissionais.recarregar}>
            Tentar de novo
          </button>
        </div>
      )}

      {secoes.map((secao) => (
        <Secao
          key={secao.tipo}
          {...secao}
          aberto={abertos.find((v) => v.profissional.tipo === secao.tipo)}
          busca={termos.length > 0 ? busca.trim() : null}
          soPresencial={soPresencial}
        />
      ))}
    </section>
  )
}

type PropsDaSecao = {
  tipo: Tipo
  /** Todos os profissionais deste papel, inclusive os do aluno. */
  todos: Profissional[]
  /** Os que o aluno ainda não tem nem pediu. */
  outros: Profissional[]
  /** Os outros que passam pela busca e pelo filtro, em ordem de nome (o servidor só manda quem tem mensalidade). */
  mostrados: Profissional[]
  /** O acompanhamento (ou pedido) que o aluno já tem neste papel. */
  aberto: Vinculo | undefined
  busca: string | null
  soPresencial: boolean
}

function Secao({ tipo, todos, outros, mostrados, aberto, busca, soPresencial }: PropsDaSecao) {
  const palavras = PALAVRAS[tipo]
  const id = `secao-${tipo}`
  const nenhum = todos.length > outros.length ? `Nenhum outro ${palavras.singular}` : `Nenhum ${palavras.singular}`

  return (
    <section className={estilos.secao} aria-labelledby={id}>
      <h3 id={id} className={estilos.tituloDaSecao}>
        {palavras.titulo}
        {outros.length > 0 && <span className={estilos.contagem}>{mostrados.length}</span>}
      </h3>

      {/* Com alguém do papel (ou pedido em aberto), o aluno não pede outro do mesmo papel, mas pode olhar os perfis. */}
      {aberto && (
        <p className={base.apoio}>
          {aberto.status === 'ATIVO'
            ? `Você já tem acompanhamento com ${aberto.profissional.nome}. Para trocar, encerre em "Seus profissionais".`
            : `Você já tem um pedido em aberto com ${aberto.profissional.nome}. Para pedir a outro ${palavras.singular}, cancele o pedido em "Seus profissionais".`}
        </p>
      )}

      {outros.length === 0 ? (
        <p className={base.aviso}>
          <strong>
            {todos.length === 0
              ? `Ainda não há ${palavras.plural} no Life Fit.`
              : `Não há outros ${palavras.plural} por enquanto.`}
          </strong>
        </p>
      ) : mostrados.length === 0 ? (
        <p className={base.aviso}>
          {busca ? (
            <>
              <strong>
                {nenhum} encontrado com “{busca}”.
              </strong>
              {soPresencial
                ? 'A busca está só entre os que atendem presencialmente.'
                : 'Confira a escrita ou tente outra especialidade.'}
            </>
          ) : (
            <>
              <strong>{nenhum} cadastrou onde atende presencialmente.</strong>
              Por enquanto, eles atendem só online.
            </>
          )}
        </p>
      ) : (
        <ul className={estilos.lista}>
          {mostrados.map((profissional) => (
            <CartaoDoProfissional key={profissional.id} profissional={profissional} />
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * Três zonas: quem é (avatar, nome, papel e especialidade), as etiquetas e, à direita, a mensalidade com o
 * "Ver perfil". O cartão inteiro abre o perfil (o link do nome cobre o cartão), então há uma parada só no teclado.
 */
function CartaoDoProfissional({ profissional }: { profissional: Profissional }) {
  const presencial = profissional.locais.length > 0
  return (
    <li className={estilos.cartao}>
      <Avatar nome={profissional.nome} foto={profissional.foto} />
      <div className={estilos.quem}>
        <h4>
          <Link to={`/profissionais/${profissional.id}`}>{profissional.nome}</Link>
        </h4>
        <p>
          {PAPEL[profissional.tipo]}
          {profissional.especialidade && (
            <>
              <span aria-hidden="true"> · </span>
              <span className={estilos.soLeitor}>, </span>
              {profissional.especialidade}
            </>
          )}
        </p>
      </div>
      {presencial && (
        <div className={estilos.etiquetas}>
          <span className={estilos.etiquetaPresencial}>
            <Pino tamanho={14} />
            Atende presencialmente
          </span>
        </div>
      )}
      <div className={estilos.preco}>
        {profissional.precoMensal === null ? (
          <span className={estilos.semPreco}>Sem mensalidade definida</span>
        ) : (
          <>
            <strong>{reais(profissional.precoMensal)}</strong>
            <span aria-hidden="true">/mês</span>
            <span className={estilos.soLeitor}> por mês</span>
          </>
        )}
      </div>
      <span className={estilos.ver} aria-hidden="true">
        Ver perfil
        <SetaDireita tamanho={16} />
      </span>
    </li>
  )
}
