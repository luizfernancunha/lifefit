import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { buscarProfissional } from '../api/profissionais'
import { Avatar } from '../components/Avatar'
import { LocaisDoProfissional } from '../components/LocaisDoProfissional'
import { Logo } from '../components/Logo'
import base from '../styles/base.module.css'
import { mensalidade, PAPEL } from '../textos'
import { useCarregar } from '../useCarregar'
import estilos from './PerfilPublico.module.css'

/**
 * Visitante (sem login): perfil de um profissional, aberto pela lista da página inicial.
 * O pedido exige conta de aluno: o botão leva ao cadastro e, depois de entrar, de volta a este perfil
 * (rota /profissionais/:id, que para o aluno logado é a tela com o pedido).
 */
export function PerfilPublico() {
  const id = Number(useParams().id)
  const buscar = useCallback(() => buscarProfissional(id), [id])
  const { carga, recarregar } = useCarregar(buscar)
  const voltar = { modo: 'criar', de: `/profissionais/${id}` }

  return (
    <div className={estilos.pagina}>
      <header className={estilos.topo}>
        <Link to="/" className={estilos.marca} aria-label="Life Fit, página inicial">
          <Logo />
        </Link>
        <Link to="/login" state={{ de: `/profissionais/${id}` }} className={estilos.entrar}>
          Entrar
        </Link>
      </header>

      <main className={estilos.conteudo}>
        <Link to="/#profissionais" className={base.link}>
          Todos os profissionais
        </Link>

        {carga.fase === 'carregando' && (
          <p className={`${base.aviso} ${estilos.aviso}`} role="status">
            Carregando…
          </p>
        )}

        {carga.fase === 'erro' && (
          <div className={`${base.aviso} ${estilos.aviso}`} role="alert">
            <strong>Não foi possível abrir este perfil.</strong>
            <p>O profissional pode ter saído da Life Fit, ou o servidor não respondeu.</p>
            <button type="button" className={base.botaoSec} onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        )}

        {carga.fase === 'pronto' && (
          <>
            <div className={estilos.quem}>
              <Avatar nome={carga.dados.nome} foto={carga.dados.foto} grande />
              <div>
                <h1 className={estilos.nome}>{carga.dados.nome}</h1>
                <p className={estilos.papel}>
                  {PAPEL[carga.dados.tipo]}
                  {carga.dados.especialidade && `, ${carga.dados.especialidade}`}
                </p>
              </div>
            </div>

            <p className={estilos.bio}>
              {carga.dados.bio ?? 'Este profissional ainda não escreveu uma apresentação.'}
            </p>

            <div className={estilos.pedido}>
              {carga.dados.precoMensal === null ? (
                <p>Este profissional ainda não definiu a mensalidade e não está recebendo pedidos.</p>
              ) : (
                <>
                  <p className={estilos.preco}>{mensalidade(carga.dados.precoMensal)}</p>
                  <p>
                    Para pedir acompanhamento, crie sua conta de aluno. Depois de entrar, você volta para este
                    perfil.
                  </p>
                  <Link to="/login" state={voltar} className={estilos.botao}>
                    Criar conta para pedir
                  </Link>
                  <p className={estilos.jaTem}>
                    Já tem conta?{' '}
                    <Link to="/login" state={{ de: `/profissionais/${id}` }}>
                      Entrar
                    </Link>
                  </p>
                </>
              )}
            </div>

            <LocaisDoProfissional locais={carga.dados.locais} />
          </>
        )}
      </main>
    </div>
  )
}
