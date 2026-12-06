import { useEffect, useState } from 'react'
import { emailAtivo } from './api/email'

/** Se o site manda emails; null enquanto pergunta ao servidor. */
export function useEmailAtivo() {
  const [ativo, setAtivo] = useState<boolean | null>(null)

  useEffect(() => {
    let vivo = true
    emailAtivo().then((resposta) => {
      if (vivo) setAtivo(resposta)
    })
    return () => {
      vivo = false
    }
  }, [])

  return ativo
}
