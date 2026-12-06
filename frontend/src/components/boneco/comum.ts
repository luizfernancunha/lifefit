// Peças e poses que vários grupos usam.
import { COMP, pt, rot90, soma, unit } from './corpo'
import type { Juntas, JuntasFrente, JuntasLado, Membro, P, PoseFrente, PoseLado } from './corpo'
import { halter } from './cenas'

export const L = (j: Juntas) => j as JuntasLado
export const F = (j: Juntas) => j as JuntasFrente

export type TipoDeHalter = Parameters<typeof halter>[2]

/** Os dois halteres, um em cada mão (o de lá fica entre os dois lados do corpo). */
export const halteres = (tipo: TipoDeHalter = 'ponta') => (j: Juntas) => {
  const x = L(j)
  return { meio: halter(x.bracoLonge[3], x.bracoLonge[2], tipo), frente: halter(x.bracoPerto[3], x.bracoPerto[2], tipo) }
}
export const halteresFrente = (tipo: TipoDeHalter = 'deitado') => (j: Juntas) => {
  const x = F(j)
  return { frente: [...halter(x.bracoE[3], x.bracoE[2], tipo), ...halter(x.bracoD[3], x.bracoD[2], tipo)] }
}

/** Em pé, de lado, parado: quadril em (100, 69), braços soltos. */
export const emPe = (extra: Partial<PoseLado> = {}): PoseLado => ({
  quadril: [100, 69], tronco: -90, bracoPerto: [90, 90], pernaPerto: [90, 90, 0], ...extra,
})
export const emPeFrente = (braco: Membro, extra: Partial<PoseFrente> = {}): PoseFrente => ({
  quadril: [100, 69], braco, perna: [86, 92], ...extra,
})
export const sentadoFrente = (braco: Membro, extra: Partial<PoseFrente> = {}): PoseFrente => ({
  quadril: [100, 91], coxa: 4, braco, perna: [30, 88], ...extra,
})

/** Onde fica o ombro de um boneco de lado com o quadril em `q` e o tronco no ângulo `tronco`. */
export const ombroLado = (q: P, tronco: number): P => pt(q, tronco, COMP.ombro)

/** Um ponto no tronco: `s` ao longo do eixo (0 = quadril, 1 = pescoço), `o` para a frente (negativo: as costas). */
export function noTronco(j: JuntasLado, s: number, o: number): P {
  const u = unit(j.quadril, j.pescoco)
  return soma(soma(j.quadril, u, s * 30), rot90(u), o)
}
