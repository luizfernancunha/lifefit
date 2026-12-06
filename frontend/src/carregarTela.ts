import { lazy } from 'react'
import type { ComponentType } from 'react'

/*
 * Cada tela vira um arquivo à parte, baixado só quando alguém abre a rota: o pacote inicial fica pequeno e quem é
 * aluno não baixa as telas do profissional (nem o contrário). As rotas ficam dentro de components/EsperaDeTela.
 */

const CHAVE = 'lifefit.recarregouPorTela'

/**
 * Uma tela carregada sob demanda. Se o arquivo não vier, o mais provável é que o site foi atualizado e os nomes dos
 * arquivos mudaram: recarrega a página uma vez para pegar a versão nova. Falhou de novo, quem mostra o aviso é o
 * EsperaDeTela.
 */
export function carregarTela(importar: () => Promise<ComponentType<object>>) {
  return lazy(async () => {
    try {
      const tela = await importar()
      try {
        sessionStorage.removeItem(CHAVE)
      } catch {
        // Sem armazenamento no navegador: só não lembra que já recarregou.
      }
      return { default: tela }
    } catch (falha) {
      let jaRecarregou = true
      try {
        jaRecarregou = sessionStorage.getItem(CHAVE) === '1'
        sessionStorage.setItem(CHAVE, '1')
      } catch {
        // Sem armazenamento, não arrisca recarregar sem parar.
      }
      if (!jaRecarregou) {
        window.location.reload()
        return new Promise<never>(() => {})
      }
      throw falha
    }
  })
}
