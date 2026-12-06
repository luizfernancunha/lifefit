// Peito. Deitado no banco, a cabeça fica à esquerda; de lado, o boneco olha para a direita.
import { angulo, dist, linha, meio, ombroD, porAngulos, ret, retGirado, tubo } from './corpo'
import type { Forma, P, PoseLado } from './corpo'
import { anilha, bancoDeFrente, bancoDeclinado, bancoEncosto, bancoInclinado, bancoReto, cabo, colchonete, halter, pegador, polia } from './cenas'
import { emPeFrente, F, halteres, halteresFrente, L, sentadoFrente } from './comum'
import type { Movimento } from './movimento'

/* ---------- peças ---------- */

/** Suporte da barra do supino, na cabeceira do banco. */
export function suporteSupino(x: number, y: number): Forma[] {
  return [ret(x - 3, y - 4, 6, 122 - y + 4, 2, 'estrutura'), ret(x - 1, y - 8, 9, 4, 1.5, 'metal'), ret(x - 10, 118, 20, 4, 2, 'estrutura')]
}
/** Banco de lado com a pessoa deitada: pés no chão. */
export const deitado = (bracoPerto: PoseLado['bracoPerto'], bracoLonge?: PoseLado['bracoLonge']): PoseLado => ({
  quadril: [110, 89], tronco: 180, longe: [1, -1.5], bracoPerto, bracoLonge,
  pernaPerto: { alvo: [133, 117] }, pernaLonge: { alvo: [136, 117] },
})
/** Máquina de peito sentado: a coluna atrás, a alavanca vem de cima até a pegada. */
function maquinaDePeito(j: Parameters<typeof L>[0]): { atras: Forma[]; frente: Forma[] } {
  const x = L(j)
  const pivo: P = [60, 26]
  return {
    atras: [
      ret(40, 20, 14, 102, 3, 'estrutura'), ret(42, 60, 10, 40, 2, 'peso'), ret(34, 118, 28, 4, 2, 'estrutura'),
      ...tubo([pivo, x.bracoLonge[3]], 3, 'tEstrutura2'), ...bancoEncosto(56, 96, 56),
    ],
    frente: [...tubo([pivo, [x.bracoPerto[3][0] - 2, x.bracoPerto[3][1] - 6]], 3, 'tEstrutura2'), ...pegador(x.bracoPerto[3], 'barra')],
  }
}
/** Duas colunas de polia, de frente, com a roldana na altura `y`. */
function cabosDeFrente(y: number, pegada: 'estribo' | 'barra' = 'estribo') {
  return (j: Parameters<typeof F>[0]) => {
    const x = F(j)
    const pe = (lado: 1 | -1): P => [100 + lado * 52, y]
    return {
      atras: [...polia(158, y, -1), ...polia(42, y, 1)],
      frente: [...cabo(pe(1), x.bracoD[3]), ...cabo(pe(-1), x.bracoE[3]), ...pegador(x.bracoD[3], pegada), ...pegador(x.bracoE[3], pegada)],
    }
  }
}
/** Visto de cima: o banco embaixo do boneco (que depois gira para a cabeça ficar à esquerda). */
function bancoDeCima(inclinado: boolean): Forma[] {
  return [
    ret(80, 14, 40, 6, 3, 'estrutura'),
    ret(80, 88, 40, 6, 3, 'estrutura'),
    ret(89, 12, 22, 80, 7, 'estofado'),
    ...(inclinado ? [linha([[89, 58], [111, 58]], 1.4)] : []),
  ]
}
const deCima = { semChao: true, giro: { centro: [100, 69] as P, angulo: -90 } }

/* ---------- exercícios ---------- */

const supinoBarra: PoseLado[] = [
  deitado({ alvo: [91, 79], junta: [97, 97] }),
  deitado({ alvo: [87, 57], junta: [86, 73] }),
]
const supinoHalteres: PoseLado[] = [
  deitado({ alvo: [87, 86], junta: [88, 103] }),
  deitado({ alvo: [85, 57], junta: [85, 72] }),
]
const inclinado = (alvo: P, junta: P): PoseLado => ({
  quadril: [108, 90], tronco: -145, cabeca: -150, longe: [1, -1.5], bracoPerto: { alvo, junta },
  pernaPerto: { alvo: [137, 117] }, pernaLonge: { alvo: [140, 117] },
})
const declinado = (alvo: P, junta: P): PoseLado => ({
  quadril: [114, 88], tronco: 162, longe: [1, -1.5], bracoPerto: { alvo, junta },
  pernaPerto: { alvo: [143, 109] }, pernaLonge: { alvo: [145, 109] },
})
/** Flexão: corpo reto dos pés aos ombros, com `ang` graus de subida; as mãos ficam paradas em `mao`. */
function flexao(tornozelo: P, ang: number, mao: P, ponta = 100): PoseLado {
  const q: P = [tornozelo[0] + 49 * Math.cos((ang * Math.PI) / 180), tornozelo[1] - 49 * Math.sin((ang * Math.PI) / 180)]
  return {
    quadril: q, tronco: -ang, longe: [-1, -1], bracoPerto: { alvo: mao }, bracoLonge: { alvo: [mao[0] - 1, mao[1] - 1] },
    pernaPerto: [180 - ang, 180 - ang, ponta], pernaLonge: [180 - ang, 180 - ang, ponta],
  }
}
const sentadoNaMaquina = (alvo: P, junta: P): PoseLado => ({
  quadril: [66, 89], tronco: -96, longe: [1, -1], bracoPerto: { alvo, junta }, pernaPerto: { alvo: [96, 117] }, pernaLonge: { alvo: [99, 117] },
})

export const PEITO: Record<string, Movimento> = {
  'Supino reto com barra': {
    poses: supinoBarra,
    cena: (j) => ({ atras: [...suporteSupino(64, 66), ...bancoReto(46, 128), ...anilha(L(j).bracoPerto[3], 12)] }),
  },
  'Supino reto com halteres': {
    poses: supinoHalteres,
    cena: (j) => ({ atras: bancoReto(46, 128), ...halteres()(j) }),
  },
  'Supino inclinado com barra': {
    poses: [inclinado([96, 70], [102, 88]), inclinado([88, 45], [88, 61])],
    cena: (j) => ({ atras: [...suporteSupino(62, 44), ...bancoInclinado([108, 96], 35), ...anilha(L(j).bracoPerto[3], 12)] }),
  },
  'Supino inclinado com halteres': {
    poses: [inclinado([93, 74], [96, 92]), inclinado([88, 45], [88, 61])],
    cena: (j) => ({ atras: bancoInclinado([108, 96], 35), ...halteres()(j) }),
  },
  'Supino declinado': {
    poses: [declinado([95, 82], [100, 100]), declinado([91, 64], [91, 80])],
    cena: (j) => ({ atras: [...suporteSupino(76, 62), ...bancoDeclinado([126, 95], 18), ...anilha(L(j).bracoPerto[3], 12)] }),
  },
  'Crucifixo no banco': {
    vista: 'frente', ...deCima,
    poses: [
      { quadril: [100, 69], braco: porAngulos(ombroD([100, 69]), -6, 6), perna: [88, 90] },
      { quadril: [100, 69], braco: { junta: [107, 50], alvo: [103, 47] }, perna: [88, 90] },
    ],
    cena: (j) => ({ atras: bancoDeCima(false), ...halteresFrente(90)(j) }),
  },
  'Crucifixo inclinado com halteres': {
    vista: 'frente', ...deCima,
    poses: [
      { quadril: [100, 69], braco: porAngulos(ombroD([100, 69]), -14, -2), perna: [88, 90] },
      { quadril: [100, 69], braco: { junta: [107, 48], alvo: [103, 44] }, perna: [88, 90] },
    ],
    cena: (j) => ({ atras: bancoDeCima(true), ...halteresFrente(90)(j) }),
  },
  'Crucifixo no cabo': {
    vista: 'frente',
    poses: [emPeFrente(porAngulos(ombroD([100, 69]), 4, 6)), emPeFrente({ junta: [114, 50], alvo: [104, 52] })],
    cena: cabosDeFrente(47),
  },
  'Crossover': {
    vista: 'frente',
    poses: [emPeFrente(porAngulos(ombroD([100, 69]), -30, -38)), emPeFrente({ junta: [114, 58], alvo: [104, 72] })],
    cena: cabosDeFrente(26),
  },
  'Crossover baixo': {
    vista: 'frente',
    poses: [emPeFrente(porAngulos(ombroD([100, 69]), 38, 48)), emPeFrente({ junta: [113, 54], alvo: [104, 44] })],
    cena: cabosDeFrente(110),
  },
  'Peck deck': {
    vista: 'frente',
    poses: [sentadoFrente(porAngulos(ombroD([100, 91]), 2, -88)), sentadoFrente({ junta: [107, 66], alvo: [104, 50] })],
    cena: (j) => {
      const x = F(j)
      const almofada = (b: P[]) => retGirado(meio(b[1], b[2]), 7, dist(b[1], b[2]) + 6, 3.5, angulo(b[1], b[2]) + 90, 'estofado')
      return {
        atras: [ret(64, 26, 72, 8, 3, 'estrutura'), ret(96, 26, 8, 30, 2, 'estrutura'), ...bancoDeFrente(100, 93)],
        frente: [almofada(x.bracoE), almofada(x.bracoD)],
      }
    },
  },
  'Supino reto na máquina': {
    poses: [sentadoNaMaquina([84, 67], [64, 70]), sentadoNaMaquina([104, 66], [89, 67])],
    cena: maquinaDePeito,
  },
  'Supino inclinado na máquina': {
    poses: [sentadoNaMaquina([84, 64], [64, 68]), sentadoNaMaquina([99, 44], [86, 56])],
    cena: maquinaDePeito,
  },
  'Flexão de braço': {
    poses: [flexao([44, 117], 24, [112, 116]), flexao([44, 117], 8.6, [112, 116])],
    cena: () => ({ atras: colchonete(30, 132) }),
  },
  'Flexão diamante': {
    poses: [flexao([44, 117], 24, [106, 116]), flexao([44, 117], 9, [106, 116])],
    cena: () => ({ atras: colchonete(30, 132) }),
  },
  'Flexão inclinada': {
    poses: [flexao([44, 117], 35, [122, 99]), flexao([44, 117], 25, [122, 99])],
    cena: () => ({ atras: [ret(112, 101, 24, 7, 3.5, 'estofado'), ret(121, 108, 6, 11, 1, 'estrutura'), ret(114, 118, 20, 4, 2, 'estrutura')] }),
  },
  'Flexão declinada': {
    poses: [flexao([40, 81], -3.9, [114, 116], 95), flexao([40, 81], -17.3, [114, 116], 95)],
    cena: () => ({ atras: [ret(22, 84, 32, 38, 3, 'estrutura'), ret(25, 84, 26, 5, 2, 'estofado')] }),
  },
  'Pullover': {
    poses: [deitado([-88, -90]), deitado([-170, -172])],
    cena: (j) => ({ atras: bancoReto(46, 128), frente: halter(L(j).bracoPerto[3], L(j).bracoPerto[2], 'eixo') }),
  },
}
