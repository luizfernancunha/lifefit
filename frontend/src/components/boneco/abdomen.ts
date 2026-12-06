// Abdômen. Deitado de costas, a cabeça fica à esquerda (e as pernas à direita); de bruços, a cabeça vai à direita.
import { circulo, porAngulos, ret, retGirado, rot90, soma, tubo } from './corpo'
import type { Forma, P, PoseFrente, PoseLado } from './corpo'
import { anilha, barraFixaLado, cabo, colchonete, cronometro, pegador, polia } from './cenas'
import { F, L, noTronco, ombroLado } from './comum'
import type { Movimento } from './movimento'

/* ---------- peças ---------- */

const tapete = () => ({ atras: colchonete(30, 150) })
/** Um ponto ao longo do tronco que sai do quadril `q` no ângulo `t`: `s` para cima, `o` para a frente. */
function noEixo(q: P, t: number, s: number, o: number): P {
  const u: P = [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)]
  return soma(soma(q, u, s), rot90(u), o)
}
/** Roda abdominal no chão, presa nas mãos. */
function roda(mao: P): Forma[] {
  return [circulo([mao[0], mao[1] + 1], 8, 'peso'), circulo([mao[0], mao[1] + 1], 2.6, 'metal'), ...tubo([[mao[0] - 1, mao[1] - 2], [mao[0] + 1, mao[1] + 2]], 2, 'tMetal')]
}

/* ---------- poses ---------- */

/** Deitado de costas no colchonete, joelhos dobrados e pés no chão. */
const deCostas = (tronco: number, bracos: number[], extra: Partial<PoseLado> = {}): PoseLado => ({
  quadril: [100, 113], tronco, longe: [1, -1], bracoPerto: bracos, pernaPerto: { alvo: [126, 117] }, pernaLonge: { alvo: [128, 117] }, ...extra,
})
/** Perna deitada em ângulos, com o pé um pouco esticado. */
const perna = (coxa: number, canela: number): number[] => [coxa, canela, canela - 70]
/** Prancha alta: mãos embaixo dos ombros, corpo reto dos pés aos ombros. */
const PRANCHA_ALTA = { quadril: [87.8, 95.1] as P, tronco: -26.6 }
const OMBRO_PRANCHA = ombroLado(PRANCHA_ALTA.quadril, PRANCHA_ALTA.tronco)
const pranchaAlta = (pernaPerto: PoseLado['pernaPerto'], pernaLonge: PoseLado['pernaLonge'], bracoPerto?: PoseLado['bracoPerto']): PoseLado => ({
  ...PRANCHA_ALTA, cabeca: -15, longe: [-1, -1],
  bracoPerto: bracoPerto ?? porAngulos(OMBRO_PRANCHA, 90, 90), bracoLonge: { alvo: [111, 115] },
  pernaPerto, pernaLonge,
})
const atras: PoseLado['pernaPerto'] = { alvo: [44, 117], ponta: 100 }
const frente: PoseLado['pernaPerto'] = { alvo: [86, 114], ponta: 40 }
const naPolia = (t: number): PoseLado => ({
  quadril: [100, 92], tronco: t, longe: [-1, -1], bracoPerto: { alvo: noEixo([100, 92], t, 31, 7), dobra: -1 },
  pernaPerto: [90, 180, 180], pernaLonge: [90, 180, 180],
})
const crunch = (t: number): PoseLado => ({
  quadril: [80, 92], tronco: t, longe: [1, -1], bracoPerto: [t + 150, t + 10], pernaPerto: { alvo: [104, 118] }, pernaLonge: { alvo: [106, 117] },
})
const rodaPose = (q: P, tronco: number, cabeca: number, coxa: number, mao: P): PoseLado => ({
  quadril: q, tronco, cabeca, longe: [-1, -1], bracoPerto: { alvo: mao }, bracoLonge: { alvo: [mao[0] - 1, mao[1] - 1] },
  pernaPerto: [coxa, 180, 180], pernaLonge: [coxa, 180, 180],
})
const russo = (lado: 1 | -1): PoseFrente => ({
  quadril: [100, 106], coxa: 12, perna: [-70, 76],
  braco: { alvo: [100 + lado * 14, 100] }, bracoE: { alvo: [100 + lado * 12, 101] },
})
const penduradoNaBarra = (pernas: number[]): PoseLado => ({
  quadril: [100, 66], tronco: -90, longe: [1, -1], bracoPerto: [-90, -90], pernaPerto: pernas,
})

export const ABDOMEN: Record<string, Movimento> = {
  'Abdominal supra': {
    poses: [deCostas(180, [220, 122]), deCostas(210, [250, 152])],
    cena: tapete,
  },
  'Abdominal infra': {
    poses: [
      deCostas(180, [0, 0], { pernaPerto: perna(-45, 20), pernaLonge: perna(-45, 20) }),
      deCostas(180, [0, 0], { quadril: [100, 110], pernaPerto: perna(-120, -30), pernaLonge: perna(-120, -30) }),
    ],
    cena: tapete,
  },
  'Abdominal oblíquo': {
    poses: [
      deCostas(180, [220, 122], { pernaPerto: { alvo: [116, 93] } }),
      deCostas(212, [300, 150], { pernaPerto: { alvo: [116, 93] } }),
    ],
    cena: tapete,
  },
  'Abdominal bicicleta': {
    ciclico: true,
    duracao: 1800,
    poses: [
      deCostas(204, [225, 125], { pernaPerto: perna(-110, 0), pernaLonge: perna(-12, -12) }),
      deCostas(204, [225, 125], { pernaPerto: perna(-12, -12), pernaLonge: perna(-110, 0) }),
    ],
    cena: tapete,
  },
  'Abdominal remador': {
    poses: [
      deCostas(180, [182, 182], { pernaPerto: perna(0, 0), pernaLonge: perna(0, 0) }),
      deCostas(240, [350, 350], { pernaPerto: perna(-60, 40), pernaLonge: perna(-60, 40) }),
    ],
    cena: tapete,
  },
  'Abdominal canivete': {
    poses: [
      deCostas(180, [180, 180], { pernaPerto: perna(0, 0), pernaLonge: perna(0, 0) }),
      deCostas(232, [320, 320], { pernaPerto: perna(-52, -52), pernaLonge: perna(-52, -52) }),
    ],
    cena: tapete,
  },
  'Elevação de pernas': {
    poses: [
      deCostas(180, [0, 0], { pernaPerto: [-5, -5, -90], pernaLonge: [-5, -5, -90] }),
      deCostas(180, [0, 0], { pernaPerto: [-88, -88, -175], pernaLonge: [-88, -88, -175] }),
    ],
    cena: tapete,
  },
  'Dead bug': {
    ciclico: true,
    duracao: 2600,
    // De lado: o braço de cá e a perna de lá esticam juntos, depois trocam. O braço em pé fica em 270 para girar por cima.
    poses: [
      deCostas(180, [190, 190], { bracoLonge: [270, 270], pernaPerto: perna(-90, 0), pernaLonge: perna(-10, -10) }),
      deCostas(180, [270, 270], { bracoLonge: [190, 190], pernaPerto: perna(-10, -10), pernaLonge: perna(-90, 0) }),
    ],
    cena: tapete,
  },
  'Prancha': {
    poses: [{
      quadril: [83.7, 104.7], tronco: -13.3, cabeca: -8, longe: [-1, -1], bracoPerto: [92, 0, 0], bracoLonge: [92, 0, 0],
      pernaPerto: [166.7, 166.7, 100], pernaLonge: [166.7, 166.7, 100],
    }],
    cena: () => ({ atras: [...colchonete(26, 140), ...cronometro([128, 74])] }),
  },
  'Prancha lateral': {
    vista: 'frente',
    // De frente, em pé, e o desenho todo deitado em volta dos pés: o antebraço de baixo fica no chão.
    giro: { centro: [100, 119], angulo: 71 },
    poses: [{ quadril: [100, 69], braco: [0, -90], bracoE: [180, 180], perna: [90, 90] }],
  },
  'Prancha com toque no ombro': {
    poses: [
      pranchaAlta(atras, { alvo: [46, 117], ponta: 100 }),
      pranchaAlta(atras, { alvo: [46, 117], ponta: 100 }, { junta: [118, 100], alvo: [106, 91] }),
    ],
    cena: () => ({ atras: colchonete(26, 140) }),
  },
  'Mountain climber': {
    ciclico: true,
    duracao: 1400,
    poses: [pranchaAlta(frente, atras), pranchaAlta(atras, frente)],
    cena: () => ({ atras: colchonete(26, 140) }),
  },
  'Russian twist': {
    vista: 'frente',
    pernasNaFrente: true,
    ciclico: true,
    duracao: 1800,
    poses: [russo(1), russo(-1)],
    cena: (j) => {
      const x = F(j)
      return { atras: colchonete(56, 144), frente: anilha([(x.bracoD[3][0] + x.bracoE[3][0]) / 2, (x.bracoD[3][1] + x.bracoE[3][1]) / 2 + 2], 7) }
    },
  },
  'Crunch na máquina': {
    poses: [crunch(-95), crunch(-60)],
    cena: (j) => {
      const x = L(j)
      return {
        atras: [ret(46, 18, 10, 104, 3, 'estrutura'), ret(48, 44, 6, 36, 2, 'peso'), ret(62, 96, 34, 7, 3.5, 'estofado'), ret(76, 103, 6, 16, 1, 'estrutura'), ret(42, 118, 70, 4, 2, 'estrutura')],
        sobre: [retGirado(noTronco(x, 0.75, 7), 7, 16, 3.5, Math.atan2(x.pescoco[1] - x.quadril[1], x.pescoco[0] - x.quadril[0]) * (180 / Math.PI) + 90, 'estofado')],
        frente: [...tubo([[51, 30], x.bracoPerto[3]], 2.6, 'tEstrutura2'), ...pegador(x.bracoPerto[3], 'barra')],
      }
    },
  },
  'Abdominal na polia': {
    poses: [naPolia(-75), naPolia(10)],
    cena: (j) => {
      const mao = L(j).bracoPerto[3]
      const roldana: P = [150, 18]
      return { atras: [...colchonete(60, 128), ...polia(156, 18, -1, 12)], frente: [...cabo(roldana, mao), ...pegador(mao, 'corda', roldana)] }
    },
  },
  'Elevação de pernas na barra': {
    poses: [penduradoNaBarra([90, 90, 10]), penduradoNaBarra([0, 0, -90])],
    cena: () => ({ atras: barraFixaLado([100, 6]) }),
  },
  'Roda abdominal': {
    poses: [rodaPose([84, 92], -35, -20, 90, [108, 110]), rodaPose([106.7, 106.4], -8, -4, 155, [162, 110])],
    cena: (j) => ({ atras: colchonete(56, 176), frente: roda(L(j).bracoPerto[3]) }),
  },
}
