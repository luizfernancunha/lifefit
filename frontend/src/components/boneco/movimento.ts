// Como um exercício se mexe: quadros-chave (ou uma pose contínua), a cena em volta e o quadro do desenho.
import {
  corpo,
  dist,
  girar,
  juntasFrente,
  juntasLado,
  lerp,
  limites,
  linha,
  poligono,
  pt,
  angulo,
} from './corpo'
import type { Cena, Forma, Juntas, P, Pose, PoseFrente, PoseLado } from './corpo'

export interface Movimento {
  vista?: 'lado' | 'frente'
  /** Quadros-chave. Com dois, vai e volta com uma pausa em cada ponta; com `ciclico`, passa por todos em roda. */
  poses?: Pose[]
  /** Pose contínua (pedalar, nadar, pular corda): `u` vai de 0 a 1 e recomeça. */
  pose?: (u: number) => Pose
  ciclico?: boolean
  /** Milissegundos de uma volta inteira. */
  duracao?: number
  /** O momento da volta (0 a 1) que aparece parado: nas listas e para quem pede menos movimento. */
  parado?: number
  cena?: (j: Juntas, u: number) => Cena
  /** De frente, mas visto de costas (sem as linhas do peito). */
  costas?: boolean
  /** De frente, sentado no chão com os joelhos para cima: as pernas na frente do tronco. */
  pernasNaFrente?: boolean
  /** Sem o chão embaixo (visto de cima, na água). */
  semChao?: boolean
  /** Gira o desenho todo em volta de um ponto (prancha lateral, visto de cima). */
  giro?: { centro: P; angulo: number }
  /** Sem a seta do caminho (quando ela atrapalha mais do que ajuda). */
  semSeta?: boolean
}

/** Mistura duas poses (números, pontos, ângulos e alvos), parte por parte. */
function misturar<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t) as T
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => misturar(v, b[i], t)) as T
  if (Array.isArray(a) !== Array.isArray(b)) return t < 0.5 ? a : b
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out: Record<string, unknown> = {}
    const A = a as Record<string, unknown>
    const B = b as Record<string, unknown>
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
      out[k] = A[k] === undefined ? B[k] : B[k] === undefined ? A[k] : misturar(A[k], B[k], t)
    }
    return out as T
  }
  return a
}

export const suave = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)

/** Onde o vai e volta está (0 = começo, 1 = fim) num momento `u` da volta. */
export function idaEVolta(u: number): number {
  if (u < 0.15) return 0
  if (u < 0.5) return suave((u - 0.15) / 0.35)
  if (u < 0.65) return 1
  return 1 - suave((u - 0.65) / 0.35)
}

export function poseEm(m: Movimento, u: number): Pose {
  if (m.pose) return m.pose(u)
  const ps = m.poses ?? []
  if (m.ciclico) {
    const x = u * ps.length
    const i = Math.floor(x) % ps.length
    return misturar(ps[i], ps[(i + 1) % ps.length], suave(x - Math.floor(x)))
  }
  return misturar(ps[0], ps[1], idaEVolta(u))
}

export const momentoParado = (m: Movimento) => m.parado ?? (m.ciclico || m.pose ? 0 : 0.55)

const juntas = (m: Movimento, p: Pose): Juntas => (m.vista === 'frente' ? juntasFrente(p as PoseFrente) : juntasLado(p as PoseLado))

/** As pontas que mais andam no exercício (mãos, pés, cabeça), para desenhar a seta do caminho. */
function pontas(j: Juntas): P[] {
  return j.vista === 'frente'
    ? [j.bracoD[3], j.bracoE[3], j.pernaD[2], j.pernaE[2], j.cabeca]
    : [j.bracoPerto[3], j.pernaPerto[2], j.cabeca, j.quadril]
}
function seta(m: Movimento): Forma[] {
  const ps = m.poses
  if (!ps || m.ciclico || m.pose || m.semSeta) return []
  const em = (t: number) => pontas(juntas(m, misturar(ps[0], ps[1], t)))
  const a = em(0)
  const b = em(1)
  const andou = a.map((p, i) => dist(p, b[i]))
  const maior = Math.max(...andou)
  if (maior < 10) return []
  const escolhidas = andou.map((d, i) => [d, i]).filter(([d]) => d >= maior * 0.85).slice(0, 2).map(([, i]) => i)
  const formas: Forma[] = []
  for (const i of escolhidas) {
    const pts = Array.from({ length: 13 }, (_, k) => em(0.12 + (0.7 * k) / 12)[i])
    const fim = pts[pts.length - 1]
    const ang = angulo(pts[pts.length - 2], fim)
    formas.push(linha(pts, 6), linha(pts, 2.6, 'tPeso'), poligono([pt(fim, ang, 4), pt(fim, ang + 140, 6), pt(fim, ang - 140, 6)], 'peso'))
  }
  return formas
}

/** O desenho num momento `u` da volta (0 a 1). */
export function desenho(m: Movimento, u: number, comSeta = false): Forma[] {
  const j = juntas(m, poseEm(m, u))
  let formas = corpo(j, m.cena ? m.cena(j, u) : {}, { costas: m.costas, pernasNaFrente: m.pernasNaFrente })
  if (comSeta) formas.push(...seta(m))
  if (m.giro) formas = [girar(formas, m.giro.centro, m.giro.angulo)]
  return formas
}

export interface Quadro {
  x: number
  y: number
  w: number
  h: number
}
const quadros = new WeakMap<Movimento, Quadro>()

/** O enquadramento do exercício: tudo o que ele ocupa na volta inteira, na proporção 10:7, com o chão embaixo. */
export function quadro(m: Movimento): Quadro {
  const pronto = quadros.get(m)
  if (pronto) return pronto
  const formas: Forma[] = []
  for (let k = 0; k < 20; k++) formas.push(...desenho(m, k / 20, k === 11))
  const [x0, y0, x1, y1] = limites(formas)
  let x = x0 - 5
  let y = y0 - 5
  let w = x1 - x0 + 10
  const baixo = m.semChao ? y1 + 5 : Math.max(y1 + 5, 128)
  let h = baixo - y
  if (w / h > 10 / 7) {
    h = w * 0.7
    y = m.semChao ? y - (h - (baixo - y)) / 2 : baixo - h
  } else {
    const nw = h / 0.7
    x -= (nw - w) / 2
    w = nw
  }
  const q = { x, y, w, h }
  quadros.set(m, q)
  return q
}
