import { useCallback, useEffect, useState } from 'react'

export type Carga<T> = { fase: 'carregando' } | { fase: 'erro' } | { fase: 'pronto'; dados: T }

/**
 * Busca dados ao montar a tela e de novo a cada `recarregar()`; `trocar(dados)` mostra dados que chegaram por outro
 * caminho (a resposta de uma gravação), sem buscar de novo. As duas funções são estáveis.
 * `buscar` precisa ser estável (função de módulo ou useCallback), senão a busca se repete a cada render.
 */
export function useCarregar<T>(buscar: () => Promise<T>) {
  const [carga, setCarga] = useState<Carga<T>>({ fase: 'carregando' })
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    buscar().then(
      (dados) => {
        if (ativo) setCarga({ fase: 'pronto', dados })
      },
      () => {
        if (ativo) setCarga({ fase: 'erro' })
      },
    )
    return () => {
      ativo = false
    }
  }, [buscar, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  const trocar = useCallback((dados: T) => setCarga({ fase: 'pronto', dados }), [])

  return { carga, recarregar, trocar }
}
