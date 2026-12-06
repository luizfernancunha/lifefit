import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ApiError } from '../api/client'
import { desligarGoogle, trocarFoto, trocarNome, trocarSenha } from '../api/conta'
import { useAuth } from '../auth/AuthContext'
import { Avatar } from '../components/Avatar'
import { useConfirmar } from '../components/Confirmar'
import base from '../styles/base.module.css'

const mensagemDe = (falha: unknown) =>
  falha instanceof ApiError ? falha.message : 'Não foi possível salvar. Tente de novo.'

type Aviso = { tipo: 'ok' | 'erro'; texto: string } | null

function MostrarAviso({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null
  return aviso.tipo === 'erro' ? (
    <p role="alert" className={base.erro}>
      {aviso.texto}
    </p>
  ) : (
    <p role="status" className={base.aviso}>
      {aviso.texto}
    </p>
  )
}

/**
 * Foto, nome e senha da própria conta, e o Google, para quem entra por ele. A conta criada pelo Google começa sem
 * senha: no lugar de "Trocar senha" aparece "Criar senha", sem pedir a atual.
 */
export function DadosDaConta() {
  const { usuario, atualizarUsuario } = useAuth()
  const arquivo = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [avisoFoto, setAvisoFoto] = useState<Aviso>(null)
  const [avisoNome, setAvisoNome] = useState<Aviso>(null)
  const [avisoSenha, setAvisoSenha] = useState<Aviso>(null)
  const [avisoGoogle, setAvisoGoogle] = useState<Aviso>(null)
  const [ocupado, setOcupado] = useState<'foto' | 'nome' | 'senha' | 'google' | null>(null)
  const { confirmar, janela } = useConfirmar()
  if (!usuario) return null
  const criandoSenha = !usuario.temSenha

  async function enviarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const escolhido = evento.target.files?.[0]
    evento.target.value = ''
    if (!escolhido) return
    if (escolhido.size > 5 * 1024 * 1024) {
      setAvisoFoto({ tipo: 'erro', texto: 'A foto pode ter até 5 MB.' })
      return
    }
    setAvisoFoto(null)
    setOcupado('foto')
    try {
      atualizarUsuario(await trocarFoto(escolhido))
      setAvisoFoto({ tipo: 'ok', texto: 'Foto atualizada.' })
    } catch (falha) {
      setAvisoFoto({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  async function salvarNome(evento: FormEvent) {
    evento.preventDefault()
    setAvisoNome(null)
    setOcupado('nome')
    try {
      atualizarUsuario(await trocarNome(nome))
      setAvisoNome({ tipo: 'ok', texto: 'Nome atualizado.' })
    } catch (falha) {
      setAvisoNome({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  async function salvarSenha(evento: FormEvent) {
    evento.preventDefault()
    setAvisoSenha(null)
    setOcupado('senha')
    try {
      atualizarUsuario(await trocarSenha(senhaAtual, novaSenha))
      setSenhaAtual('')
      setNovaSenha('')
      setAvisoSenha({
        tipo: 'ok',
        texto: criandoSenha
          ? 'Senha criada. Agora você também entra com email e senha.'
          : 'Senha trocada. Use a nova no próximo login.',
      })
    } catch (falha) {
      setAvisoSenha({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  async function tirarGoogle() {
    const sim = await confirmar({
      titulo: 'Desligar o Google?',
      detalhe: 'Depois disso você entra só com email e senha. Para ligar de novo, entre com o Google e digite sua senha.',
      acao: 'Desligar o Google',
    })
    if (!sim) return
    setAvisoGoogle(null)
    setOcupado('google')
    try {
      atualizarUsuario(await desligarGoogle())
      setAvisoGoogle({ tipo: 'ok', texto: 'Google desligado. Entre com email e senha.' })
    } catch (falha) {
      setAvisoGoogle({ tipo: 'erro', texto: mensagemDe(falha) })
    } finally {
      setOcupado(null)
    }
  }

  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 520, marginTop: 20 }}>
      <div className={`${base.cartao} ${base.pessoa}`}>
        <Avatar nome={usuario.nome} foto={usuario.foto} grande />
        <div className={base.sobre}>
          <h3>Foto de perfil</h3>
          <p>JPG ou PNG, até 5 MB.</p>
        </div>
        <div className={base.acoes}>
          <input ref={arquivo} type="file" accept="image/jpeg,image/png" hidden onChange={enviarFoto} />
          <button type="button" className={base.botaoSec} onClick={() => arquivo.current?.click()} disabled={ocupado === 'foto'}>
            {ocupado === 'foto' ? 'Enviando…' : usuario.foto ? 'Trocar foto' : 'Enviar foto'}
          </button>
        </div>
      </div>
      <MostrarAviso aviso={avisoFoto} />

      <form className={base.cartao} style={{ display: 'grid', gap: 10 }} onSubmit={salvarNome}>
        <label className={base.campo}>
          <span>Nome</span>
          <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} autoComplete="name" required />
        </label>
        <MostrarAviso aviso={avisoNome} />
        <button type="submit" className={base.botao} style={{ justifySelf: 'start' }} disabled={ocupado === 'nome' || nome.trim() === usuario.nome}>
          Salvar nome
        </button>
      </form>

      <form className={base.cartao} style={{ display: 'grid', gap: 10 }} onSubmit={salvarSenha}>
        {criandoSenha ? (
          <div>
            <h3>Criar senha</h3>
            <p>Sua conta foi criada com o Google e ainda não tem senha. Com uma, você também entra com email e senha.</p>
          </div>
        ) : (
          <label className={base.campo}>
            <span>Senha atual</span>
            <input type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} autoComplete="current-password" required />
          </label>
        )}
        <label className={base.campo}>
          <span>{criandoSenha ? 'Senha' : 'Nova senha'}</span>
          <input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} autoComplete="new-password" minLength={8} required />
          <small>Pelo menos 8 caracteres.</small>
        </label>
        <MostrarAviso aviso={avisoSenha} />
        <button type="submit" className={base.botao} style={{ justifySelf: 'start' }} disabled={ocupado === 'senha'}>
          {criandoSenha ? 'Criar senha' : 'Trocar senha'}
        </button>
      </form>

      {usuario.entraComGoogle && (
        <div className={base.cartao} style={{ display: 'grid', gap: 10 }}>
          <div>
            <h3>Google</h3>
            <p>
              {usuario.temSenha
                ? 'Você entra com o Google ou com email e senha.'
                : 'Você entra com o Google. Para desligar, crie uma senha acima: sem ela você ficaria sem como entrar.'}
            </p>
          </div>
          {usuario.temSenha && (
            <button type="button" className={base.botaoSec} style={{ justifySelf: 'start' }} onClick={tirarGoogle} disabled={ocupado === 'google'}>
              Desligar o Google
            </button>
          )}
        </div>
      )}
      {/* Fora do cartão: depois de desligar, o cartão some e o aviso continua. */}
      <MostrarAviso aviso={avisoGoogle} />
      {janela}
    </div>
  )
}
