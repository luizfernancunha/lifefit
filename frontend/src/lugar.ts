import type { TipoDeLocal } from './api/lugares'

/* Contas e textos de lugar: distância, mapa e onde a pessoa está (que fica só neste aparelho). */

export type Ponto = { latitude: number; longitude: number }

/** Onde a pessoa disse que está: pela localização do aparelho ou pelo CEP. */
export type OndeEstou = Ponto & { origem: 'aparelho' | 'cep'; rotulo: string | null }

export const TIPO_DE_LOCAL: Record<TipoDeLocal, string> = {
  ACADEMIA: 'Academia',
  PARQUE: 'Parque',
  PRACA: 'Praça',
  CONSULTORIO: 'Consultório ou estúdio',
}

/** Distância em linha reta, em km (fórmula de haversine). */
export function distanciaKm(a: Ponto, b: Ponto) {
  const rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLng = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** "350 m", "2,4 km", "18 km". */
export function distanciaEscrita(km: number) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${km.toLocaleString('pt-BR', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`
}

/** O quadrado de 0,1 grau (uns 11 km) onde o ponto está: é só isso que vai para o servidor. */
export function celulaDe(p: Ponto) {
  return { lat: Math.floor(p.latitude * 10), lng: Math.floor(p.longitude * 10) }
}

/** Quantos quadrados para cada lado cobrem o raio, em qualquer lugar do Brasil (o quadrado mais estreito tem ~9 km). */
export function alcanceDoRaio(km: number) {
  return Math.min(3, Math.max(1, Math.ceil(km / 9)))
}

/** Abre o lugar no app de mapas do aparelho (no celular, o Google Maps ou o que estiver instalado). */
export function linkDoMapa(p: Ponto) {
  return `https://www.google.com/maps/search/?api=1&query=${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`
}

/** "Rua X, 100, Asa Sul, Brasília - DF", com o que houver. */
export function enderecoEscrito(l: { endereco: string | null; bairro: string | null; cidade: string | null; uf: string | null }) {
  const cidade = l.cidade ? (l.uf ? `${l.cidade} - ${l.uf}` : l.cidade) : null
  return [l.endereco, l.bairro, cidade].filter(Boolean).join(', ')
}

/** Pede a localização ao navegador. A mensagem do erro já serve para a tela. */
export function minhaLocalizacao(): Promise<Ponto> {
  return new Promise((resolver, recusar) => {
    if (!('geolocation' in navigator)) {
      recusar(new Error('Este navegador não informa a localização. Use o CEP.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (posicao) => resolver({ latitude: posicao.coords.latitude, longitude: posicao.coords.longitude }),
      (falha) =>
        recusar(
          new Error(
            falha.code === falha.PERMISSION_DENIED
              ? 'A localização está bloqueada para o Life Fit. Libere nas configurações do navegador, ou use o CEP.'
              : 'Não deu para saber onde você está agora. Tente de novo, ou use o CEP.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  })
}

const CHAVE = 'lifefit.ondeEstou'

/** Fica só nesta aba do aparelho (sessionStorage) e some ao fechá-la. Nunca vai para o servidor. */
export function ondeEstouGuardado(): OndeEstou | null {
  try {
    const texto = sessionStorage.getItem(CHAVE)
    if (!texto) return null
    const o = JSON.parse(texto) as OndeEstou
    return Number.isFinite(o.latitude) && Number.isFinite(o.longitude) ? o : null
  } catch {
    return null
  }
}

export function guardarOndeEstou(o: OndeEstou | null) {
  try {
    if (o) sessionStorage.setItem(CHAVE, JSON.stringify(o))
    else sessionStorage.removeItem(CHAVE)
  } catch {
    // Sem armazenamento (aba anônima, bloqueio): a tela só pergunta de novo da próxima vez.
  }
}
