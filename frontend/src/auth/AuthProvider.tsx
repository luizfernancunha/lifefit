import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import * as authApi from '../api/auth'
import type { DadosRegistro, Usuario } from '../api/auth'
import { EVENTO_TERMOS_PENDENTES, renovarCsrf } from '../api/client'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let ativo = true
    authApi
      .buscarUsuarioAtual()
      .then((atual) => {
        if (ativo) setUsuario(atual)
      })
      .catch(() => {
        // Servidor fora do ar: segue como deslogado; o erro aparece ao tentar entrar.
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
    }
  }, [])

  // Os termos mudaram com o app aberto: a API passa a recusar, e o usuário buscado de novo traz termosPendentes,
  // então a RotaProtegida mostra a tela de aceite.
  useEffect(() => {
    const aoRecusar = () => {
      authApi
        .buscarUsuarioAtual()
        .then(setUsuario)
        .catch(() => {})
    }
    window.addEventListener(EVENTO_TERMOS_PENDENTES, aoRecusar)
    return () => window.removeEventListener(EVENTO_TERMOS_PENDENTES, aoRecusar)
  }, [])

  const entrar = useCallback(async (email: string, senha: string) => {
    const logado = await authApi.entrar(email, senha)
    renovarCsrf()
    setUsuario(logado)
  }, [])

  const registrar = useCallback(
    async (dados: DadosRegistro) => {
      await authApi.registrar(dados)
      await entrar(dados.email, dados.senha)
    },
    [entrar],
  )

  const sair = useCallback(async () => {
    try {
      await authApi.sair()
    } finally {
      renovarCsrf()
      setUsuario(null)
    }
  }, [])

  const atualizarUsuario = useCallback((atualizado: Usuario) => setUsuario(atualizado), [])

  const valor = useMemo(
    () => ({ usuario, carregando, entrar, registrar, sair, atualizarUsuario }),
    [usuario, carregando, entrar, registrar, sair, atualizarUsuario],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
