import { useEffect } from 'react'
import { meuDia, ouvirDia } from './api/diario'
import { hojeIso } from './formatos'
import { useCarregar } from './useCarregar'

const buscarDiaDeHoje = () => meuDia(hojeIso())

/**
 * O diário de hoje do aluno (refeições, totais e água), para o Início e a água do painel.
 * Fica em dia sozinho quando outra parte da tela grava no diário (`ouvirDia` em api/diario.ts).
 */
export function useDiaDeHoje() {
  const { carga, recarregar, trocar } = useCarregar(buscarDiaDeHoje)

  useEffect(
    () =>
      ouvirDia((dia) => {
        if (!dia) recarregar()
        else if (dia.data === hojeIso()) trocar(dia)
      }),
    [recarregar, trocar],
  )

  return { carga, recarregar }
}
