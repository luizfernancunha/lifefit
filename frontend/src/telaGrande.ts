import { useSyncExternalStore } from 'react'

/**
 * A largura a partir da qual a Casca mostra o painel do mascote, com a água de hoje para o aluno (a mesma de
 * Casca.module.css). Abaixo dela o painel nem é montado.
 */
const TELA_GRANDE = '(min-width: 1360px)'

function ouvirTela(avisar: () => void) {
  const tela = window.matchMedia(TELA_GRANDE)
  tela.addEventListener('change', avisar)
  return () => tela.removeEventListener('change', avisar)
}

const telaGrandeAgora = () => window.matchMedia(TELA_GRANDE).matches

/** Se o painel da direita está à mostra; muda junto quando a janela cruza a largura. */
export function useTelaGrande() {
  return useSyncExternalStore(ouvirTela, telaGrandeAgora)
}
