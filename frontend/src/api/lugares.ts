import { api } from './client'
import type { Profissional } from './profissionais'

export type TipoDeLocal = 'ACADEMIA' | 'PARQUE' | 'PRACA' | 'CONSULTORIO'

/** Um lugar onde o profissional atende presencialmente. Público no perfil. */
export type LocalDeAtendimento = {
  id: number | null
  tipo: TipoDeLocal
  nome: string
  /** A academia da lista (OpenStreetMap), quando o lugar é uma dela. */
  academiaId: number | null
  endereco: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  latitude: number
  longitude: number
  observacao: string | null
}

/** Uma academia em "Perto de você": do OpenStreetMap ou cadastrada à mão por um profissional (`doLifeFit`). */
export type AcademiaPerto = {
  chave: string
  academiaId: number | null
  nome: string | null
  endereco: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  latitude: number
  longitude: number
  doLifeFit: boolean
  /** Ids dos profissionais do Life Fit que atendem nela. */
  profissionais: number[]
}

export type Perto = {
  academias: AcademiaPerto[]
  profissionais: Profissional[]
  /** false enquanto a lista de academias ainda não foi importada. */
  listaPronta: boolean
}

/** Um lugar achado pela busca de endereços. */
export type Endereco = {
  nome: string | null
  descricao: string | null
  endereco: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  latitude: number
  longitude: number
}

/**
 * O que há em volta do quadrado de 0,1 grau (`celula`), com `alcance` quadrados para cada lado.
 * Só o quadrado vai para o servidor; a distância exata é calculada aqui.
 */
export function buscarPerto(celula: { lat: number; lng: number }, alcance: number) {
  return api<Perto>(`/api/perto?lat=${celula.lat}&lng=${celula.lng}&alcance=${alcance}`)
}

export function buscarMeusLocais() {
  return api<LocalDeAtendimento[]>('/api/perfil-profissional/locais')
}

/** Troca a lista inteira de lugares do profissional logado. */
export function salvarLocais(locais: LocalDeAtendimento[]) {
  return api<LocalDeAtendimento[]>('/api/perfil-profissional/locais', { method: 'PUT', body: locais })
}

export function procurarEndereco(texto: string) {
  return api<Endereco[]>('/api/enderecos/procurar', { method: 'POST', body: { texto } })
}

/** O CEP vai no corpo do pedido, não no endereço, e não é guardado. */
export function enderecoDoCep(cep: string) {
  return api<Endereco>('/api/enderecos/cep', { method: 'POST', body: { cep } })
}

export function enderecoDoPonto(latitude: number, longitude: number) {
  return api<Endereco>('/api/enderecos/ponto', { method: 'POST', body: { latitude, longitude } })
}
