/* O tema fica no atributo data-theme do <html>; o index.html aplica o valor salvo antes de pintar a página. */

export type Tema = 'light' | 'dark'

export function temaAtual(): Tema {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function definirTema(tema: Tema) {
  document.documentElement.dataset.theme = tema
  try {
    localStorage.setItem('theme', tema)
  } catch {
    // Sem acesso ao armazenamento (janela anônima, por exemplo): o tema vale só nesta visita.
  }
}
