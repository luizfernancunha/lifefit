import estilos from './Ajuste.module.css'

/** Controle de mais e menos em formato de pílula: rótulo em cima, valor no meio. */
export function Ajuste({
  rotulo,
  valor,
  aoDiminuir,
  aoAumentar,
}: {
  rotulo: string
  valor: string
  aoDiminuir: () => void
  aoAumentar: () => void
}) {
  const nome = rotulo.toLowerCase()
  return (
    <div className={estilos.ajuste} role="group" aria-label={rotulo}>
      <span className={estilos.rotulo}>{rotulo}</span>
      <button type="button" className={`${estilos.botao} ${estilos.menos}`} onClick={aoDiminuir} aria-label={`Diminuir ${nome}`}>
        −
      </button>
      <output className={estilos.valor}>{valor}</output>
      <button type="button" className={`${estilos.botao} ${estilos.mais}`} onClick={aoAumentar} aria-label={`Aumentar ${nome}`}>
        +
      </button>
    </div>
  )
}

/** Marca de "feito". */
export function Check() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
