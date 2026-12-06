import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AguaDeHoje } from './AguaDeHoje'
import { EsperaDeTela } from './EsperaDeTela'
import { IconeDaSecao } from './IconeDaSecao'
import { SetaDireita } from './Icones'
import { iniciais, itensDe, NOME_DO_PAPEL } from '../navegacao'
import { useTelaGrande } from '../telaGrande'
import estilos from './Casca.module.css'
import { Logo } from './Logo'
import { PainelDoMascote } from './Mascote'

/**
 * Moldura de todas as telas de quem já entrou.
 * No celular: faixa de marca em cima e navegação embaixo, com ícone e nome de cada seção.
 * No computador: coluna de marca à esquerda com a navegação (ícone ao lado do nome) e a conta.
 * Em tela grande: à direita do conteúdo, o painel com o mascote da seção e, na Dieta do aluno, a água de hoje
 * (montado só nessa largura, para o celular não baixar as imagens nem buscar a água).
 */
export function Casca() {
  const { usuario } = useAuth()
  const { pathname } = useLocation()
  // A água fica só na Dieta (pedido do dono em 30/11/2026: no treino ela não faz sentido; o Início já mostra a dele).
  const comAgua = usuario?.tipo === 'aluno' && pathname.startsWith('/dieta')
  const navRef = useRef<HTMLElement>(null)
  const telaGrande = useTelaGrande()

  // Quando a barra do celular não cabe e rola de lado, a seção aberta fica no meio, à vista.
  useEffect(() => {
    const nav = navRef.current
    const ativo = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !ativo || nav.scrollWidth <= nav.clientWidth) return
    nav.scrollLeft = ativo.offsetLeft + ativo.offsetWidth / 2 - nav.clientWidth / 2
  }, [pathname])

  if (!usuario) return null

  const itens = itensDe(usuario.tipo, usuario.admin)
  const classeDoItem = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${estilos.item} ${estilos.itemAtivo}` : estilos.item

  return (
    <div className={estilos.casca}>
      <header className={estilos.marca}>
        <Link to={itens[0].para} className={estilos.logo} aria-label="Life Fit, ir para o início">
          <Logo />
        </Link>

        <nav ref={navRef} className={estilos.nav} aria-label="Seções">
          {itens.map((item) => (
            <NavLink key={item.para} to={item.para} className={classeDoItem}>
              <span className={estilos.icone}>
                <IconeDaSecao nome={item.icone} />
              </span>
              {item.rotulo}
            </NavLink>
          ))}
        </nav>

        <NavLink to="/conta" className={({ isActive }) => (isActive ? `${estilos.conta} ${estilos.contaAtiva}` : estilos.conta)}>
          {usuario.foto ? (
            <img className={estilos.avatar} src={usuario.foto} alt="" />
          ) : (
            <span className={estilos.avatar} aria-hidden="true">
              {iniciais(usuario.nome)}
            </span>
          )}
          <span className={estilos.contaTexto}>
            <strong>{usuario.nome}</strong>
            <span>{NOME_DO_PAPEL[usuario.tipo]}</span>
          </span>
          <span className={estilos.contaSeta} aria-hidden="true">
            <SetaDireita tamanho={18} />
          </span>
          <span className={estilos.soLeitor}>Sua conta</span>
        </NavLink>
      </header>

      <div className={estilos.area}>
        <main className={estilos.conteudo}>
          <EsperaDeTela chave={pathname}>
            <Outlet />
          </EsperaDeTela>
        </main>
        {telaGrande && (
          <div className={comAgua ? `${estilos.painel} ${estilos.painelComAgua}` : estilos.painel}>
            <PainelDoMascote tipo={usuario.tipo} caminho={pathname} nome={usuario.nome} />
            {comAgua && <AguaDeHoje />}
          </div>
        )}
      </div>
    </div>
  )
}
