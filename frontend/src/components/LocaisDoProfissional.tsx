import type { LocalDeAtendimento } from '../api/lugares'
import { distanciaEscrita, distanciaKm, enderecoEscrito, linkDoMapa, ondeEstouGuardado, TIPO_DE_LOCAL } from '../lugar'
import base from '../styles/base.module.css'
import estilos from './LocaisDoProfissional.module.css'

/**
 * "Atende presencialmente em": os lugares do perfil público, com o link para o mapa. Se a pessoa já disse onde está
 * nesta aba (tela "Perto de você"), mostra também a distância, calculada aqui.
 */
export function LocaisDoProfissional({ locais }: { locais: LocalDeAtendimento[] }) {
  if (locais.length === 0) return null
  const ondeEstou = ondeEstouGuardado()

  return (
    <section className={estilos.locais} aria-labelledby="onde-atende">
      <h2 id="onde-atende" className={base.subtitulo}>
        Atende presencialmente em
      </h2>
      <ul className={base.lista}>
        {locais.map((local) => {
          const endereco = enderecoEscrito(local)
          return (
            <li key={local.id ?? `${local.latitude},${local.longitude}`} className={`${base.cartao} ${estilos.local}`}>
              <p className={estilos.tipo}>
                {TIPO_DE_LOCAL[local.tipo]}
                {ondeEstou && `, a ${distanciaEscrita(distanciaKm(ondeEstou, local))} de você`}
              </p>
              <h3>{local.nome}</h3>
              {endereco && <p>{endereco}</p>}
              {local.observacao && <p className={estilos.observacao}>{local.observacao}</p>}
              <a href={linkDoMapa(local)} target="_blank" rel="noopener noreferrer" className={base.link}>
                Abrir no mapa
              </a>
            </li>
          )
        })}
      </ul>
      <p className={estilos.aviso}>
        A aula presencial e o preço dela são combinados direto com o profissional. Os encontros são em academia, parque,
        praça ou consultório, nunca na casa do aluno.
      </p>
    </section>
  )
}
