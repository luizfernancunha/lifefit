// Bíceps e tríceps, quase todos de lado: é de lado que se vê o cotovelo dobrar.
import { ret, retGirado, rot90, soma, tubo, unit } from './corpo'
import type { Forma, Juntas, P, PoseLado } from './corpo'
import { anilha, bancoEncosto, bancoInclinado, bancoReto, barraCurta, cabo, halter, paralelas, pegador, polia } from './cenas'
import { emPe, halteres, L } from './comum'
import { deitado, suporteSupino } from './peito'
import type { Movimento } from './movimento'

/* ---------- peças ---------- */

/** A barra curta (de lado, só a ponta com a anilha) na mão de cá: na frente, para não sumir atrás da coxa. */
const barraNaMao = (j: Juntas) => ({ frente: barraCurta(L(j).bracoPerto[3]) })
/** Polia de lado: o cabo sai da roldana até a mão de cá, com o pegador. */
function caboAteAMao(x: number, y: number, lado: 1 | -1, tipo: 'barra' | 'corda', topo?: number) {
  const roldana: P = [x + lado * 6, y]
  return (j: Juntas) => {
    const mao = L(j).bracoPerto[3]
    return { atras: polia(x, y, lado, topo), frente: [...cabo(roldana, mao), ...pegador(mao, tipo, roldana)] }
  }
}
/** Banco Scott: o apoio inclinado embaixo do braço de cá (atrás do tronco, que cobre a ponta de cima). */
function apoioScott(j: Juntas): Forma[] {
  const x = L(j)
  const ombro = x.bracoPerto[0]
  const cotovelo = x.bracoPerto[1]
  const d = unit(ombro, cotovelo)
  const c = soma(soma(ombro, d, 13), rot90(d), 5.5)
  return [retGirado(c, 24, 7, 3.5, (Math.atan2(d[1], d[0]) * 180) / Math.PI, 'estofado')]
}
const baseScott = (): Forma[] => [
  ret(62, 96, 30, 7, 3.5, 'estofado'), ret(74, 103, 6, 16, 1, 'estrutura'), ...tubo([[92, 90], [94, 119]], 3.4, 'tEstrutura'), ret(58, 118, 52, 4, 2, 'estrutura'),
]

/* ---------- poses ---------- */

const rosca = (braco: number[], longe?: number[]): PoseLado => emPe({ bracoPerto: braco, bracoLonge: longe })
const scott = (antebraco: number): PoseLado => ({
  quadril: [82, 92], tronco: -85, longe: [1, -1], bracoPerto: [42, antebraco], pernaPerto: { alvo: [106, 118] }, pernaLonge: { alvo: [108, 117] },
})
const concentrada = (braco: number[]): PoseLado => ({
  quadril: [78, 92], tronco: -45, cabeca: -40, longe: [-1, -1], bracoPerto: braco, bracoLonge: [70, 10],
  pernaPerto: { alvo: [110, 118] }, pernaLonge: { alvo: [104, 118] },
})
const inclinada = (braco: number[]): PoseLado => ({
  quadril: [107, 90], tronco: -120, cabeca: -105, longe: [1, -1], bracoPerto: braco,
  pernaPerto: { alvo: [134, 118] }, pernaLonge: { alvo: [137, 117] },
})
const punho = (mao: number): PoseLado => ({
  quadril: [82, 92], tronco: -60, cabeca: -50, longe: [1, -1], bracoPerto: [80, 2, mao], pernaPerto: { alvo: [110, 118] }, pernaLonge: { alvo: [112, 117] },
})
const pulley = (antebraco: number): PoseLado => emPe({ tronco: -84, bracoPerto: [93, antebraco], pernaPerto: [86, 92, 0], pernaLonge: [96, 88, 0] })
const frances = (antebraco: number): PoseLado => ({
  quadril: [66, 91], tronco: -90, longe: [1, -1], bracoPerto: [-100, antebraco], pernaPerto: { alvo: [98, 118] }, pernaLonge: { alvo: [100, 117] },
})
const francesNoCabo = (antebraco: number): PoseLado => ({
  quadril: [96, 70], tronco: -60, cabeca: -45, longe: [-1, -0.5], bracoPerto: [-50, antebraco],
  pernaPerto: { alvo: [116, 118] }, pernaLonge: { alvo: [80, 118], ponta: 60 },
})
const coice = (antebraco: number): PoseLado => ({
  quadril: [64, 68.5], tronco: -8, longe: [0, -1], bracoPerto: [180, antebraco], bracoLonge: [92, 90], pernaPerto: [95, 95, 0], pernaLonge: [95, 180, 150],
})
const nobanco = (q: P): PoseLado => ({
  quadril: q, tronco: -86, longe: [1, -1], bracoPerto: { alvo: [82, 96], dobra: -1 }, pernaPerto: { alvo: [126, 117] }, pernaLonge: { alvo: [128, 116] },
})
const mergulho = (q: P): PoseLado => ({
  quadril: q, tronco: -80, cabeca: -82, longe: [1, -1], bracoPerto: { alvo: [100, 66], dobra: -1 }, pernaPerto: [100, 150, 160], pernaLonge: [102, 155, 165],
})
const naMaquina = (alvo: P): PoseLado => ({
  quadril: [80, 92], tronco: -90, longe: [1, -1], bracoPerto: { alvo }, pernaPerto: { alvo: [104, 118] }, pernaLonge: { alvo: [106, 117] },
})

export const BICEPS: Record<string, Movimento> = {
  'Rosca direta': { poses: [rosca([90, 90]), rosca([92, -60])], cena: barraNaMao },
  'Rosca direta com barra W': { poses: [rosca([90, 90]), rosca([92, -60])], cena: barraNaMao },
  'Rosca inversa': { poses: [rosca([90, 90]), rosca([93, -50])], cena: barraNaMao },
  'Rosca alternada': {
    poses: [rosca([90, 90], [90, 90]), rosca([95, -65], [90, 90])],
    cena: halteres('ponta'),
  },
  'Rosca martelo': {
    poses: [rosca([90, 90], [90, 90]), rosca([95, -65], [90, 90])],
    cena: halteres('martelo'),
  },
  'Rosca 21': {
    // Sete até a metade, sete da metade para cima e sete inteiras: aqui, um pedaço de cada.
    ciclico: true,
    duracao: 6400,
    parado: 0.125,
    poses: [rosca([90, 90]), rosca([91, 0]), rosca([90, 90]), rosca([91, 0]), rosca([92, -60]), rosca([91, 0]), rosca([92, -60]), rosca([90, 90])],
    cena: barraNaMao,
  },
  'Rosca scott': {
    poses: [scott(50), scott(-95)],
    cena: (j) => ({ atras: [...baseScott(), ...barraCurta(L(j).bracoPerto[3])], meio: apoioScott(j) }),
  },
  'Rosca na máquina': {
    poses: [scott(50), scott(-95)],
    cena: (j) => {
      const x = L(j)
      return {
        atras: [...baseScott(), ret(128, 26, 12, 96, 3, 'estrutura'), ret(130, 50, 8, 34, 2, 'peso')],
        meio: apoioScott(j),
        frente: [...tubo([x.bracoPerto[1], x.bracoPerto[3]], 3, 'tEstrutura2'), ...pegador(x.bracoPerto[3], 'barra')],
      }
    },
  },
  'Rosca concentrada': {
    poses: [concentrada([75, 92]), concentrada([75, -110])],
    cena: (j) => ({ atras: bancoReto(40, 92, 96), frente: halter(L(j).bracoPerto[3], L(j).bracoPerto[2], 'ponta') }),
  },
  'Rosca no cabo': {
    poses: [rosca([90, 90]), rosca([92, -60])],
    cena: caboAteAMao(154, 112, -1, 'barra'),
  },
  'Rosca martelo no cabo com corda': {
    poses: [rosca([90, 90]), rosca([93, -62])],
    cena: caboAteAMao(154, 112, -1, 'corda'),
  },
  'Rosca inclinada com halteres': {
    poses: [inclinada([92, 92]), inclinada([92, -75])],
    cena: (j) => ({ atras: bancoInclinado([104, 96], 60, 56), ...halteres('ponta')(j) }),
  },
  'Rosca punho': {
    poses: [punho(70), punho(-40)],
    cena: (j) => ({ atras: [...bancoReto(50, 100, 96), ...barraCurta(L(j).bracoPerto[3])] }),
  },
}

export const TRICEPS: Record<string, Movimento> = {
  'Tríceps pulley': { poses: [pulley(-40), pulley(85)], cena: caboAteAMao(156, 24, -1, 'barra', 14) },
  'Tríceps pulley inverso': { poses: [pulley(-45), pulley(85)], cena: caboAteAMao(156, 24, -1, 'barra', 14) },
  'Tríceps corda': { poses: [pulley(-40), pulley(88)], cena: caboAteAMao(156, 24, -1, 'corda', 14) },
  'Tríceps francês': {
    poses: [frances(110), frances(-100)],
    cena: (j) => ({ atras: bancoEncosto(56, 96, 34), frente: halter(L(j).bracoPerto[3], L(j).bracoPerto[2], 'eixo') }),
  },
  'Tríceps francês no cabo': {
    poses: [francesNoCabo(200), francesNoCabo(-50)],
    cena: caboAteAMao(34, 44, 1, 'corda', 14),
  },
  'Tríceps testa': {
    poses: [deitado([-100, 170]), deitado([-100, -100])],
    cena: (j) => ({ atras: [...bancoReto(46, 128), ...barraCurta(L(j).bracoPerto[3])] }),
  },
  'Tríceps testa com halteres': {
    poses: [deitado([-100, 170]), deitado([-100, -100])],
    cena: (j) => ({ atras: bancoReto(46, 128), ...halteres('martelo')(j) }),
  },
  'Tríceps coice': {
    poses: [coice(90), coice(180)],
    cena: (j) => ({ atras: bancoReto(28, 106), frente: halter(L(j).bracoPerto[3], L(j).bracoPerto[2], 'martelo') }),
  },
  'Tríceps banco': {
    poses: [nobanco([86, 89]), nobanco([88, 106])],
    cena: () => ({ atras: bancoReto(36, 84) }),
  },
  'Mergulho nas paralelas': {
    poses: [mergulho([98, 60]), mergulho([96, 76])],
    cena: () => ({ atras: paralelas(80, 124, 66) }),
  },
  'Tríceps na máquina': {
    poses: [naMaquina([90, 72]), naMaquina([86, 97])],
    cena: (j) => {
      const mao = L(j).bracoPerto[3]
      return {
        atras: [ret(40, 30, 10, 92, 3, 'estrutura'), ...bancoEncosto(56, 96, 50)],
        meio: tubo([[48, 66], mao], 3, 'tEstrutura2'),
        frente: pegador(mao, 'barra'),
      }
    },
  },
  'Supino fechado': {
    poses: [deitado({ alvo: [91, 79], junta: [97, 97] }), deitado({ alvo: [87, 57], junta: [86, 73] })],
    cena: (j) => ({ atras: [...suporteSupino(64, 66), ...bancoReto(46, 128), ...anilha(L(j).bracoPerto[3], 12)] }),
  },
}
