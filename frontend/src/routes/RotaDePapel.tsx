import { Navigate, Outlet } from 'react-router-dom'
import type { Tipo } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { casaDe } from '../navegacao'

/**
 * Só deixa passar os papéis informados; os demais vão para a primeira tela do seu próprio papel.
 * Isto organiza a navegação. Quem protege os dados é o servidor, em cada endpoint.
 */
export function RotaDePapel({ papeis }: { papeis: Tipo[] }) {
  const { usuario } = useAuth()
  if (!usuario) return null
  if (!papeis.includes(usuario.tipo)) return <Navigate to={casaDe(usuario.tipo)} replace />
  return <Outlet />
}
