import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { listarProfissionais } from '../api/profissionais'
import type { Profissional } from '../api/profissionais'
import { Logo } from '../components/Logo'
import { MascoteQueFala } from '../components/Mascote'
import { definirTema, temaAtual } from '../tema'
import { useLegal } from '../useLegal'
import { mensalidade } from '../textos'
import estilos from './PaginaInicial.module.css'

/** O /login abre no modo "criar conta" quando recebe este estado. */
const CRIAR_CONTA = { modo: 'criar' }

const PASSOS = [
  {
    titulo: 'Escolha seus profissionais',
    texto: 'Veja a apresentação e a mensalidade de cada um e peça acompanhamento a um treinador e a um nutricionista.',
    amostra: { rotulo: 'Treinador, hipertrofia', destaque: 'R$ 180,00 por mês', linhas: ['Pedir acompanhamento'] },
  },
  {
    titulo: 'Receba sua ficha e sua dieta',
    texto: 'O treinador monta seu treino e o nutricionista monta sua dieta. Os dois ficam na sua conta.',
    amostra: { rotulo: 'Ficha B', destaque: 'Costas e bíceps', linhas: ['Puxada frontal, 4 × 10', 'Remada curvada, 4 × 8', 'Rosca direta, 3 × 12'] },
  },
  {
    titulo: 'Registre cada série',
    texto: 'Marque a carga e as repetições pelo celular. Seus profissionais veem sua evolução e ajustam o plano.',
    amostra: { rotulo: 'Série 3 de 4', destaque: '40 kg × 8', linhas: ['Da última vez: 37,5 kg × 8'] },
  },
]

const ROTULO: Record<Profissional['tipo'], string> = {
  treinador: 'Treinador',
  nutricionista: 'Nutricionista',
}

type Estado = { fase: 'carregando' } | { fase: 'erro' } | { fase: 'pronto'; lista: Profissional[] }

/** Página inicial pública: chamada, como funciona, profissionais e rodapé. */
export function PaginaInicial() {
  const [estado, setEstado] = useState<Estado>({ fase: 'carregando' })
  const [tentativa, setTentativa] = useState(0)
  const [tema, setTema] = useState(temaAtual)
  const { hash } = useLocation()
  const [busca, setBusca] = useSearchParams()
  const contaApagada = busca.get('conta') === 'apagada'

  useEffect(() => {
    let ativo = true
    listarProfissionais().then(
      (lista) => {
        if (ativo) setEstado({ fase: 'pronto', lista })
      },
      () => {
        if (ativo) setEstado({ fase: 'erro' })
      },
    )
    return () => {
      ativo = false
    }
  }, [tentativa])

  // Quem volta do perfil de um profissional ("/#profissionais") cai de novo na lista, depois que ela carrega.
  const pronto = estado.fase === 'pronto'
  useEffect(() => {
    if (pronto && hash === '#profissionais') document.getElementById('profissionais')?.scrollIntoView()
  }, [pronto, hash])

  function tentarDeNovo() {
    setEstado({ fase: 'carregando' })
    setTentativa((n) => n + 1)
  }

  function trocarTema() {
    const novo = tema === 'dark' ? 'light' : 'dark'
    definirTema(novo)
    setTema(novo)
  }

  return (
    <div className={estilos.pagina}>
      {/* Quem acabou de apagar a conta cai aqui (ApagarConta recarrega o site em "/?conta=apagada"). */}
      {contaApagada && (
        <div className={estilos.contaApagada} role="status">
          <p>
            <strong>Sua conta foi apagada.</strong> Seus dados saíram do Life Fit.
          </p>
          <button type="button" onClick={() => setBusca({}, { replace: true })}>
            Fechar aviso
          </button>
        </div>
      )}

      <header className={estilos.bloco}>
        <div className={estilos.topo}>
          <Logo />
          <Link to="/login" className={estilos.entrar}>
            Entrar
          </Link>
        </div>
        <div className={estilos.abertura}>
          <div>
            <h1 className={estilos.titulo}>
              <span>Sua ficha.</span>
              <span>Sua dieta.</span>
              <span>Sua evolução.</span>
              <strong>Com um profissional de verdade.</strong>
            </h1>
            <p className={estilos.texto}>
              Escolha um treinador e um nutricionista, receba seu plano e registre cada série pelo celular. Eles
              acompanham e ajustam.
            </p>
            <div className={estilos.acoes}>
              <Link to="/login" state={CRIAR_CONTA} className={estilos.botao}>
                Criar conta
              </Link>
              <a href="#profissionais" className={estilos.botaoVazado}>
                Ver profissionais
              </a>
            </div>
          </div>

          {/* Vitrine do produto: o Zaí em pé sobre os cartões de exemplo, só ilustrativos. */}
          <div className={estilos.vitrine} aria-hidden="true">
            <MascoteQueFala qual="zai" fala="Oi! Eu sou o Zaí. Bora começar?" className={estilos.zai} />
            <div className={`${estilos.amostra} ${estilos.amostraTreino}`}>
              <small>Treino de hoje</small>
              <b>Costas e bíceps</b>
              <p>Puxada frontal, série 3 de 4</p>
              <div className={estilos.bolas}>
                <i className={estilos.bolaFeita} />
                <i className={estilos.bolaFeita} />
                <i className={estilos.bolaVez} />
                <i />
              </div>
            </div>
            <div className={`${estilos.amostra} ${estilos.amostraPeso}`}>
              <small>Peso em 8 semanas</small>
              <b>66,1 kg</b>
              <svg viewBox="0 0 160 46" fill="none">
                <path d="M2,8 L24,12 L46,20 L68,17 L90,27 L112,32 L134,38 L156,42" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className={`${estilos.amostra} ${estilos.amostraPedido}`}>
              <small>Seu treinador</small>
              <b>Pedido aceito</b>
              <p>O acompanhamento já pode começar</p>
            </div>
          </div>
        </div>
        <svg className={estilos.pulso} viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,40 H338 L356,28 L374,52 L398,6 L422,48 L436,40 H600"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </header>

      <main>
        <section className={estilos.secao} aria-labelledby="como-funciona">
          <h2 id="como-funciona" className={estilos.empilhado}>
            <span>Três passos.</span>
            <strong>Como funciona.</strong>
          </h2>
          <ol className={estilos.passos}>
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo} className={estilos.passo}>
                <div className={estilos.passoAmostra} aria-hidden="true">
                  <div className={estilos.amostra}>
                    <small>{passo.amostra.rotulo}</small>
                    <b>{passo.amostra.destaque}</b>
                    {passo.amostra.linhas.map((linha) => (
                      <p key={linha}>{linha}</p>
                    ))}
                  </div>
                </div>
                <span className={estilos.numero} aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{passo.titulo}</h3>
                <p>{passo.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="profissionais" className={estilos.secao} aria-labelledby="titulo-profissionais">
          <h2 id="titulo-profissionais" className={estilos.empilhado}>
            <span>Treinadores.</span>
            <span>Nutricionistas.</span>
            <strong>Quem atende pela Life Fit.</strong>
          </h2>

          {estado.fase === 'carregando' && (
            <p className={estilos.aviso} role="status">
              Carregando profissionais…
            </p>
          )}

          {estado.fase === 'erro' && (
            <div className={estilos.aviso} role="alert">
              <p>Não foi possível carregar os profissionais.</p>
              <button type="button" className={estilos.botaoSecundario} onClick={tentarDeNovo}>
                Tentar de novo
              </button>
            </div>
          )}

          {estado.fase === 'pronto' && estado.lista.length === 0 && (
            <div className={estilos.aviso}>
              <p className={estilos.avisoTitulo}>Ainda não há profissionais cadastrados.</p>
              <p>É treinador ou nutricionista? Crie sua conta e seja o primeiro a aparecer aqui.</p>
              <Link to="/login" state={CRIAR_CONTA} className={estilos.botaoClaro}>
                Criar conta
              </Link>
            </div>
          )}

          {estado.fase === 'pronto' && estado.lista.length > 0 && (
            <>
              <ul className={estilos.lista}>
                {estado.lista.map((p) => (
                  <li key={p.id} className={estilos.cartao}>
                    {p.foto ? (
                      <img className={estilos.foto} src={p.foto} alt="" loading="lazy" />
                    ) : (
                      <span className={estilos.foto} aria-hidden="true">
                        {iniciais(p.nome)}
                      </span>
                    )}
                    <div className={estilos.quem}>
                      <h3>
                        {/* O link cobre o cartão inteiro (ver .cartao a::after). */}
                        <Link to={`/profissionais/${p.id}`}>{p.nome}</Link>
                      </h3>
                      <p>
                        {ROTULO[p.tipo]}
                        {p.especialidade && `, ${p.especialidade}`}
                      </p>
                      {p.precoMensal !== null && <p className={estilos.preco}>{mensalidade(p.precoMensal)}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className={estilos.chamadaFinal} aria-labelledby="titulo-final">
          <h2 id="titulo-final" className={estilos.empilhado}>
            <span>Sem ficha de papel.</span>
            <span>Sem treino no escuro.</span>
            <strong>Comece com quem entende.</strong>
          </h2>
          <div className={estilos.acoes}>
            <Link to="/login" state={CRIAR_CONTA} className={estilos.botao}>
              Criar conta
            </Link>
            <Link to="/login" className={estilos.botaoVazado}>
              Já tenho conta
            </Link>
          </div>
        </section>
      </main>

      <footer className={estilos.rodape}>
        <div>
          <Logo />
          <p>Treino e dieta com acompanhamento profissional.</p>
          <Fornecedor />
        </div>
        <nav className={estilos.rodapeLinks} aria-label="Rodapé">
          <Link to="/login">Entrar</Link>
          <Link to="/login" state={CRIAR_CONTA}>
            Criar conta
          </Link>
          <Link to="/termos">Termos de uso</Link>
          <Link to="/privacidade">Privacidade</Link>
          <button type="button" onClick={trocarTema}>
            {tema === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
          </button>
        </nav>
      </footer>
    </div>
  )
}

/**
 * Quem oferece o app (nome e CPF ou CNPJ, endereço e email), como pede o Decreto 7.962/2013. Vem da configuração
 * do servidor; enquanto o dono não preenche, não aparece.
 */
function Fornecedor() {
  const { controlador, endereco, email } = useLegal()
  const partes = [controlador, endereco, email].filter((parte): parte is string => Boolean(parte))
  if (partes.length === 0) return null
  return <p className={estilos.fornecedor}>{partes.join(' · ')}</p>
}

/** Primeira letra do primeiro e do último nome, para quem não tem foto. */
function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return ''
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}
