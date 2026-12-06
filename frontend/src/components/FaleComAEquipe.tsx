import { buscarContato } from '../api/contato'
import base from '../styles/base.module.css'
import { useCarregar } from '../useCarregar'
import estilos from './FaleComAEquipe.module.css'

/**
 * Convite para falar com a equipe, com os contatos configurados no servidor (email, WhatsApp ou os dois).
 * Sem nenhum contato configurado, ou se a busca falhar, não mostra nada: a frase não promete o que não existe.
 */
export function FaleComAEquipe({ frase }: { frase: string }) {
  const { carga } = useCarregar(buscarContato)
  if (carga.fase !== 'pronto') return null
  const { email, whatsapp } = carga.dados
  if (!email && !whatsapp) return null

  return (
    <div className={estilos.contato}>
      <p>{frase}</p>
      <div className={estilos.acoes}>
        {whatsapp && (
          <a className={base.botaoSec} href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
            Abrir o WhatsApp
          </a>
        )}
        {email && (
          <a className={base.botaoSec} href={`mailto:${email}`}>
            Enviar email
          </a>
        )}
      </div>
      <p className={estilos.enderecos}>
        {whatsapp && <span>WhatsApp: +{whatsapp}</span>}
        {email && <span>Email: {email}</span>}
      </p>
    </div>
  )
}
