import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { Tipo } from '../api/auth'
import { ApiError, renovarCsrf } from '../api/client'
import { buscarGooglePendente, cadastrarComGoogle, cancelarGoogle, googleAtivo, ligarGoogle } from '../api/google'
import batida from '../assets/mascotes/batida-nutri.webp'
import nana from '../assets/mascotes/nana-treino.webp'
import zai from '../assets/mascotes/zai-inspecionando.webp'
import { useAuth } from '../auth/AuthContext'
import { Aceites } from '../components/Aceites'
import { BotaoDoGoogle } from '../components/BotaoDoGoogle'
import { Logo } from '../components/Logo'
import { useEmailAtivo } from '../useEmailAtivo'
import estilos from './Login.module.css'

/** googleNovo: voltou do Google com um email sem conta ("Falta pouco"). googleLigar: o email já tem conta, falta a senha. */
type Modo = 'entrar' | 'criar' | 'googleNovo' | 'googleLigar'

const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'aluno', rotulo: 'Aluno' },
  { valor: 'treinador', rotulo: 'Treinador' },
  { valor: 'nutricionista', rotulo: 'Nutricionista' },
]

/** Para onde voltar depois do Google (o estado da rota se perde na ida e volta). */
const VOLTAR_DEPOIS_DO_GOOGLE = 'lifefit:voltar-depois-do-google'

/** O servidor volta do Google para /login?google=... (EntrarComGoogle). O aviso de cada volta que não deu certo. */
function avisoDoGoogle(retorno: string | null) {
  if (retorno === 'erro') return 'Não foi possível entrar com o Google. Tente de novo.'
  if (retorno === 'outra') {
    return 'Este email já está ligado a outra conta Google. Entre com email e senha, ou com a conta Google que você usou antes.'
  }
  return null
}

function lembrarVolta(destino: string | undefined) {
  try {
    if (destino) sessionStorage.setItem(VOLTAR_DEPOIS_DO_GOOGLE, destino)
    else sessionStorage.removeItem(VOLTAR_DEPOIS_DO_GOOGLE)
  } catch {
    // Sem armazenamento do navegador, volta para a primeira tela.
  }
}

function lerVolta() {
  try {
    const destino = sessionStorage.getItem(VOLTAR_DEPOIS_DO_GOOGLE)
    sessionStorage.removeItem(VOLTAR_DEPOIS_DO_GOOGLE)
    // Só caminhos do próprio site.
    return destino && destino.startsWith('/') && !destino.startsWith('//') ? destino : null
  } catch {
    return null
  }
}

export function Login() {
  const { usuario, entrar, registrar, atualizarUsuario } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const retornoDoGoogle = new URLSearchParams(location.search).get('google')
  const voltouParaTerminar = retornoDoGoogle === 'novo' || retornoDoGoogle === 'ligar'

  // A página inicial manda { modo: 'criar' } no botão "Criar conta"; as telas dos links do email mandam { email }.
  const estadoDaRota = location.state as { de?: string; modo?: 'entrar' | 'criar'; email?: string } | null
  const [modo, setModo] = useState<Modo>(estadoDaRota?.modo === 'criar' ? 'criar' : 'entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState(estadoDaRota?.email ?? '')
  const [senha, setSenha] = useState('')
  const [tipo, setTipo] = useState<Tipo>('aluno')
  const [registro, setRegistro] = useState('')
  const [aceitaTermos, setAceitaTermos] = useState(false)
  const [aceitaSaude, setAceitaSaude] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState<string | null>(() => avisoDoGoogle(retornoDoGoogle))
  const [enviando, setEnviando] = useState(false)
  const [comGoogle, setComGoogle] = useState(false)
  const [emailDoGoogle, setEmailDoGoogle] = useState('')
  const [buscandoGoogle, setBuscandoGoogle] = useState(voltouParaTerminar)
  const [voltarPara, setVoltarPara] = useState<string | null>(null)
  // "Esqueci minha senha" só aparece com o serviço de email ligado no servidor.
  const comEmail = useEmailAtivo()

  // O botão do Google só aparece se o servidor tem as credenciais.
  useEffect(() => {
    let vivo = true
    googleAtivo()
      .then((ativo) => {
        if (vivo) setComGoogle(ativo)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])

  // Voltou do Google: tira o ?google= do endereço e, se falta terminar, busca o email que o Google mandou.
  useEffect(() => {
    if (!retornoDoGoogle) return
    navigate(location.pathname, { replace: true, state: location.state })
    if (!voltouParaTerminar) return
    buscarGooglePendente()
      .then((pendente) => {
        if (!pendente) {
          setErro('O tempo para terminar passou. Entre com o Google de novo.')
          return
        }
        setEmailDoGoogle(pendente.email)
        setNome(pendente.nome)
        setModo(pendente.ligar ? 'googleLigar' : 'googleNovo')
      })
      .catch(() => setErro('Não foi possível continuar com o Google. Tente de novo.'))
      .finally(() => setBuscandoGoogle(false))
    // Só na chegada à tela: o endereço é limpo logo acima.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Quem já está logado (ou acabou de entrar) volta para onde tentou ir.
  if (usuario) {
    const destino = voltarPara ?? estadoDaRota?.de ?? '/inicio'
    return <Navigate to={destino} replace />
  }

  const criando = modo === 'criar'
  const terminandoGoogle = modo === 'googleNovo'
  const ligando = modo === 'googleLigar'
  /** Escolhe o tipo de conta e aceita os termos: no cadastro com senha e no "Falta pouco" do Google. */
  const escolheConta = criando || terminandoGoogle

  function trocarModo() {
    setModo(criando ? 'entrar' : 'criar')
    setErro(null)
  }

  /** Desiste do Google na tela "Falta pouco" ou na de ligar: volta ao email e senha. */
  async function desistirDoGoogle() {
    setErro(null)
    try {
      await cancelarGoogle()
    } catch {
      // Se falhar, a identidade do Google some sozinha em 15 minutos.
    }
    if (ligando) setEmail(emailDoGoogle)
    setSenha('')
    setModo(terminandoGoogle ? 'criar' : 'entrar')
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      if (terminandoGoogle || ligando) {
        const conta = terminandoGoogle
          ? await cadastrarComGoogle({
              nome,
              tipo,
              registroProfissional: tipo === 'aluno' ? null : registro,
              aceitaTermos,
              aceitaDadosDeSaude: tipo === 'aluno' && aceitaSaude,
            })
          : await ligarGoogle(senha)
        renovarCsrf()
        setVoltarPara(lerVolta())
        atualizarUsuario(conta)
      } else if (criando) {
        await registrar({
          nome,
          email,
          senha,
          tipo,
          registroProfissional: tipo === 'aluno' ? null : registro,
          aceitaTermos,
          aceitaDadosDeSaude: tipo === 'aluno' && aceitaSaude,
        })
      } else {
        await entrar(email, senha)
      }
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível concluir. Tente de novo.')
      setEnviando(false)
    }
  }

  const titulo = terminandoGoogle ? 'Falta pouco' : ligando ? 'Ligar ao Google' : criando ? 'Criar conta' : 'Bem-vindo de volta'

  return (
    <div className={estilos.pagina}>
      <aside className={estilos.marca}>
        <Logo />
        <div className={estilos.conteudo}>
          <div className={estilos.marcaTexto}>
            <p className={estilos.chamada}>Um profissional acompanha cada série que você faz.</p>
            <p className={estilos.apoio}>
              Treinador e nutricionista montam seu plano, você registra o treino pelo celular e eles ajustam
              conforme sua evolução.
            </p>
          </div>

          {/* Os mascotes em pé sobre o pulso da marca: a Nana com o halter, a Batida com a prancheta e o Zaí
              agachado conferindo o pico. A linha sai da cena e atravessa o bloco inteiro (o bloco corta a sobra). */}
          <div className={estilos.palco} aria-hidden="true">
            <div className={estilos.cena}>
              <svg className={estilos.linha} viewBox="0 0 110 50">
                <path d="M-6000,36 H0 L20,28 L40,46 L66,6 L92,42 L108,36 H6110" />
              </svg>
              <svg className={estilos.pico} viewBox="0 0 110 50">
                <path d="M0,36 L20,28 L40,46 L66,6 L92,42 L108,36" />
              </svg>
              <img src={nana} width={601} height={900} alt="" decoding="async" draggable={false} className={estilos.nana} />
              <img
                src={batida}
                width={505}
                height={516}
                alt=""
                decoding="async"
                draggable={false}
                className={estilos.batida}
              />
              <img src={zai} width={423} height={598} alt="" decoding="async" draggable={false} className={estilos.zai} />
            </div>
          </div>
        </div>
      </aside>

      <main className={estilos.formularios}>
        <div className={estilos.cartao}>
          <header className={estilos.cabecalho}>
            <h1>{titulo}</h1>
            {terminandoGoogle ? (
              <p>
                Você entrou com o Google como <strong className={estilos.emailDoGoogle}>{emailDoGoogle}</strong>. Conte
                quem você é para terminar.
              </p>
            ) : ligando ? (
              <p>
                Já existe uma conta do Life Fit com <strong className={estilos.emailDoGoogle}>{emailDoGoogle}</strong>.
                Digite a senha dela uma vez; depois você entra só com o Google.
              </p>
            ) : (
              <p>{criando ? 'Leva menos de um minuto.' : 'Entre na sua conta para continuar.'}</p>
            )}
          </header>

          {erro && (
            <p role="alert" className={estilos.erro}>
              {erro}
            </p>
          )}

          {buscandoGoogle ? (
            <p className={estilos.aguarde} role="status">
              Aguarde…
            </p>
          ) : (
            <form onSubmit={enviar} className={estilos.form}>
              {escolheConta && (
                <label className={estilos.campo}>
                  <span>Nome completo</span>
                  <input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </label>
              )}

              {!terminandoGoogle && !ligando && (
                <label className={estilos.campo}>
                  <span>Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="voce@email.com"
                    required
                  />
                </label>
              )}

              {!terminandoGoogle && (
                <div className={estilos.campo}>
                  <label htmlFor="senha">{ligando ? 'Senha do Life Fit' : 'Senha'}</label>
                  <div className={estilos.senha}>
                    <input
                      id="senha"
                      type={mostrarSenha ? 'text' : 'password'}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      autoComplete={criando ? 'new-password' : 'current-password'}
                      minLength={criando ? 8 : undefined}
                      aria-describedby={criando ? 'senha-dica' : undefined}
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
                  {criando && <small id="senha-dica">Pelo menos 8 caracteres.</small>}
                  {modo === 'entrar' && comEmail && (
                    <Link to="/esqueci-senha" state={{ email: email.trim() }} className={estilos.esqueci}>
                      Esqueci minha senha
                    </Link>
                  )}
                </div>
              )}

              {escolheConta && (
                <fieldset className={estilos.tipos}>
                  <legend>Você é</legend>
                  {TIPOS.map(({ valor, rotulo }) => (
                    <label key={valor} className={estilos.tipo}>
                      <input
                        type="radio"
                        name="tipo"
                        value={valor}
                        checked={tipo === valor}
                        onChange={() => setTipo(valor)}
                      />
                      <span>{rotulo}</span>
                    </label>
                  ))}
                </fieldset>
              )}

              {escolheConta && tipo !== 'aluno' && (
                <label className={estilos.campo}>
                  <span>{tipo === 'treinador' ? 'CREF' : 'CRN'}</span>
                  <input
                    type="text"
                    value={registro}
                    onChange={(e) => setRegistro(e.target.value)}
                    minLength={3}
                    maxLength={30}
                    placeholder={tipo === 'treinador' ? '012345-G/SP' : 'CRN-3 12345'}
                    aria-describedby="registro-dica"
                    required
                  />
                  <small id="registro-dica">
                    Seu perfil aparece para os alunos depois que a equipe do Life Fit confere o registro.
                  </small>
                </label>
              )}

              {escolheConta && (
                <div className={estilos.aceites}>
                  <Aceites
                    aluno={tipo === 'aluno'}
                    termos={aceitaTermos}
                    saude={aceitaSaude}
                    aoMudarTermos={setAceitaTermos}
                    aoMudarSaude={setAceitaSaude}
                  />
                </div>
              )}

              <button type="submit" className={estilos.enviar} disabled={enviando}>
                {enviando ? 'Aguarde…' : escolheConta ? 'Criar conta' : ligando ? 'Ligar e entrar' : 'Entrar'}
              </button>
            </form>
          )}

          {(modo === 'entrar' || criando) && comGoogle && !buscandoGoogle && (
            <>
              <p className={estilos.ou}>
                <span>ou</span>
              </p>
              <BotaoDoGoogle
                texto={criando ? 'Criar conta com o Google' : 'Entrar com o Google'}
                aoClicar={() => lembrarVolta(estadoDaRota?.de)}
              />
            </>
          )}

          {!buscandoGoogle && (terminandoGoogle || ligando) && (
            <p className={estilos.troca}>
              <button type="button" onClick={desistirDoGoogle}>
                {terminandoGoogle ? 'Criar conta com email e senha' : 'Entrar com email e senha'}
              </button>
            </p>
          )}

          {!buscandoGoogle && !terminandoGoogle && !ligando && (
            <p className={estilos.troca}>
              {criando ? 'Já tem conta?' : 'Não tem conta?'}{' '}
              <button type="button" onClick={trocarModo}>
                {criando ? 'Entrar' : 'Criar conta'}
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
