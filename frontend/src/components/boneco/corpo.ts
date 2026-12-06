// O boneco dos exercícios, sem React: formas básicas, o corpo, as juntas de cada pose e o quadro do desenho.
// Unidades do desenho: 100 ≈ 170 cm. O chão fica em y = 122. De lado, o boneco olha para a direita.
// Aprovado pelo dono em 24/11/2026 (amostra): corpo com ombros, peito, cintura e músculos, sem rosto e sem gênero,
// contorno em tudo e cor chapada, como os desenhos dos aparelhos.

export type P = readonly [number, number]
type Atributos = Record<string, string | number>

/** Uma peça do desenho: o elemento SVG, os atributos, as classes (nomes do CSS Module) e os pontos que ela ocupa. */
export interface Forma {
  el: 'path' | 'circle' | 'ellipse' | 'rect' | 'g'
  a: Atributos
  c?: string
  pts: P[]
  filhos?: Forma[]
}

export const f = (n: number) => Math.round(n * 10) / 10
export const rad = (a: number) => (a * Math.PI) / 180
export const pt = (p: P, a: number, l: number): P => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))]
export const soma = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k]
export const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const unit = (a: P, b: P): P => {
  const l = dist(a, b) || 1
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}
export const rot90 = (d: P): P => [-d[1], d[0]]
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
export const angulo = (a: P, b: P) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
export const meio = (a: P, b: P): P => lerpP(a, b, 0.5)
const txt = (p: P) => `${f(p[0])},${f(p[1])}`

/* ---------- formas básicas ---------- */

export function caminho(d: string, pts: P[], c?: string, a: Atributos = {}): Forma {
  return { el: 'path', a: { d, ...a }, c, pts }
}
export function circulo(p: P, r: number, c?: string, a: Atributos = {}): Forma {
  return { el: 'circle', a: { cx: f(p[0]), cy: f(p[1]), r: f(r), ...a }, c, pts: [[p[0] - r, p[1] - r], [p[0] + r, p[1] + r]] }
}
export function elipse(p: P, rx: number, ry: number, giro = 0, c?: string): Forma {
  const m = Math.max(rx, ry)
  const a: Atributos = { cx: f(p[0]), cy: f(p[1]), rx: f(rx), ry: f(ry) }
  if (giro) a.transform = `rotate(${f(giro)} ${f(p[0])} ${f(p[1])})`
  return { el: 'ellipse', a, c, pts: [[p[0] - m, p[1] - m], [p[0] + m, p[1] + m]] }
}
export function ret(x: number, y: number, w: number, h: number, rx: number, c?: string, a: Atributos = {}): Forma {
  return { el: 'rect', a: { x: f(x), y: f(y), width: f(w), height: f(h), rx, ...a }, c, pts: [[x, y], [x + w, y + h]] }
}
/** Retângulo com o centro em `c`, girado (peças inclinadas: encosto, trilho, placa). */
export function retGirado(c: P, w: number, h: number, rx: number, giro: number, cls?: string): Forma {
  const cantos: P[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
  const cs = Math.cos(rad(giro))
  const sn = Math.sin(rad(giro))
  const pts = cantos.map(([x, y]): P => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs])
  return {
    el: 'rect',
    a: { x: f(c[0] - w / 2), y: f(c[1] - h / 2), width: f(w), height: f(h), rx, transform: `rotate(${f(giro)} ${f(c[0])} ${f(c[1])})` },
    c: cls,
    pts,
  }
}
export function poligono(pts: P[], c?: string): Forma {
  return caminho('M' + pts.map(txt).join(' L') + 'Z', pts, c)
}
/** Uma linha sem preenchimento (o traço é o contorno escuro, ou a cor da classe `t...`). */
export function linha(pts: P[], sw: number, c = ''): Forma {
  return caminho('M' + pts.map(txt).join(' L'), pts, `semFundo ${c}`.trim(), { strokeWidth: sw })
}
/** Tubo: a borda escura por baixo e a cor por cima (barra, cabo, estrutura de metal). */
export function tubo(pts: P[], w: number, cor: string): Forma[] {
  return [linha(pts, w + 3.4), linha(pts, w, cor)]
}
/** Curva aberta e suave por três pontos (corda, cabo frouxo, água). */
export function curvaAberta(a: P, ctrl: P, b: P, sw: number, c = ''): Forma {
  return caminho(`M${txt(a)} Q${txt(ctrl)} ${txt(b)}`, [a, ctrl, b], `semFundo ${c}`.trim(), { strokeWidth: sw })
}
/** Peças giradas em volta de um ponto (prancha lateral, boneco visto de cima). */
export function girar(filhos: Forma[], centro: P, giro: number): Forma {
  const cs = Math.cos(rad(giro))
  const sn = Math.sin(rad(giro))
  const mapa = (p: P): P => {
    const x = p[0] - centro[0]
    const y = p[1] - centro[1]
    return [centro[0] + x * cs - y * sn, centro[1] + x * sn + y * cs]
  }
  return { el: 'g', a: { transform: `rotate(${f(giro)} ${f(centro[0])} ${f(centro[1])})` }, pts: filhos.flatMap((x) => x.pts).map(mapa), filhos }
}

/* ---------- o corpo ---------- */

/** Curva fechada e suave passando pelos pontos (Catmull-Rom). */
function curva(pts: P[]): string {
  const n = pts.length
  let d = `M${txt(pts[0])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${txt(c1)} ${txt(c2)} ${txt(p2)}`
  }
  return d + 'Z'
}
/** Um segmento com músculo: largura r1 no começo e r2 no fim, com o volume de trás e da frente em `pos`. */
function musculo(a: P, b: P, r1: number, r2: number, tras: number, frente: number, pos: number, cor: string): Forma {
  const d = unit(a, b)
  const nT = rot90(d)
  const nF: P = [-nT[0], -nT[1]]
  const m = lerpP(a, b, pos)
  const rm = r1 + (r2 - r1) * pos
  const pts = [soma(a, nT, r1), soma(m, nT, rm + tras), soma(b, nT, r2), soma(b, d, r2), soma(b, nF, r2),
    soma(m, nF, rm + frente), soma(a, nF, r1), soma(a, d, -r1)]
  return caminho(curva(pts), pts, cor)
}
/** Pé de lado: calcanhar, peito do pé e ponta, com a sola para baixo. */
function pe(tornozelo: P, ponta: P, cor: string): Forma {
  const d = unit(tornozelo, ponta)
  const baixo = rot90(d)
  const Q = (a: number, b: number) => soma(soma(tornozelo, d, a), baixo, b)
  const pts = [Q(-3.2, 2.8), Q(-2.8, -1.4), Q(0, -3), Q(4.5, -1.6), Q(8.6, 0.4), Q(10, 2.2), Q(8.6, 3.2), Q(2, 3.2)]
  return caminho(curva(pts), pts, cor)
}
function mao(c: P, cor: string): Forma {
  return circulo(c, 2.8, cor)
}
function perna(pts: P[], cor: string): Forma[] {
  return [musculo(pts[1], pts[2], 3.9, 2.3, 1.8, 0.3, 0.28, cor), pe(pts[2], pts[3], cor), musculo(pts[0], pts[1], 6, 4, 0.8, 1.6, 0.4, cor)]
}
function braco(pts: P[], cor: string): Forma[] {
  return [musculo(pts[1], pts[2], 3.3, 2.2, 0.6, 0.5, 0.25, cor), mao(pts[3], cor), musculo(pts[0], pts[1], 4.5, 3, 0.7, 0.8, 0.4, cor)]
}
/** Tronco de lado: costas, peito, cintura e quadril, no eixo do quadril ao pescoço. */
function troncoLado(q: P, pesc: P, cor: string): Forma[] {
  const u = unit(q, pesc)
  const fr = rot90(u)
  const L = dist(q, pesc)
  const Q = (s: number, o: number) => soma(soma(q, u, s * L), fr, o)
  const pts = [Q(-0.23, 1.5), Q(-0.13, 5.8), Q(0.15, 5.4), Q(0.4, 5.2), Q(0.62, 7.4), Q(0.84, 6.8), Q(1, 3.2),
    Q(1.04, -2.8), Q(0.9, -6), Q(0.62, -6.4), Q(0.34, -4.8), Q(0.12, -7.4), Q(-0.06, -8.2), Q(-0.2, -5)]
  const a = Q(0.58, 7.3)
  const b = Q(0.6, 4)
  const c = Q(0.7, 2)
  return [caminho(curva(pts), pts, cor), caminho(`M${txt(a)} Q${txt(b)} ${txt(c)}`, [a, b, c], 'semFundo', { strokeWidth: 1.1 })]
}
function cabecaLado(pesc: P, cab: P, cor: string): Forma[] {
  const u = unit(pesc, cab)
  const c = soma(cab, rot90(u), 1.2)
  return [musculo(pesc, soma(pesc, u, 5), 3.2, 3, 0, 0, 0.5, cor), elipse(c, 6.8, 6, angulo(pesc, cab), cor)]
}
/** Tronco de frente (ou de costas, sem as linhas do peito). `encolher` sobe os ombros. */
function troncoFrente(q: P, cor: string, encolher: number, costas: boolean): Forma[] {
  const Q = (x: number, y: number): P => [q[0] + x, q[1] + y]
  const lado: P[] = [[-3.6, -31], [-8.6, -29.2 - encolher], [-12.6, -26.6 - encolher], [-12, -20], [-10.8, -15], [-8.8, -8],
    [-10.4, -1.5], [-8.8, 3], [-4, 5.5]]
  const pts = [...lado.map(([x, y]) => Q(x, y)), Q(0, 5.5), ...lado.slice().reverse().map(([x, y]) => Q(-x, y))]
  const formas = [caminho(curva(pts), pts, cor)]
  if (costas) {
    formas.push(linha([Q(0, -27), Q(0, -4)], 1.1), linha([Q(-8, -22), Q(-4, -16)], 1.1), linha([Q(8, -22), Q(4, -16)], 1.1))
  } else {
    const a = Q(-9.5, -17.5)
    const b = Q(9.5, -17.5)
    formas.push(
      caminho(`M${txt(a)} Q${txt(Q(-4.5, -14.5))} ${txt(Q(0, -17))} Q${txt(Q(4.5, -14.5))} ${txt(b)}`, [a, b], 'semFundo', { strokeWidth: 1.1 }),
      linha([Q(0, -13), Q(0, -3)], 1.1),
    )
  }
  return formas
}
/** Visto de frente, curvado para a frente: as costas encurtadas, com a coluna e as escápulas. */
function troncoCurvado(q: P, ombroY: number, cor: string): Forma[] {
  const Q = (x: number, y: number): P => [q[0] + x, y]
  const lado: P[] = [[-9.5, q[1] - 9], [-12.5, q[1] - 4], [-13.5, ombroY], [-12, ombroY + 5], [-5, ombroY + 7]]
  const pts = [...lado.map(([x, y]) => Q(x, y)), Q(0, ombroY + 7.5), ...lado.slice().reverse().map(([x, y]) => Q(-x, y))]
  return [
    caminho(curva(pts), pts, cor),
    linha([Q(0, q[1] - 7), Q(0, ombroY + 3)], 1.1),
    linha([Q(-8, ombroY - 1), Q(-4, ombroY + 3)], 1.1),
    linha([Q(8, ombroY - 1), Q(4, ombroY + 3)], 1.1),
  ]
}
function pernaFrente(pts: P[], cor: string): Forma[] {
  const curta = dist(pts[0], pts[1]) < 10
  return [
    elipse([pts[2][0], pts[2][1] + 2.2], 3.2, 2.5, 0, cor),
    musculo(pts[1], pts[2], 3.6, 2.1, 1.1, 1.1, 0.3, cor),
    curta ? musculo(pts[0], pts[1], 6, 5.4, 0, 0, 0.5, cor) : musculo(pts[0], pts[1], 5.6, 3.8, 1, 1, 0.36, cor),
  ]
}

/* ---------- poses e juntas ---------- */

/**
 * Um braço ou uma perna: ângulos de cada parte (0 = para a direita, 90 = para baixo; o terceiro é a mão ou o pé),
 * ou o ponto aonde a mão (punho) ou o tornozelo deve chegar, com a junta dobrando para o lado de `dobra`.
 * Com `junta`, o cotovelo ou o joelho fica onde for dito: serve para o que se mexe na direção de quem vê (encurta).
 */
export type Membro =
  | readonly number[]
  | { readonly alvo: P; readonly dobra?: number; readonly ponta?: number; readonly junta?: P }

export interface PoseLado {
  quadril: P
  tronco: number
  cabeca?: number
  /** Onde fica o lado de lá (braço e perna mais escuros) em relação ao de cá. */
  longe?: P
  bracoPerto: Membro
  bracoLonge?: Membro
  pernaPerto: Membro
  pernaLonge?: Membro
}
export interface PoseFrente {
  quadril: P
  /** Braço e perna da direita do desenho; os da esquerda espelham, a não ser que venham em `bracoE` e `pernaE`. */
  braco: Membro
  bracoE?: Membro
  perna: Membro
  pernaE?: Membro
  /** Coxa vista de frente quando a pessoa está sentada (fica curta). */
  coxa?: number
  encolher?: number
  /** Curvado para a frente (as costas quase na horizontal): os ombros descem até a altura do quadril. */
  curvado?: number
}
export type Pose = PoseLado | PoseFrente

export const COMP = { tronco: 30, ombro: 25, pescoco: 11, braco: 17, antebraco: 15, mao: 3, coxa: 25, canela: 24, pe: 9 }

export interface JuntasLado {
  vista: 'lado'
  quadril: P
  pescoco: P
  ombro: P
  cabeca: P
  /** ombro, cotovelo, punho, mão */
  bracoPerto: P[]
  bracoLonge: P[]
  /** quadril, joelho, tornozelo, ponta do pé */
  pernaPerto: P[]
  pernaLonge: P[]
}
export interface JuntasFrente {
  vista: 'frente'
  quadril: P
  pescoco: P
  cabeca: P
  bracoD: P[]
  bracoE: P[]
  pernaD: P[]
  pernaE: P[]
  encolher: number
  curvado: number
}
export type Juntas = JuntasLado | JuntasFrente

function cadeia(base: P, angs: readonly number[], comps: number[]): P[] {
  const out: P[] = [base]
  let p = base
  comps.forEach((l, i) => {
    p = pt(p, angs[i] ?? angs[angs.length - 1], l)
    out.push(p)
  })
  return out
}
/** Braço por ângulos, escrito como junta e alvo (para ir e voltar de um braço encurtado, que só tem junta e alvo). */
export function porAngulos(raiz: P, a1: number, a2: number, l1: number = COMP.braco, l2: number = COMP.antebraco) {
  const junta = pt(raiz, a1, l1)
  return { junta, alvo: pt(junta, a2, l2) }
}
/** Ombro direito (do desenho) de um boneco de frente com o quadril em `q`. */
export const ombroD = (q: P, encolher = 0): P => [q[0] + 11.5, q[1] - 25 - encolher]

/** As juntas de um braço ou perna: por ângulos, ou pelo ponto de chegada (duas partes, a junta no meio dobra). */
function membro(raiz: P, m: Membro, comps: number[], dobraPadrao: number): P[] {
  if (!('alvo' in m)) return cadeia(raiz, m, comps)
  if (m.junta) return [raiz, m.junta, m.alvo, pt(m.alvo, m.ponta ?? angulo(m.junta, m.alvo), comps[2])]
  const [l1, l2] = comps
  const d = Math.max(Math.min(dist(raiz, m.alvo), l1 + l2 - 0.01), Math.abs(l1 - l2) + 0.01)
  const u = unit(raiz, m.alvo)
  const th = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * (m.dobra ?? dobraPadrao)
  const junta = soma(raiz, [u[0] * Math.cos(th) - u[1] * Math.sin(th), u[0] * Math.sin(th) + u[1] * Math.cos(th)], l1)
  const fim = pt(junta, angulo(junta, m.alvo), l2)
  return [raiz, junta, fim, pt(fim, m.ponta ?? angulo(junta, fim), comps[2])]
}
const espelharMembro = (m: Membro, cx: number, dobraPadrao: number): Membro =>
  'alvo' in m
    ? {
        alvo: [2 * cx - m.alvo[0], m.alvo[1]],
        dobra: -(m.dobra ?? dobraPadrao),
        ponta: m.ponta === undefined ? undefined : 180 - m.ponta,
        junta: m.junta ? [2 * cx - m.junta[0], m.junta[1]] : undefined,
      }
    : m.map((a) => 180 - a)

/** Perna pelo ponto de chegada: o pé aponta para a frente, se a pose não disser outra coisa. */
const pePraFrente = (m: Membro): Membro => ('alvo' in m && m.ponta === undefined ? { ...m, ponta: 0 } : m)

export function juntasLado(p: PoseLado): JuntasLado {
  const q = p.quadril
  const o = p.longe ?? [0.6, -0.6]
  const pescoco = pt(q, p.tronco, COMP.tronco)
  const ombro = pt(q, p.tronco, COMP.ombro)
  const ql = soma(q, o)
  const ol = soma(ombro, o)
  const BR = [COMP.braco, COMP.antebraco, COMP.mao]
  const PE = [COMP.coxa, COMP.canela, COMP.pe]
  return {
    vista: 'lado',
    quadril: q,
    pescoco,
    ombro,
    cabeca: pt(pescoco, p.cabeca ?? p.tronco, COMP.pescoco),
    bracoPerto: membro(ombro, p.bracoPerto, BR, 1),
    bracoLonge: membro(ol, p.bracoLonge ?? p.bracoPerto, BR, 1),
    pernaPerto: membro(q, pePraFrente(p.pernaPerto), PE, -1),
    pernaLonge: membro(ql, pePraFrente(p.pernaLonge ?? p.pernaPerto), PE, -1),
  }
}
export function juntasFrente(p: PoseFrente): JuntasFrente {
  const q = p.quadril
  const e = p.encolher ?? 0
  const c = p.curvado ?? 0
  const ombroY = q[1] - 25 - e + 28 * c
  const ombD: P = [q[0] + 11.5, ombroY]
  const ombE: P = [q[0] - 11.5, ombroY]
  const quD: P = [q[0] + 5.5, q[1] + 1]
  const quE: P = [q[0] - 5.5, q[1] + 1]
  const BR = [COMP.braco, COMP.antebraco, COMP.mao]
  const PE = [p.coxa ?? COMP.coxa, COMP.canela, 3]
  // De frente, o joelho e o cotovelo da direita dobram para fora (-1 e 1); os da esquerda, espelhados.
  const perna = (raiz: P, m: Membro, dobra: number) =>
    'alvo' in m ? membro(raiz, { ponta: 90, ...m }, PE, dobra) : membro(raiz, [...m.slice(0, 2), 90], PE, dobra)
  const membroE = (raiz: P, m: Membro) => perna(raiz, m, 1)
  return {
    vista: 'frente',
    quadril: q,
    pescoco: [q[0], q[1] - 30 + 28 * c],
    cabeca: [q[0], q[1] - 40 + 50 * c],
    bracoD: membro(ombD, p.braco, BR, 1),
    bracoE: membro(ombE, p.bracoE ?? espelharMembro(p.braco, q[0], 1), BR, -1),
    pernaD: perna(quD, p.perna, -1),
    pernaE: membroE(quE, p.pernaE ?? espelharMembro(p.perna, q[0], -1)),
    encolher: e,
    curvado: c,
  }
}

/**
 * O que fica em volta do boneco: atrás de tudo, entre o lado de lá e o de cá (de frente: entre as pernas e o tronco),
 * sobre o tronco (antes do braço de cá; de frente, antes dos dois braços) e na frente de tudo.
 */
export interface Cena {
  atras?: Forma[]
  meio?: Forma[]
  sobre?: Forma[]
  frente?: Forma[]
}
export interface Opcoes {
  costas?: boolean
  /** De frente, sentado no chão com os joelhos para cima: as pernas ficam na frente do tronco. */
  pernasNaFrente?: boolean
}

/** O boneco desenhado, com as peças da cena em cada camada. */
export function corpo(j: Juntas, cena: Cena, op: Opcoes = {}): Forma[] {
  const out: Forma[] = [...(cena.atras ?? [])]
  if (j.vista === 'frente') {
    const pernas = [...pernaFrente(j.pernaE, 'boneco'), ...pernaFrente(j.pernaD, 'boneco')]
    if (!op.pernasNaFrente) out.push(...pernas)
    out.push(...(cena.meio ?? []))
    if (j.curvado > 0.5) {
      out.push(...troncoCurvado(j.quadril, j.bracoD[0][1], 'boneco'), elipse(j.cabeca, 5.4, 6, 0, 'boneco'))
    } else {
      out.push(musculo(j.pescoco, [j.pescoco[0], j.pescoco[1] - 6], 3.3, 3.1, 0, 0, 0.5, 'boneco'))
      out.push(...troncoFrente(j.quadril, 'boneco', j.encolher, op.costas ?? false))
      out.push(elipse(j.cabeca, 5.4, 6.6, 0, 'boneco'))
    }
    if (op.pernasNaFrente) out.push(...pernas)
    out.push(...(cena.sobre ?? []), ...braco(j.bracoE, 'boneco'), ...braco(j.bracoD, 'boneco'))
  } else {
    out.push(...perna(j.pernaLonge, 'boneco2'), ...braco(j.bracoLonge, 'boneco2'), ...(cena.meio ?? []))
    out.push(...perna(j.pernaPerto, 'boneco'), ...cabecaLado(j.pescoco, j.cabeca, 'boneco'), ...troncoLado(j.quadril, j.pescoco, 'boneco'))
    out.push(...(cena.sobre ?? []), ...braco(j.bracoPerto, 'boneco'))
  }
  out.push(...(cena.frente ?? []))
  return out
}

/** Os limites do que as peças ocupam. */
export function limites(formas: Forma[]): [number, number, number, number] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const fo of formas) {
    for (const [x, y] of fo.pts) {
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  return [x0, y0, x1, y1]
}
