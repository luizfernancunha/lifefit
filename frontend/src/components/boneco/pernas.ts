// Pernas.
import { angulo, circulo, ret, retGirado, rot90, soma, tubo, unit } from './corpo'
import type { Forma, Juntas, P, PoseFrente, PoseLado } from './corpo'
import { anilha, bancoDeFrente, bancoReto, cabo, caixote, colchonete, kettlebell, polia, rack, smith } from './cenas'
import { F, halteres, L, noTronco } from './comum'
import type { Movimento } from './movimento'

/* ---------- peças ---------- */

/** A barra nas costas (agachamento, bom dia), com a anilha atrás do boneco. */
const barraNasCostas = (j: Juntas) => anilha(noTronco(L(j), 0.9, -7.5), 13)
/** Rolo de máquina encostado na canela: `lado` 1 = atrás da perna, -1 = na frente. Com a alavanca até o joelho. */
function rolo(j: Juntas, lado: 1 | -1): { meio: Forma[]; frente: Forma[] } {
  const x = L(j)
  const joelho = x.pernaPerto[1]
  const tornozelo = x.pernaPerto[2]
  const d = unit(joelho, tornozelo)
  const c = soma(soma(tornozelo, d, -3), rot90(d), 5.5 * lado)
  return { meio: tubo([joelho, c], 3, 'tEstrutura2'), frente: [circulo(c, 4.5, 'estofado'), circulo(joelho, 2.4, 'metal')] }
}
/** Cadeira de lado (extensora, flexora sentada): assento, encosto e base. */
function cadeira(): Forma[] {
  return [ret(58, 46, 8, 54, 4, 'estofado'), ret(64, 96, 42, 7, 3.5, 'estofado'), ret(82, 103, 6, 16, 1, 'estrutura'), ret(52, 118, 66, 4, 2, 'estrutura')]
}
/** Leg press 45: trilho, encosto, assento e o carrinho com a placa sob os pés. */
function legPress(j: Juntas): { atras: Forma[] } {
  const x = L(j)
  const t = x.pernaPerto[2]
  const d = unit(t, x.pernaPerto[3])
  const placa = soma(soma(t, d, 4), rot90(d), 5.2)
  const carro = soma(placa, rot90(d), 9)
  return {
    atras: [
      ret(24, 117, 140, 5, 2, 'estrutura'),
      ...tubo([[78, 120], [156, 42]], 5, 'tEstrutura2'),
      ...tubo([[150, 48], [150, 120]], 4, 'tEstrutura'),
      ...anilha(carro, 10),
      retGirado(placa, 28, 5, 2, 45, 'estrutura'),
      retGirado([50, 100], 46, 7, 3.5, 30, 'estofado'),
      retGirado([72, 108], 24, 7, 3.5, -8, 'estofado'),
      ...tubo([[64, 112], [60, 120]], 4, 'tEstrutura'),
    ],
  }
}

/* ---------- poses ---------- */

const agachamento = (q: P, tronco: number, cabeca: number, bracos: number[]): PoseLado => ({
  quadril: q, tronco, cabeca, bracoPerto: bracos, pernaPerto: { alvo: [100, 118] },
})
const afundo = (q: P): PoseLado => ({
  quadril: q, tronco: -90, longe: [-1, -0.5], bracoPerto: [90, 90], pernaPerto: { alvo: [118, 118] }, pernaLonge: { alvo: [80, 118], ponta: 70 },
})
const afundoBarra = (q: P): PoseLado => ({ ...afundo(q), bracoPerto: [120, -60] })
const bulgaro = (q: P): PoseLado => ({
  quadril: q, tronco: -84, longe: [-1, -0.5], bracoPerto: [92, 90], pernaPerto: { alvo: [120, 118] }, pernaLonge: { alvo: [70, 92], ponta: 175 },
})
const legPressPose = (alvo: P, ponta = -135, longe?: PoseLado['pernaLonge']): PoseLado => ({
  quadril: [70, 100], tronco: -150, cabeca: -140, longe: [1, -1], bracoPerto: { alvo: [82, 106] },
  pernaPerto: { alvo, ponta }, pernaLonge: longe ?? { alvo: [alvo[0] + 1, alvo[1] - 1], ponta },
})
const hack = (q: P): PoseLado => ({
  quadril: q, tronco: -110, longe: [1, -1], bracoPerto: [50, -90], pernaPerto: { alvo: [110, 112], ponta: -15 },
})
const sentadoNaCadeira = (perna: number[]): PoseLado => ({
  quadril: [80, 92], tronco: -100, longe: [1, -1], bracoPerto: { alvo: [86, 100] }, pernaPerto: perna,
})
const mesaFlexora = (perna: number[]): PoseLado => ({
  quadril: [82, 85], tronco: -4, cabeca: -10, longe: [-1, -1], bracoPerto: { alvo: [128, 98] }, pernaPerto: perna,
})
const terra = (q: P, tronco: number, cabeca: number, alvo: P): PoseLado => ({
  quadril: q, tronco, cabeca, longe: [0, -1], bracoPerto: { alvo }, pernaPerto: { alvo: [100, 118] },
})
const ponte = (q: P, tronco: number, bracos: number[]): PoseLado => ({
  quadril: q, tronco, longe: [1, -1], bracoPerto: bracos, pernaPerto: { alvo: [126, 117] }, pernaLonge: { alvo: [128, 117] },
})
const sumo = (y: number): PoseFrente => ({ quadril: [100, y], braco: { alvo: [103, y + 8] }, perna: { alvo: [122, 118] } })
const abdutora = (junta: P, alvo: P): PoseFrente => ({ quadril: [100, 91], braco: { alvo: [118, 93] }, perna: { junta, alvo } })
const quatroApoios = (perna: number[]): PoseLado => ({
  quadril: [78, 94], tronco: -15.6, cabeca: -5, longe: [-1, -1], bracoPerto: [90, 90, 0], pernaPerto: perna, pernaLonge: [90, 180, 180],
})

/** Almofadas da cadeira abdutora e adutora: por fora (abdução) ou por dentro (adução) dos joelhos. */
function almofadasDosJoelhos(fora: boolean) {
  return (j: Juntas) => {
    const x = F(j)
    const lado = fora ? 6.5 : -6.5
    return {
      atras: bancoDeFrente(100, 93, true),
      frente: [
        retGirado(soma(x.pernaD[1], [lado, 1]), 6, 16, 3, 0, 'estofado'),
        retGirado(soma(x.pernaE[1], [-lado, 1]), 6, 16, 3, 0, 'estofado'),
      ],
    }
  }
}

export const PERNAS: Record<string, Movimento> = {
  'Agachamento livre': {
    poses: [agachamento([98, 69], -88, -88, [122, -58]), agachamento([82, 92], -50, -70, [160, -20])],
    cena: (j) => ({ atras: [...rack(66, 48), ...barraNasCostas(j)] }),
  },
  'Agachamento no Smith': {
    poses: [agachamento([98, 69], -88, -88, [122, -58]), agachamento([84, 92], -56, -72, [154, -26])],
    cena: (j) => ({ atras: [...smith(92), ...barraNasCostas(j)] }),
  },
  'Agachamento frontal': {
    poses: [agachamento([99, 69], -88, -88, [2, 192]), agachamento([86, 92], -68, -80, [22, 212])],
    cena: (j) => ({ atras: [...rack(64, 46), ...anilha(noTronco(L(j), 0.86, 7), 13)] }),
  },
  'Agachamento goblet': {
    poses: [agachamento([99, 69], -88, -88, [77, -78]), agachamento([86, 92], -62, -78, [103, -52])],
    cena: (j) => ({ frente: kettlebell(L(j).bracoPerto[3]) }),
  },
  'Agachamento sumô': {
    vista: 'frente',
    poses: [sumo(70), sumo(90)],
    cena: (j) => {
      const x = F(j)
      const m: P = [(x.bracoD[3][0] + x.bracoE[3][0]) / 2, (x.bracoD[3][1] + x.bracoE[3][1]) / 2]
      return { frente: kettlebell(m) }
    },
  },
  'Agachamento búlgaro': {
    poses: [bulgaro([98, 74]), bulgaro([96, 92])],
    cena: (j) => ({ atras: bancoReto(28, 76, 96), ...halteres('deitado')(j) }),
  },
  'Leg press': {
    poses: [legPressPose([90, 80]), legPressPose([104, 66])],
    cena: legPress,
  },
  'Leg press 45° unilateral': {
    poses: [legPressPose([90, 80], -135, { alvo: [96, 117] }), legPressPose([104, 66], -135, { alvo: [96, 117] })],
    cena: legPress,
  },
  'Panturrilha no leg press': {
    poses: [legPressPose([103, 66], -150), legPressPose([103, 66], -95)],
    cena: legPress,
  },
  'Hack squat': {
    poses: [hack([92, 66]), hack([100, 88.6])],
    cena: (j) => {
      const x = L(j)
      const u = unit(x.quadril, x.pescoco)
      const encosto = soma(soma(x.quadril, u, 14), rot90(u), -9.5)
      return {
        atras: [...tubo([[114, 121], [74, 12]], 5, 'tEstrutura2'), retGirado(encosto, 44, 7, 3.5, angulo(x.quadril, x.pescoco), 'estofado'),
          retGirado([114, 117], 26, 5, 2, -15, 'estrutura'), ret(60, 117, 70, 5, 2, 'estrutura')],
        sobre: [retGirado(soma(x.ombro, rot90(u), -1), 10, 14, 4, angulo(x.quadril, x.pescoco), 'estofado')],
      }
    },
  },
  'Afundo': {
    poses: [afundo([99, 74]), afundo([99, 94])],
    cena: halteres('deitado'),
  },
  'Afundo no Smith': {
    poses: [afundoBarra([99, 74]), afundoBarra([99, 94])],
    cena: (j) => ({ atras: [...smith(92), ...barraNasCostas(j)] }),
  },
  'Passada': {
    poses: [
      { quadril: [94, 69], tronco: -90, longe: [-1, -0.5], bracoPerto: [90, 90], pernaPerto: { alvo: [96, 118] }, pernaLonge: { alvo: [93, 118], ponta: 0 } },
      { quadril: [108, 92], tronco: -90, longe: [-1, -0.5], bracoPerto: [90, 90], pernaPerto: { alvo: [128, 118] }, pernaLonge: { alvo: [90, 118], ponta: 70 } },
    ],
    cena: halteres('deitado'),
  },
  'Subida no banco': {
    poses: [
      { quadril: [96, 70], tronco: -85, longe: [-1, -0.5], bracoPerto: [80, 70], pernaPerto: { alvo: [112, 88] }, pernaLonge: { alvo: [86, 118] } },
      { quadril: [110, 40], tronco: -88, longe: [-1, -0.5], bracoPerto: [95, 85], pernaPerto: { alvo: [112, 88] }, pernaLonge: { alvo: [104, 88] } },
    ],
    cena: () => ({ atras: caixote(100, 134, 92) }),
  },
  'Cadeira extensora': {
    poses: [sentadoNaCadeira([2, 88, 0]), sentadoNaCadeira([2, -4, -80])],
    cena: (j) => ({ atras: cadeira(), ...rolo(j, -1) }),
  },
  'Cadeira flexora': {
    poses: [sentadoNaCadeira([2, 0, -85]), sentadoNaCadeira([2, 118, 20])],
    cena: (j) => {
      const joelho = L(j).pernaPerto[1]
      return { atras: cadeira(), ...rolo(j, 1), sobre: [ret(joelho[0] - 12, joelho[1] - 12, 14, 6, 3, 'estofado')] }
    },
  },
  'Mesa flexora': {
    poses: [mesaFlexora([181, 181, 100]), mesaFlexora([181, 288, 180])],
    cena: (j) => ({
      atras: [ret(58, 92, 84, 7, 3.5, 'estofado'), ret(66, 99, 6, 20, 1, 'estrutura'), ret(124, 99, 6, 20, 1, 'estrutura'), ret(56, 118, 80, 4, 2, 'estrutura')],
      ...rolo(j, 1),
    }),
  },
  'Flexora em pé': {
    poses: [
      { quadril: [96, 70], tronco: -80, longe: [-1, -0.5], bracoPerto: { alvo: [120, 62] }, pernaPerto: [92, 90, 0], pernaLonge: [92, 90, 0] },
      { quadril: [96, 70], tronco: -80, longe: [-1, -0.5], bracoPerto: { alvo: [120, 62] }, pernaPerto: [86, 205, 115], pernaLonge: [92, 90, 0] },
    ],
    cena: (j) => ({ atras: [ret(124, 30, 10, 92, 3, 'estrutura'), ret(110, 70, 7, 22, 3.5, 'estofado'), ret(112, 60, 16, 4, 2, 'metal')], ...rolo(j, 1) }),
  },
  'Stiff': {
    poses: [terra([100, 69], -90, -90, [101, 76]), terra([82, 72], -10, -18, [104, 98])],
    cena: (j) => ({ atras: anilha(L(j).bracoPerto[3], 12) }),
  },
  'Bom dia': {
    poses: [agachamento([99, 69], -88, -88, [122, -58]), agachamento([82, 72], -10, -20, [200, 20])],
    cena: (j) => ({ atras: [...rack(64, 46), ...barraNasCostas(j)] }),
  },
  'Elevação pélvica': {
    poses: [ponte([98, 108], 219, [30, 5]), ponte([101, 90], 180, [5, -30])],
    cena: (j) => ({
      atras: [ret(52, 96, 30, 7, 3.5, 'estofado'), ret(64, 103, 6, 16, 1, 'estrutura'), ret(56, 118, 22, 4, 2, 'estrutura'), ...anilha(noTronco(L(j), 0.03, 8), 13)],
    }),
  },
  'Elevação pélvica na máquina': {
    poses: [ponte([98, 108], 219, [30, 5]), ponte([101, 90], 180, [5, -30])],
    cena: (j) => {
      const almofada = noTronco(L(j), 0.03, 9)
      return {
        atras: [ret(52, 94, 30, 9, 4, 'estofado'), ret(62, 103, 10, 16, 1, 'estrutura'), ret(40, 118, 110, 4, 2, 'estrutura'),
          ret(146, 40, 10, 82, 3, 'estrutura'), ret(110, 115, 34, 4, 2, 'estrutura2')],
        frente: [...tubo([[150, 60], almofada], 3, 'tEstrutura2'), retGirado(almofada, 22, 7, 3.5, angulo(L(j).quadril, L(j).pescoco), 'estofado')],
      }
    },
  },
  'Panturrilha em pé': {
    poses: [
      { quadril: [104.75, 65.4], tronco: -90, bracoPerto: [60, -80], pernaPerto: [90, 90, -25] },
      { quadril: [105.9, 56.9], tronco: -90, bracoPerto: [60, -80], pernaPerto: [90, 90, 40] },
    ],
    cena: (j) => {
      const o = L(j).ombro
      return {
        atras: [ret(74, 14, 12, 108, 3, 'estrutura'), ret(76, 40, 8, 40, 2, 'peso'), ...tubo([[86, o[1] - 6], [o[0] - 4, o[1] - 6]], 4, 'tEstrutura2'),
          ret(104, 114, 26, 8, 2, 'estrutura2'), ret(66, 118, 70, 4, 2, 'estrutura')],
        sobre: [ret(o[0] - 8, o[1] - 9, 16, 7, 3.5, 'estofado')],
      }
    },
  },
  'Panturrilha sentado': {
    poses: [
      { quadril: [84, 92], tronco: -88, longe: [1, -1], bracoPerto: { alvo: [104, 84] }, pernaPerto: { alvo: [108.5, 117.7], ponta: -20 } },
      { quadril: [84, 92], tronco: -88, longe: [1, -1], bracoPerto: { alvo: [104, 82] }, pernaPerto: { alvo: [109.4, 110.4], ponta: 35 } },
    ],
    cena: (j) => {
      const joelho = L(j).pernaPerto[1]
      return {
        atras: [ret(64, 99, 36, 7, 3.5, 'estofado'), ret(78, 106, 6, 13, 1, 'estrutura'), ret(106, 115, 22, 7, 2, 'estrutura2'), ret(58, 118, 76, 4, 2, 'estrutura')],
        frente: [ret(joelho[0] - 10, joelho[1] - 11, 18, 7, 3.5, 'estofado'), ...tubo([[joelho[0] + 8, joelho[1] - 7], [124, joelho[1] - 7], [124, 115]], 3, 'tEstrutura')],
      }
    },
  },
  'Cadeira abdutora': {
    vista: 'frente',
    poses: [abdutora([109, 94], [110, 117]), abdutora([121, 92], [117, 116])],
    cena: almofadasDosJoelhos(true),
  },
  'Cadeira adutora': {
    vista: 'frente',
    poses: [abdutora([122, 92], [118, 116]), abdutora([111, 94], [111, 117])],
    cena: almofadasDosJoelhos(false),
  },
  'Glúteo na polia': {
    poses: [
      { quadril: [96, 70], tronco: -78, longe: [-1, -0.5], bracoPerto: { alvo: [129, 62] }, pernaPerto: [88, 92, 0], pernaLonge: { alvo: [98, 118] } },
      { quadril: [96, 70], tronco: -78, longe: [-1, -0.5], bracoPerto: { alvo: [129, 62] }, pernaPerto: [124, 120, 30], pernaLonge: { alvo: [98, 118] } },
    ],
    cena: (j) => ({ atras: polia(136, 114, -1), frente: [...cabo([130, 114], L(j).pernaPerto[2]), circulo(L(j).pernaPerto[2], 2.6, 'metal')] }),
  },
  'Glúteo quatro apoios': {
    poses: [quatroApoios([90, 180, 180]), quatroApoios([185, 265, 180])],
    cena: () => ({ atras: colchonete(28, 140) }),
  },
}
