import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { buscarUsuarioAtual } from '../api/auth'
import { ApiError } from '../api/client'
import { confirmarEmail, criarSenhaNova, pedirSenhaNova } from '../api/email'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { casaDe } from '../navegacao'
import { useEmailAtivo } from '../useEmailAtivo'
import estilos from './PeloEmail.module.css'

/*
 * As telas que os links dos emails abrem, e o "Esqueci minha senha" que pede um deles. Públicas: o link pode ser
 * aberto em outro aparelho, sem login.
 */

const mensagemDe = (falha: unknown) =>
  falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.'

const LINK_INCOMPLETO = 'Este link está incompleto. Abra de novo o link do email, copiando o endereço inteiro.'

/**
 * O código vem no fim do link do email, depois do # (assim ele não vai ao servidor ao abrir a página nem fica nos
 * registros). É lido na chegada e tirado do endereço, para não ficar no histórico do navegador.
 */
function useCodigoDoLink() {
  const location = useLocation()
  const navigate = useNavigate()
  const [codigo] = useState(() => {
    const valor = new URLSearchParams(location.hash.slice(1)).get('codigo')
    return valor && /^[A-Za-z0-9_-]{20,100}$/.test(valor) ? valor : null
  })

  useEffect(() => {
    if (location.hash) navigate({ pathname: location.pathname, search: location.search }, { replace: true })
    // Só na chegada à tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return codigo
}

/** Faixa de marca e um cartão no meio, como nas outras páginas públicas. */
function Moldura({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { usuario } = useAuth()
  return (
    <div className={estilos.pagina}>
      <header className={estilos.topo}>
        <Link to="/" className={estilos.marca} aria-label="Life Fit, página inicial">
          <Logo />
        </Link>
        {usuario ? (
          <Link to={casaDe(usuario.tipo)} className={estilos.topoLink}>
            Voltar ao app
          </Link>
        ) : (
          <Link to="/login" className={estilos.topoLink}>
            Entrar
          </Link>
        )}
      </header>
      <main className={estilos.conteudo}>
        <div className={estilos.cartao}>
          <h1 className={estilos.titulo}>{titulo}</h1>
          {children}
        </div>
      </main>
    </div>
  )
}

/** Pede o link para criar uma senha nova. A resposta é a mesma exista a conta ou não. */
export function EsqueciSenha() {
  const location = useLocation()
  const ativo = useEmailAtivo()
  const [email, setEmail] = useState(() => (location.state as { email?: string } | null)?.email ?? '')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [pronto, setPronto] = useState<string | null>(null)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      setPronto((await pedirSenhaNova(email.trim())).mensagem)
    } catch (falha) {
      setErro(mensagemDe(falha))
    } finally {
      setEnviando(false)
    }
  }

  if (ativo === null) {
    return (
      <Moldura titulo="Esqueci minha senha">
        <p className={estilos.apoio} role="status">
          Carregando…
        </p>
      </Moldura>
    )
  }

  if (!ativo) {
    return (
      <Moldura titulo="Esqueci minha senha">
        <p className={estilos.apoio}>
          Por enquanto não dá para criar uma senha nova pelo site. Se a sua conta está ligada ao Google, entre com o
          Google.
        </p>
        <Link to="/login" state={{ email }} className={estilos.botao}>
          Voltar para entrar
        </Link>
      </Moldura>
    )
  }

  if (pronto) {
    return (
      <Moldura titulo="Confira seu email">
        <p className={estilos.ok} role="status">
          {pronto}
        </p>
        <p className={estilos.apoio}>
          Não chegou em alguns minutos? Confira a caixa de spam ou{' '}
          <button type="button" className={estilos.textoBotao} onClick={() => setPronto(null)}>
            peça de novo
          </button>
          .
        </p>
        <Link to="/login" state={{ email }} className={estilos.botao}>
          Voltar para entrar
        </Link>
      </Moldura>
    )
  }

  return (
    <Moldura titulo="Esqueci minha senha">
      <p className={estilos.apoio}>Digite o email da sua conta. Mandamos para ele um link para criar uma senha nova.</p>
      {erro && (
        <p role="alert" className={estilos.erro}>
          {erro}
        </p>
      )}
      <form onSubmit={enviar} className={estilos.form}>
        <label className={estilos.campo}>
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="voce@email.com"
            maxLength={120}
            required
          />
        </label>
        <button type="submit" className={estilos.enviar} disabled={enviando}>
          {enviando ? 'Aguarde…' : 'Mandar o link'}
        </button>
      </form>
      <p className={estilos.troca}>
        <Link to="/login" state={{ email }}>
          Voltar para entrar
        </Link>
      </p>
    </Moldura>
  )
}

/** A tela do link "Criar senha nova": a senha nova encerra as sessões abertas da conta, inclusive a deste navegador. */
export function RedefinirSenha() {
  const codigo = useCodigoDoLink()
  const { usuario, sair } = useAuth()
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [linkNaoVale, setLinkNaoVale] = useState<string | null>(codigo ? null : LINK_INCOMPLETO)
  const [emailDaConta, setEmailDaConta] = useState<string | null>(null)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!codigo) return
    setErro(null)
    setEnviando(true)
    try {
      const { email } = await criarSenhaNova(codigo, senha)
      // O servidor já encerrou as sessões da conta; aqui só esquece quem estava logado.
      if (usuario) await sair().catch(() => {})
      setEmailDaConta(email)
    } catch (falha) {
      if (falha instanceof ApiError && falha.status === 410) setLinkNaoVale(falha.message)
      else setErro(mensagemDe(falha))
    } finally {
      setEnviando(false)
    }
  }

  if (emailDaConta) {
    return (
      <Moldura titulo="Senha nova salva">
        <p className={estilos.ok} role="status">
          Pronto. Agora entre com a senha nova. Por segurança, os aparelhos que estavam com a conta aberta precisam
          entrar de novo.
        </p>
        <Link to="/login" state={{ email: emailDaConta }} className={estilos.botao}>
          Entrar
        </Link>
      </Moldura>
    )
  }

  if (linkNaoVale) {
    return (
      <Moldura titulo="Criar senha nova">
        <p className={estilos.erro} role="alert">
          {linkNaoVale}
        </p>
        <Link to="/esqueci-senha" className={estilos.botao}>
          Pedir outro link
        </Link>
      </Moldura>
    )
  }

  return (
    <Moldura titulo="Criar senha nova">
      <p className={estilos.apoio}>Escolha a senha nova da sua conta do Life Fit.</p>
      {erro && (
        <p role="alert" className={estilos.erro}>
          {erro}
        </p>
      )}
      <form onSubmit={enviar} className={estilos.form}>
        <div className={estilos.campo}>
          <label htmlFor="senha-nova">Senha nova</label>
          <div className={estilos.senha}>
            <input
              id="senha-nova"
              type={mostrarSenha ? 'text' : 'password'}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              aria-describedby="senha-nova-dica"
              required
            />
            <button
              type="button"
              className={estilos.olho}
              onClick={() => setMostrarSenha((atual) => !atual)}
              aria-pressed={mostrarSenha}
            >
              {mostrarSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          <small id="senha-nova-dica">Pelo menos 8 caracteres.</small>
        </div>
        <button type="submit" className={estilos.enviar} disabled={enviando}>
          {enviando ? 'Aguarde…' : 'Salvar senha nova'}
        </button>
      </form>
    </Moldura>
  )
}

type Confirmacao = { fase: 'confirmando' } | { fase: 'pronto'; email: string } | { fase: 'erro'; mensagem: string }

/** A tela do link "Confirmar email": confirma na chegada, sem pedir nada. */
export function ConfirmarEmail() {
  const codigo = useCodigoDoLink()
  const { usuario, atualizarUsuario } = useAuth()
  const [estado, setEstado] = useState<Confirmacao>(() =>
    codigo ? { fase: 'confirmando' } : { fase: 'erro', mensagem: LINK_INCOMPLETO },
  )
  // Um pedido só, mesmo se a tela montar duas vezes.
  const pediu = useRef(false)

  useEffect(() => {
    if (!codigo || pediu.current) return
    pediu.current = true
    confirmarEmail(codigo)
      .then(async ({ email }) => {
        setEstado({ fase: 'pronto', email })
        // Se este navegador está logado, o aviso de email não confirmado some.
        const atual = await buscarUsuarioAtual().catch(() => null)
        if (atual) atualizarUsuario(atual)
      })
      .catch((falha: unknown) => setEstado({ fase: 'erro', mensagem: mensagemDe(falha) }))
  }, [codigo, atualizarUsuario])

  if (estado.fase === 'confirmando') {
    return (
      <Moldura titulo="Confirmar email">
        <p className={estilos.apoio} role="status">
          Confirmando…
        </p>
      </Moldura>
    )
  }

  if (estado.fase === 'pronto') {
    return (
      <Moldura titulo="Email confirmado">
        <p className={estilos.ok} role="status">
          Pronto: o email <strong className={estilos.email}>{estado.email}</strong> está confirmado.
        </p>
        {usuario ? (
          <Link to={casaDe(usuario.tipo)} className={estilos.botao}>
            Continuar
          </Link>
        ) : (
          <Link to="/login" state={{ email: estado.email }} className={estilos.botao}>
            Entrar
          </Link>
        )}
      </Moldura>
    )
  }

  return (
    <Moldura titulo="Confirmar email">
      <p className={estilos.erro} role="alert">
        {estado.mensagem}
      </p>
      {usuario ? (
        <Link to="/conta" className={estilos.botao}>
          Ir para sua conta
        </Link>
      ) : (
        <Link to="/login" className={estilos.botao}>
          Entrar
        </Link>
      )}
    </Moldura>
  )
}
