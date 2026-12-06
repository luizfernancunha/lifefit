import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { casaDe } from '../navegacao'
import { Logo } from './Logo'
import estilos from './PaginaLegal.module.css'

/** O email da equipe como link, ou nada (ver `useLegal`). */
export function EmailDaEquipe({ email }: { email: string | null }) {
  return email ? <a href={`mailto:${email}`}>{email}</a> : null
}

/**
 * Moldura das páginas públicas de texto (Termos de uso e Política de privacidade): faixa de marca, título,
 * data da versão, o resumo em tópicos, o texto e, no fim, o link para a outra página.
 * Abre sempre no topo: o React Router não volta a rolagem sozinho, e quem vem do rodapé chegaria no fim.
 */
export function PaginaLegal({
  titulo,
  versao,
  chamada,
  resumo,
  outra,
  children,
}: {
  titulo: string
  /** Data da versão por extenso. Mudou o texto? Mude aqui e em Usuario.VERSAO_DOS_TERMOS, no servidor. */
  versao: string
  chamada: string
  resumo: string[]
  outra: { para: string; rotulo: string }
  children: ReactNode
}) {
  const { usuario } = useAuth()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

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
        <h1 className={estilos.titulo}>{titulo}</h1>
        <p className={estilos.versao}>Em vigor desde {versao}.</p>
        <p className={estilos.chamada}>{chamada}</p>

        <section className={estilos.resumo} aria-labelledby="em-resumo">
          <h2 id="em-resumo">Em resumo</h2>
          <ul>
            {resumo.map((ponto) => (
              <li key={ponto}>{ponto}</li>
            ))}
          </ul>
        </section>

        <div className={estilos.texto}>{children}</div>

        <nav className={estilos.outra} aria-label="Outros documentos">
          <Link to={outra.para}>{outra.rotulo}</Link>
          <Link to="/">Página inicial</Link>
        </nav>
      </main>
    </div>
  )
}
