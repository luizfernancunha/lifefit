// Cardio. As passadas e as pedaladas andam em roda (`ciclico` ou `pose(u)`); o desenho parado mostra o meio da passada.
import { circulo, lerp, linha, poligono, ret, retGirado, tubo } from './corpo'
import type { Forma, Juntas, P, PoseFrente, PoseLado } from './corpo'
import { agua, cronometro } from './cenas'
import { F, L } from './comum'
import type { Movimento } from './movimento'

const rad = (g: number) => (g * Math.PI) / 180

/* ---------- passadas (de lado) ---------- */

type Perna = number[]
type Braco = number[]
/** Um quadro de passada: as pernas e os braços de cá e de lá, e a altura do quadril. */
const passo = (y: number, pernaPerto: Perna, pernaLonge: Perna, bracoPerto: Braco, bracoLonge: Braco, tronco = -88, x = 100): PoseLado => ({
  quadril: [x, y], tronco, longe: [-1, -0.5], pernaPerto, pernaLonge, bracoPerto, bracoLonge,
})
/** Corrida: contato, apoio, contato com a outra perna, apoio da outra. `dy` sobe tudo (na esteira). */
function corrida(dy = 0): PoseLado[] {
  const frente: Perna = [58, 100, 15]
  const tras: Perna = [118, 160, 70]
  const apoio: Perna = [86, 96, 0]
  const balanco: Perna = [70, 145, 70]
  const bracoTras: Braco = [125, 35]
  const bracoFrente: Braco = [60, -30]
  const bracoMeio: Braco = [92, 0]
  return [
    passo(72 + dy, frente, tras, bracoTras, bracoFrente, -80),
    passo(69 + dy, apoio, balanco, bracoMeio, bracoMeio, -80),
    passo(72 + dy, tras, frente, bracoFrente, bracoTras, -80),
    passo(69 + dy, balanco, apoio, bracoMeio, bracoMeio, -80),
  ]
}
function caminhada(dy = 0): PoseLado[] {
  const frente: Perna = [72, 82, -15]
  const tras: Perna = [108, 118, 25]
  const apoio: Perna = [90, 90, 0]
  const balanco: Perna = [82, 112, 20]
  return [
    passo(70 + dy, frente, tras, [100, 95], [80, 70]),
    passo(69 + dy, apoio, balanco, [90, 85], [90, 85]),
    passo(70 + dy, tras, frente, [80, 70], [100, 95]),
    passo(69 + dy, balanco, apoio, [90, 85], [90, 85]),
  ]
}
/** Esteira: a lona embaixo dos pés, a coluna e o painel na frente. */
function esteira(): Forma[] {
  return [
    ret(40, 118, 120, 4, 2, 'estrutura'),
    ret(44, 112, 112, 7, 3.5, 'estrutura2'),
    ...tubo([[150, 113], [140, 50]], 5, 'tEstrutura'),
    retGirado([140, 48], 22, 9, 3, -14, 'estrutura'),
    ...tubo([[140, 62], [120, 64]], 3, 'tEstrutura'),
  ]
}

/* ---------- pedaladas ---------- */

/** Pedivela: o pedal de cá no ângulo `g` (graus) em volta de `centro`; o de lá do outro lado. */
const pedal = (centro: P, r: number, g: number): P => [centro[0] + r * Math.cos(rad(g)), centro[1] + r * Math.sin(rad(g))]
function bicicleta(u: number, q: P, tronco: number, mao: P, centro: P): PoseLado {
  const g = 360 * u
  return {
    quadril: q, tronco, longe: [1, -1],
    bracoPerto: { alvo: mao }, bracoLonge: { alvo: [mao[0] + 1, mao[1] - 1] },
    pernaPerto: { alvo: pedal(centro, 9, g), ponta: 12 }, pernaLonge: { alvo: pedal(centro, 9, g + 180), ponta: 12 },
  }
}
/** O pedal (a plataforma embaixo do pé) e o braço do pedivela. */
const pedalEBraco = (centro: P, pe: P): Forma[] => [...tubo([centro, pe], 2.4, 'tMetal'), ret(pe[0] - 4, pe[1] + 3, 10, 3, 1, 'estrutura2')]
function cenaDaBicicleta(centro: P, banco: P, guidao: P, roda: { c: P; r: number }, painel: boolean) {
  return (j: Juntas) => {
    const x = L(j)
    return {
      atras: [
        ret(58, 118, 92, 4, 2, 'estrutura'),
        ...tubo([[banco[0] + 2, banco[1] + 4], [centro[0] - 10, 112], [70, 118]], 5, 'tEstrutura'),
        ...tubo([[centro[0] - 10, 112], centro, [roda.c[0], 118]], 5, 'tEstrutura'),
        ...tubo([[roda.c[0] - 4, roda.c[1]], [guidao[0] - 2, guidao[1] + 4]], 5, 'tEstrutura'),
        circulo(roda.c, roda.r, 'estrutura2'), circulo(roda.c, 3, 'metal'),
        ...(painel ? [retGirado([guidao[0] + 4, guidao[1] - 8], 12, 8, 2, -20, 'estrutura')] : []),
        ...tubo([[guidao[0] - 4, guidao[1] + 2], [guidao[0] + 4, guidao[1]]], 3.4, 'tEstrutura2'),
        ret(banco[0] - 9, banco[1], 18, 5, 2.5, 'estofado'),
      ],
      meio: pedalEBraco(centro, x.pernaLonge[2]),
      frente: [...pedalEBraco(centro, x.pernaPerto[2]), circulo(centro, 4, 'estrutura')],
    }
  }
}

/* ---------- outros ---------- */

/** Elíptico: os pés andam numa elipse e as mãos vão e voltam ao contrário. */
const ELIPSE = { c: [102, 106] as P, rx: 14, ry: 5 }
function eliptico(u: number): PoseLado {
  const g = rad(360 * u)
  const pe = (k: number): P => [ELIPSE.c[0] + ELIPSE.rx * Math.cos(g + k), ELIPSE.c[1] + ELIPSE.ry * Math.sin(g + k)]
  return {
    quadril: [94, 66], tronco: -86, longe: [1, -1],
    bracoPerto: { alvo: [116 - 8 * Math.cos(g), 62] }, bracoLonge: { alvo: [116 + 8 * Math.cos(g), 61] },
    pernaPerto: { alvo: pe(0), ponta: 0 }, pernaLonge: { alvo: pe(Math.PI), ponta: 0 },
  }
}
const remo = (x: number, tronco: number, mao: P): PoseLado => ({
  quadril: [x, 98], tronco, cabeca: tronco + 10, longe: [1, -1], bracoPerto: { alvo: mao }, bracoLonge: { alvo: [mao[0] + 1, mao[1] - 1] },
  pernaPerto: { alvo: [128, 104], ponta: -60 }, pernaLonge: { alvo: [130, 103], ponta: -60 },
})
/** Escada: um pé no degrau de cima e o outro no de baixo, trocando. */
const escada = (cima: 'perto' | 'longe'): PoseLado => {
  const alto = { alvo: [112, 101] as P, ponta: 0 }
  const baixo = { alvo: [98, 113] as P, ponta: 0 }
  return {
    quadril: [96, 66], tronco: -84, longe: [1, -1], bracoPerto: { alvo: [118, 72] }, bracoLonge: { alvo: [119, 71] },
    pernaPerto: cima === 'perto' ? alto : baixo, pernaLonge: cima === 'perto' ? baixo : alto,
  }
}
/** Corrida parada de frente: o joelho de um lado sobe (encurtado, vindo para a frente) e o braço do outro lado vai à frente. */
const PERNA_EM_CIMA_D = { junta: [108, 78] as P, alvo: [107, 96] as P }
const PERNA_EM_BAIXO_D = { junta: [106, 94] as P, alvo: [106, 118] as P }
const BRACO_FRENTE_D = { junta: [115, 61] as P, alvo: [112, 52] as P }
const BRACO_TRAS_D = { junta: [114, 62] as P, alvo: [115, 74] as P }
const espelho = (m: { junta: P; alvo: P }) => ({ junta: [200 - m.junta[0], m.junta[1]] as P, alvo: [200 - m.alvo[0], m.alvo[1]] as P })
const noLugar = (direitaEmCima: boolean): PoseFrente => ({
  quadril: [100, 69],
  perna: direitaEmCima ? PERNA_EM_CIMA_D : PERNA_EM_BAIXO_D,
  pernaE: espelho(direitaEmCima ? PERNA_EM_BAIXO_D : PERNA_EM_CIMA_D),
  braco: direitaEmCima ? BRACO_TRAS_D : BRACO_FRENTE_D,
  bracoE: espelho(direitaEmCima ? BRACO_FRENTE_D : BRACO_TRAS_D),
})
/** Joelho alto de lado (skipping): a coxa sobe até a altura do quadril. */
const skipping = (pertoEmCima: boolean): PoseLado => {
  const cima: Perna = [0, 90, 30]
  const apoio: Perna = [90, 92, 20]
  return passo(66, pertoEmCima ? cima : apoio, pertoEmCima ? apoio : cima, pertoEmCima ? [125, 35] : [55, -35], pertoEmCima ? [55, -35] : [125, 35], -86)
}
/** Pular corda: o pulo acontece quando a corda passa embaixo dos pés (u = 0). */
const pulo = (u: number) => 4 * Math.pow(Math.max(0, Math.cos(2 * Math.PI * u)), 3)
function corda(j: Juntas, u: number) {
  const x = F(j)
  const e = x.bracoE[3]
  const d = x.bracoD[3]
  const fase = Math.cos(2 * Math.PI * u)
  const maos = (e[1] + d[1]) / 2
  const ponta = fase >= 0 ? maos + (123 - maos) * fase : maos + (maos - 10) * fase
  const ctrl = 2 * ponta - maos
  const pts: P[] = Array.from({ length: 13 }, (_, k) => {
    const s = k / 12
    return [lerp(e[0], d[0], s), (1 - s) * (1 - s) * e[1] + 2 * s * (1 - s) * ctrl + s * s * d[1]]
  })
  const fio = [linha(pts, 3.4), linha(pts, 1.4, 'tPeso2')]
  const cabos = [retGirado(e, 3.4, 8, 1.5, 0, 'peso'), retGirado(d, 3.4, 8, 1.5, 0, 'peso')]
  // Subindo, a corda passa atrás do corpo; descendo, na frente.
  const descendo = Math.sin(2 * Math.PI * u) < 0
  return descendo ? { frente: [...fio, ...cabos] } : { atras: fio, frente: cabos }
}
/** Burpee: em pé, agachado com as mãos no chão, prancha, agachado e pulo. */
const burpee = (q: P, tronco: number, cabeca: number, mao: P, pe: P, ponta: number): PoseLado => ({
  quadril: q, tronco, cabeca, longe: [-1, -0.6], bracoPerto: { alvo: mao }, pernaPerto: { alvo: pe, ponta },
})
const salto = (q: P, tronco: number, cabeca: number, bracos: number[], pe: P, ponta: number): PoseLado => ({
  quadril: q, tronco, cabeca, longe: [-1, -0.6], bracoPerto: bracos, pernaPerto: { alvo: pe, ponta },
})
const nado = (u: number): PoseLado => {
  const a = 360 * u
  const bate = 8 * Math.sin(4 * Math.PI * u)
  return {
    quadril: [80, 99], tronco: 0, cabeca: 4, longe: [0, -1],
    bracoPerto: [a, a], bracoLonge: [a + 180, a + 180],
    pernaPerto: [180 + bate, 180 + bate * 1.6, 180], pernaLonge: [180 - bate, 180 - bate * 1.6, 180],
  }
}

export const CARDIO: Record<string, Movimento> = {
  'Caminhada': { ciclico: true, duracao: 1300, poses: caminhada() },
  'Corrida ao ar livre': { ciclico: true, duracao: 800, poses: corrida() },
  'Esteira': { ciclico: true, duracao: 900, poses: corrida(-7), cena: () => ({ atras: esteira() }) },
  'HIIT': { ciclico: true, duracao: 600, poses: corrida(), cena: () => ({ atras: cronometro([146, 34]) }) },
  'Skipping': { ciclico: true, duracao: 800, poses: [skipping(true), skipping(false)] },
  'Corrida estacionária': { vista: 'frente', ciclico: true, duracao: 900, poses: [noLugar(true), noLugar(false)] },
  'Polichinelo': {
    vista: 'frente', ciclico: true, duracao: 1200,
    poses: [
      { quadril: [100, 69], braco: [84, 88], perna: [88, 90] },
      { quadril: [100, 71], braco: [-70, -80], perna: [72, 74] },
    ],
  },
  'Pular corda': {
    vista: 'frente', duracao: 900, parado: 0.3,
    pose: (u) => ({ quadril: [100, 69 - pulo(u)], braco: [72, 62], perna: [88, 92] }),
    cena: corda,
  },
  'Burpee': {
    ciclico: true, duracao: 3200, parado: 0.2,
    poses: [
      burpee([100, 69], -90, -90, [101, 76], [100, 118], 0),
      burpee([92, 98], -30, -20, [124, 114], [104, 118], 0),
      burpee([87.8, 95.1], -26.6, -15, [111, 116], [44, 117], 100),
      burpee([92, 98], -30, -20, [124, 114], [104, 118], 0),
      burpee([100, 60], -90, -95, [103, 4], [100, 110], 60),
    ],
  },
  'Agachamento com salto': {
    ciclico: true, duracao: 2200,
    poses: [
      salto([84, 92], -50, -70, [130, 120], [100, 118], 0),
      salto([100, 58], -88, -90, [-80, -85], [100, 108], 60),
      salto([99, 69], -88, -88, [90, 90], [100, 118], 0),
    ],
  },
  'Bicicleta ergométrica': {
    duracao: 1400,
    pose: (u) => bicicleta(u, [88, 70], -65, [122, 60], [106, 104]),
    cena: cenaDaBicicleta([106, 104], [88, 74], [124, 60], { c: [132, 104], r: 9 }, true),
  },
  'Bicicleta de spinning': {
    duracao: 1000,
    pose: (u) => bicicleta(u, [88, 68], -35, [128, 66], [106, 104]),
    cena: cenaDaBicicleta([106, 104], [88, 72], [130, 66], { c: [136, 100], r: 14 }, false),
  },
  'Elíptico': {
    duracao: 1600,
    pose: eliptico,
    cena: (j) => {
      const x = L(j)
      const pedalDe = (pe: P) => [...tubo([[64, 106], pe], 3, 'tEstrutura2'), ret(pe[0] - 6, pe[1] + 3, 16, 3, 1, 'estrutura2')]
      const alavanca = (mao: P) => tubo([[140, 96], mao], 3, 'tEstrutura2')
      return {
        atras: [ret(52, 118, 100, 4, 2, 'estrutura'), circulo([62, 106], 11, 'estrutura2'), circulo([62, 106], 3, 'metal'),
          ...tubo([[140, 118], [138, 50]], 5, 'tEstrutura'), retGirado([138, 46], 18, 8, 2, -14, 'estrutura'), ...alavanca(x.bracoLonge[3])],
        meio: pedalDe(x.pernaLonge[2]),
        frente: [...pedalDe(x.pernaPerto[2]), ...alavanca(x.bracoPerto[3])],
      }
    },
  },
  'Remo ergométrico': {
    duracao: 2600,
    poses: [remo(96, -60, [132, 88]), remo(81, -105, [94, 82])],
    cena: (j) => {
      const x = L(j)
      const q = x.quadril
      return {
        atras: [ret(36, 104, 112, 4, 2, 'estrutura'), ret(40, 108, 5, 12, 1, 'estrutura'), ret(138, 108, 5, 12, 1, 'estrutura'),
          circulo([148, 96], 11, 'estrutura2'), circulo([148, 96], 3, 'metal'), retGirado([131, 101], 5, 16, 2, -30, 'estrutura2'),
          ret(q[0] - 9, q[1] + 3, 18, 4, 2, 'estofado')],
        frente: [...tubo([[142, 93], x.bracoPerto[3]], 1, 'tMetal'), ...tubo([[x.bracoPerto[3][0], x.bracoPerto[3][1] - 3], [x.bracoPerto[3][0], x.bracoPerto[3][1] + 3]], 2.6, 'tMetal')],
      }
    },
  },
  'Escada (stair mill)': {
    ciclico: true, duracao: 1600,
    poses: [escada('perto'), escada('longe')],
    cena: (j) => {
      const x = L(j)
      const degrau = (pe: P) => ret(pe[0] - 6, pe[1] + 3, 22, 5, 1.5, 'estrutura2')
      return {
        atras: [poligono([[90, 118], [152, 118], [152, 56], [134, 56]], 'estrutura'), ret(84, 118, 74, 4, 2, 'estrutura'),
          ...tubo([[150, 60], [116, 74]], 3.4, 'tEstrutura2')],
        meio: [degrau(x.pernaLonge[2])],
        frente: [degrau(x.pernaPerto[2])],
      }
    },
  },
  'Natação': {
    semChao: true, duracao: 2000, parado: 0.15,
    pose: nado,
    cena: () => {
      const [fundo, onda] = agua(20, 170, 97)
      return { atras: [fundo], frente: [onda] }
    },
  },
}
