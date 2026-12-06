import estilos from './Logo.module.css'

/**
 * Marca Life Fit: o pulso desenhado e o nome em texto.
 * O nome herda a cor do texto em volta; o pulso usa --pulso, que um bloco de marca troca para amarelo.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={[estilos.logo, className].filter(Boolean).join(' ')}>
      <svg
        viewBox="0 0 34 32"
        width="29"
        height="27"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="17" cy="16" r="13" strokeWidth="1.2" opacity="0.4" />
        <polyline points="0,16 7,16 12,3 17,26 22,9 27,16 34,16" strokeWidth="2.5" />
      </svg>
      <span>Life Fit</span>
    </span>
  )
}
