import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AceiteDosTermos } from '../pages/AceiteDosTermos'

/**
 * Só deixa passar quem está logado; os demais vão para /login e voltam depois de entrar.
 * Quem ainda não aceitou os termos em vigor vê a tela de aceite no lugar de qualquer tela; aceitou, segue para a
 * que pediu. Os Termos e a Política ficam fora daqui, então dá para lê-los antes de aceitar.
 */
export function RotaProtegida() {
  const { usuario } = useAuth()
  const location = useLocation()

  if (!usuario) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />
  }
  if (usuario.termosPendentes) {
    return <AceiteDosTermos />
  }
  return <Outlet />
}
