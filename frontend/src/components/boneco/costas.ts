// Costas.
import { angulo, circulo, meio, ombroD, porAngulos, pt, ret, retGirado, soma, tubo, unit } from './corpo'
import type { Forma, Juntas, P, PoseFrente, PoseLado } from './corpo'
import { anilha, bancoDeFrente, bancoReto, barraFixaFrente, barraFixaLado, cabo, colchonete, halter, pegador, polia, smith } from './cenas'
import { emPe, F, L, ombroLado, sentadoFrente } from './comum'
import type { Movimento } from './movimento'

/* ---------- peças ---------- */

/** Barra da puxada vista de frente: reta entre as mãos, com as pontas dobradas. */
function barraDePuxada(e: P, d: P, sobra = 12): Forma[] {
  const u = unit(e, d)
  const a = soma(e, u, -sobra)
  const b = soma(d, u, sobra)
  return tubo([pt(a, angulo(e, d) + 120, 6), a, b, pt(b, angulo(e, d) + 60, 6)], 2.4, 'tMetal')
}
/** Puxada de frente: banco, apoio dos joelhos, roldana em cima e o cabo até o meio da barra. */
function puxadaDeFrente(costas: boolean, larga = true) {
  return (j: Juntas) => {
    const x = F(j)
    const e = x.bracoE[3]
    const d = x.bracoD[3]
    const apoio = [ret(80, 82, 40, 7, 3.5, 'estofado'), ret(97, 74, 6, 9, 1, 'estrutura')]
    return {
      atras: [ret(60, -6, 80, 6, 3, 'estrutura'), circulo([100, 3], 4, 'metal'), ...bancoDeFrente(100, 93, false), ...(costas ? apoio : [])],
      frente: [...(costas ? [] : apoio), ...cabo([100, 3], meio(e, d)), ...barraDePuxada(e, d, larga ? 12 : 6)],
    }
  }
}
/** Máquina de puxada de lado: coluna atrás, trave em cima, apoio sobre as coxas. */
function puxadaDeLado(pegada: 'triangulo' | 'barra') {
  return (j: Juntas) => {
    const x = L(j)
    const joelho = x.pernaPerto[1]
    const roldana: P = [112, 0]
    return {
      atras: [ret(62, -4, 10, 126, 3, 'estrutura'), ret(62, -6, 56, 6, 3, 'estrutura'), circulo(roldana, 4, 'metal'), ret(64, 30, 6, 50, 2, 'peso'),
        ret(76, 96, 30, 7, 3.5, 'estofado'), ret(86, 103, 6, 16, 1, 'estrutura'), ret(56, 118, 70, 4, 2, 'estrutura')],
      frente: [ret(joelho[0] - 8, joelho[1] - 13, 16, 7, 3.5, 'estofado'), ...cabo(roldana, x.bracoPerto[3]), ...pegador(x.bracoPerto[3], pegada, roldana)],
    }
  }
}
/** Remada sentada no cabo: trilho no chão, assento, apoio dos pés e a roldana baixa na frente. */
function remadaNoCabo(pegada: 'triangulo' | 'barra') {
  return (j: Juntas) => {
    const x = L(j)
    const roldana: P = [150, 96]
    return {
      atras: [ret(56, 110, 104, 6, 3, 'estrutura'), ret(76, 104, 30, 7, 3.5, 'estofado'), retGirado([136, 100], 6, 22, 2, -12, 'estrutura2'),
        ...polia(156, 96, -1, 70)],
      frente: [...cabo(roldana, x.bracoPerto[3]), ...pegador(x.bracoPerto[3], pegada, roldana)],
    }
  }
}
/** Corpo reto dos tornozelos aos ombros (deitado de costas sob a barra), a cabeça à esquerda. */
function sobABarra(ang: number, maoAlvo: P): PoseLado {
  const tornozelo: P = [160, 117]
  const c = Math.cos((ang * Math.PI) / 180)
  const s = Math.sin((ang * Math.PI) / 180)
  return {
    quadril: [tornozelo[0] - 49 * c, tornozelo[1] - 49 * s], tronco: 180 + ang, longe: [1, -1],
    bracoPerto: { alvo: maoAlvo, dobra: -1 }, pernaPerto: [ang, ang, -80],
  }
}

/* ---------- poses ---------- */

const remadaCurvada = (alvo: P): PoseLado => ({
  quadril: [88, 74], tronco: -30, cabeca: -20, longe: [0, -1], bracoPerto: { alvo }, pernaPerto: { alvo: [102, 118] },
})
const puxadaLado = (bracoPerto: PoseLado['bracoPerto']): PoseLado => ({
  quadril: [94, 89], tronco: -100, longe: [1, -1], bracoPerto, pernaPerto: { alvo: [118, 117] }, pernaLonge: { alvo: [121, 117] },
})
const remadaBaixa = (tronco: number, alvo: P): PoseLado => ({
  quadril: [92, 97], tronco, longe: [1, -1], bracoPerto: { alvo }, pernaPerto: { alvo: [130, 101], ponta: -75 },
  pernaLonge: { alvo: [132, 100], ponta: -75 },
})
const ombroSentado = ombroLado([94, 89], -100)
const ombroFrente = ombroD([100, 91])
const terra = (q: P, tronco: number, cabeca: number, alvo: P): PoseLado => ({
  quadril: q, tronco, cabeca, longe: [0, -1], bracoPerto: { alvo }, pernaPerto: { alvo: [100, 118] },
})
const pendurado = (q: P): PoseFrente => ({ quadril: q, braco: { alvo: [126, 3] }, perna: [90, 88] })
const remadaMaquina = (bracoPerto: PoseLado['bracoPerto']): PoseLado => ({
  quadril: [76, 89], tronco: -88, longe: [1, -1], bracoPerto, pernaPerto: { alvo: [102, 117] }, pernaLonge: { alvo: [105, 117] },
})
const ombroRemada = ombroLado([76, 89], -88)
const unilateral = (bracoPerto: number[]): PoseLado => ({
  quadril: [64, 68.5], tronco: -8, longe: [0, -1], bracoPerto, bracoLonge: [92, 90], pernaPerto: [95, 95, 0], pernaLonge: [95, 180, 150],
})

export const COSTAS: Record<string, Movimento> = {
  'Puxada frontal': {
    vista: 'frente',
    poses: [sentadoFrente({ alvo: [135, 36] }), sentadoFrente({ alvo: [128, 58] })],
    cena: puxadaDeFrente(false),
  },
  'Puxada atrás': {
    vista: 'frente', costas: true,
    poses: [sentadoFrente({ alvo: [135, 36] }), sentadoFrente({ alvo: [130, 54] })],
    cena: puxadaDeFrente(true),
  },
  'Puxada supinada': {
    vista: 'frente',
    poses: [sentadoFrente(porAngulos(ombroFrente, -82, -86)), sentadoFrente({ junta: [117, 80], alvo: [109, 61] })],
    cena: puxadaDeFrente(false, false),
  },
  'Pulldown com triângulo': {
    poses: [puxadaLado(porAngulos(ombroSentado, -78, -82)), puxadaLado({ junta: [86, 77], alvo: [98, 66] })],
    cena: puxadaDeLado('triangulo'),
  },
  'Remada curvada com barra': {
    poses: [remadaCurvada([110, 93]), remadaCurvada([102, 76])],
    cena: (j) => ({ atras: anilha(L(j).bracoPerto[3], 12) }),
  },
  'Remada unilateral com halter': {
    poses: [unilateral([90, 90]), unilateral([195, 90])],
    cena: (j) => ({ atras: bancoReto(28, 106), frente: halter(L(j).bracoPerto[3], L(j).bracoPerto[2], 'deitado') }),
  },
  'Remada cavalinho': {
    poses: [remadaCurvada([106, 96]), remadaCurvada([100, 78])],
    cena: (j) => {
      const m = L(j).bracoPerto[3]
      const disco: P = [m[0] + 7, m[1] + 5]
      return { atras: [...tubo([[26, 119], disco], 2.4, 'tMetal'), ret(20, 116, 12, 6, 2, 'estrutura'), ...anilha(disco, 11)], frente: pegador(m, 'barra') }
    },
  },
  'Remada baixa no cabo': {
    poses: [remadaBaixa(-62, [126, 90]), remadaBaixa(-94, [104, 86])],
    cena: remadaNoCabo('barra'),
  },
  'Remada sentada com triângulo': {
    poses: [remadaBaixa(-66, [124, 88]), remadaBaixa(-96, [103, 84])],
    cena: remadaNoCabo('triangulo'),
  },
  'Remada na máquina': {
    poses: [remadaMaquina(porAngulos(ombroRemada, 0, 0)), remadaMaquina({ junta: [62, 72], alvo: [76, 67] })],
    cena: (j) => {
      const x = L(j)
      const pivo: P = [104, 18]
      return {
        atras: [ret(118, 14, 12, 108, 3, 'estrutura'), ret(120, 50, 8, 40, 2, 'peso'), ret(98, 12, 32, 6, 3, 'estrutura'),
          ...tubo([pivo, x.bracoLonge[3]], 3, 'tEstrutura2'), ...tubo([pivo, x.bracoPerto[3]], 3, 'tEstrutura2'),
          ret(86, 54, 8, 30, 4, 'estofado'), ...bancoReto(58, 92, 96)],
        frente: pegador(x.bracoPerto[3], 'barra'),
      }
    },
  },
  'Barra fixa': {
    vista: 'frente',
    poses: [pendurado([100, 57]), pendurado([100, 33])],
    cena: () => ({ atras: barraFixaFrente(100, 0, 40) }),
  },
  'Barra fixa supinada': {
    poses: [
      { quadril: [102, 61], tronco: -86, longe: [1, -1], bracoPerto: { alvo: [108, 4] }, pernaPerto: [95, 95, 60] },
      { quadril: [102, 34], tronco: -86, longe: [1, -1], bracoPerto: { alvo: [108, 4] }, pernaPerto: [95, 95, 60] },
    ],
    cena: () => ({ atras: barraFixaLado([108, 2]) }),
  },
  'Barra fixa assistida': {
    vista: 'frente',
    poses: [
      { quadril: [100, 57], braco: { alvo: [126, 3] }, perna: { junta: [106, 82], alvo: [106, 89] } },
      { quadril: [100, 34], braco: { alvo: [126, 3] }, perna: { junta: [106, 59], alvo: [106, 66] } },
    ],
    cena: (j) => {
      const joelho = F(j).pernaD[1]
      return {
        atras: [...barraFixaFrente(100, 0, 40), ret(97, joelho[1] + 4, 6, 118 - joelho[1], 1, 'metal'), ret(82, 116, 36, 6, 2, 'estrutura')],
        frente: [ret(84, joelho[1] + 2, 32, 7, 3.5, 'estofado')],
      }
    },
  },
  'Levantamento terra': {
    poses: [terra([84, 84], -33, -25, [105, 103]), terra([100, 69], -90, -90, [101, 76])],
    cena: (j) => ({ atras: anilha(L(j).bracoPerto[3], 13) }),
  },
  'Levantamento terra romeno': {
    poses: [terra([100, 69], -90, -90, [101, 76]), terra([84, 72], -25, -32, [106, 93])],
    cena: (j) => ({ atras: anilha(L(j).bracoPerto[3], 12) }),
  },
  'Face pull': {
    poses: [emPe({ tronco: -95, bracoPerto: { alvo: [128, 42], dobra: -1 } }), emPe({ tronco: -95, bracoPerto: { alvo: [106, 34], dobra: -1 } })],
    cena: (j) => ({ atras: polia(158, 40, -1), frente: [...cabo([152, 40], L(j).bracoPerto[3]), ...pegador(L(j).bracoPerto[3], 'corda', [152, 40])] }),
  },
  'Puxada com braços estendidos': {
    poses: [
      { quadril: [96, 70], tronco: -75, longe: [0, -1], bracoPerto: { alvo: [126, 24] }, pernaPerto: { alvo: [100, 118] } },
      { quadril: [96, 70], tronco: -75, longe: [0, -1], bracoPerto: { alvo: [104, 76] }, pernaPerto: { alvo: [100, 118] } },
    ],
    cena: (j) => ({ atras: polia(158, 14, -1, 6), frente: [...cabo([152, 14], L(j).bracoPerto[3]), ...pegador(L(j).bracoPerto[3], 'barra')] }),
  },
  'Remada invertida': {
    poses: [sobABarra(11, [88, 72]), sobABarra(28, [88, 72])],
    cena: (j) => ({ atras: [...smith(96), ...anilha(L(j).bracoPerto[3], 11)] }),
  },
  'Hiperextensão lombar': {
    poses: [
      { quadril: [98, 64], tronco: 62, longe: [1, -1], bracoPerto: [222, 42], pernaPerto: [135, 135, 45] },
      { quadril: [98, 64], tronco: -45, longe: [1, -1], bracoPerto: [115, -65], pernaPerto: [135, 135, 45] },
    ],
    cena: (j) => {
      const t = L(j).pernaPerto[2]
      return {
        atras: [...tubo([[88, 80], [80, 121]], 4, 'tEstrutura'), ...tubo([[t[0] - 2, t[1] + 6], [58, 121]], 4, 'tEstrutura'), ret(44, 117, 50, 5, 2, 'estrutura')],
        frente: [retGirado([99, 76], 20, 8, 4, 135, 'estofado'), circulo([t[0] - 4, t[1] - 4], 4, 'estofado'), retGirado([t[0] + 3, t[1] + 5], 14, 4, 2, 45, 'estrutura2')],
      }
    },
  },
  'Superman': {
    poses: [
      { quadril: [88, 112], tronco: 0, cabeca: 0, longe: [-1, -1], bracoPerto: [0, 0], pernaPerto: [180, 180, 180] },
      { quadril: [88, 112], tronco: -12, cabeca: -22, longe: [-1, -1], bracoPerto: [-14, -16], pernaPerto: [192, 190, 190] },
    ],
    cena: () => ({ atras: colchonete(30, 156) }),
  },
}
