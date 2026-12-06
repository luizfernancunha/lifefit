// Aplica o tema antes de pintar a página, para não piscar. Fica num arquivo (e não dentro do index.html) porque a
// política de segurança do site (Content-Security-Policy, em SecurityConfig) não deixa rodar script escrito na página.
;(function () {
  var tema = null
  try {
    tema = localStorage.getItem('theme')
  } catch {
    // Sem acesso ao armazenamento (janela privada, bloqueio): fica o tema do sistema.
  }
  if (tema !== 'dark' && tema !== 'light') {
    tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.dataset.theme = tema
})()
