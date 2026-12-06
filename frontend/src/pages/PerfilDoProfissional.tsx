import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { buscarProfissional } from '../api/profissionais'
import { EM_ABERTO, listarVinculos, pedirAcompanhamento } from '../api/vinculos'
import { Avatar } from '../components/Avatar'
import { LocaisDoProfissional } from '../components/LocaisDoProfissional'
import base from '../styles/base.module.css'
import { mensalidade, PAPEL, STATUS } from '../textos'
import { useCarregar } from '../useCarregar'
import estilos from './PerfilDoProfissional.module.css'

/** Aluno: perfil público de um profissional e o pedido de acompanhamento. */
export function PerfilDoProfissional() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const buscar = useCallback(() => Promise.all([buscarProfissional(id), listarVinculos()]), [id])
  const { carga } = useCarregar(buscar)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (carga.fase === 'carregando') return <p className={base.aviso}>Carregando…</p>
  if (carga.fase === 'erro') {
    return (
      <div className={base.aviso}>
        <strong>Não encontramos este profissional.</strong>
        <Link to="/profissionais" className={base.link}>
          Ver todos os profissionais
        </Link>
      </div>
    )
  }

  const [profissional, vinculos] = carga.dados
  const papel = PAPEL[profissional.tipo].toLowerCase()
  const comEle = vinculos.find((v) => v.profissional.id === profissional.id && EM_ABERTO.includes(v.status))
  const comOutro = vinculos.find(
    (v) => v.profissional.tipo === profissional.tipo && v.profissional.id !== profissional.id && EM_ABERTO.includes(v.status),
  )

  async function pedir() {
    setErro(null)
    setEnviando(true)
    try {
      await pedirAcompanhamento(profissional.id)
      navigate('/inicio')
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível enviar o pedido. Tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <section>
      <Link to="/profissionais" className={base.link}>
        Todos os profissionais
      </Link>

      <header className={estilos.topo}>
        <Avatar nome={profissional.nome} foto={profissional.foto} grande />
        <div>
          <h1 className={base.titulo}>{profissional.nome}</h1>
          <p className={estilos.papel}>
            {PAPEL[profissional.tipo]}
            {profissional.especialidade && `, ${profissional.especialidade}`}
          </p>
        </div>
      </header>

      <p className={estilos.bio}>{profissional.bio ?? 'Este profissional ainda não escreveu uma apresentação.'}</p>

      <div className={`${base.cartao} ${estilos.pedido}`}>
        {profissional.precoMensal === null ? (
          <p>Este profissional ainda não definiu a mensalidade e não está recebendo pedidos.</p>
        ) : (
          <>
            <p className={estilos.preco}>{mensalidade(profissional.precoMensal)}</p>
            {comEle ? (
              <p>
                Seu pedido com {profissional.nome.split(' ')[0]}: <strong>{STATUS[comEle.status].toLowerCase()}</strong>.
                Acompanhe pelo <Link to="/inicio">início</Link>.
              </p>
            ) : comOutro ? (
              <p>
                Você já tem um {papel} ou um pedido em aberto com {comOutro.profissional.nome}. Encerre ou cancele pelo{' '}
                <Link to="/inicio">início</Link> antes de pedir outro.
              </p>
            ) : (
              <>
                <p>
                  O pedido vai para {profissional.nome.split(' ')[0]}. Se for aceito, vocês combinam o pagamento da
                  primeira mensalidade e o acompanhamento começa.
                </p>
                <button type="button" className={base.botao} onClick={pedir} disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Pedir acompanhamento'}
                </button>
              </>
            )}
          </>
        )}
        {erro && (
          <p role="alert" className={base.erro}>
            {erro}
          </p>
        )}
      </div>

      <LocaisDoProfissional locais={profissional.locais} />
    </section>
  )
}
