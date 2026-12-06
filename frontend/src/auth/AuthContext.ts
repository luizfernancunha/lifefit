import { createContext, useContext } from 'react'
import type { DadosRegistro, Usuario } from '../api/auth'

export type Auth = {
  /** null = ninguém logado. */
  usuario: Usuario | null
  /** true enquanto ainda não se sabe se há sessão aberta. */
  carregando: boolean
  entrar: (email: string, senha: string) => Promise<void>
  /** Cria a conta e já entra com ela. */
  registrar: (dados: DadosRegistro) => Promise<void>
  sair: () => Promise<void>
  /** Troca os dados do usuário logado depois de editar nome ou foto. */
  atualizarUsuario: (usuario: Usuario) => void
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return auth
}
