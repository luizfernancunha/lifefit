// Ombros. Quase todos de frente: é de frente que se vê o braço subir para o lado ou acima da cabeça.
import { ombroD, porAngulos, ret, tubo } from './corpo'
import type { Cena, Juntas, P, PoseFrente } from './corpo'
import { anilhaNaMao, bancoDeFrente, barraFrente, cabo, pegador, polia } from './cenas'
import { emPe, emPeFrente, F, halteres, halteresFrente, L, sentadoFrente } from './comum'
import type { TipoDeHalter } from './comum'
import type { Movimento } from './movimento'
import { idaEVolta } from './movimento'

const SENTADO: P = [100, 91]

/** A barra de frente, presa nas duas mãos. */
const barra = (j: Juntas) => {
  const x = F(j)
  return barraFrente(x.bracoE[3], x.bracoD[3])
}
/** Banco de frente, com ou sem encosto, e mais o que vier na cena. */
const noBanco = (encosto: boolean, resto: (j: Juntas, u: number) => Cena) => (j: Juntas, u: number): Cena => {
  const r = resto(j, u)
  return { ...r, atras: [...bancoDeFrente(100, 93, encosto), ...(r.atras ?? [])] }
}
const pesos = (tipo: TipoDeHalter) => (j: Juntas) => halteresFrente(tipo)(j)

/** Curvado para a frente (visto de frente, o tronco encurta e a cabeça desce). */
const curvadoEmPe = (braco: PoseFrente['braco']): PoseFrente => emPeFrente(braco, { curvado: 1, perna: [84, 94] })
const curvadoSentado = (braco: PoseFrente['braco']): PoseFrente => sentadoFrente(braco, { curvado: 1 })

export const OMBROS: Record<string, Movimento> = {
  'Desenvolvimento com barra': {
    vista: 'frente',
    poses: [sentadoFrente({ alvo: [123, 60] }), sentadoFrente({ alvo: [118, 35] })],
    cena: noBanco(true, (j) => ({ frente: barra(j) })),
  },
  'Desenvolvimento com halteres': {
    vista: 'frente',
    poses: [sentadoFrente([10, -82]), sentadoFrente([-72, -84])],
    cena: noBanco(true, pesos('deitado')),
  },
  'Desenvolvimento Arnold': {
    vista: 'frente',
    poses: [
      sentadoFrente({ junta: [110, 80], alvo: [108, 65.5] }),
      sentadoFrente(porAngulos(ombroD(SENTADO), -72, -84)),
    ],
    // Começa com as palmas viradas para o rosto (o halter de ponta) e gira no caminho até a palma ir para a frente.
    cena: noBanco(true, (j, u) => pesos(idaEVolta(u) < 0.5 ? 'ponta' : 'deitado')(j)),
  },
  'Desenvolvimento militar': {
    vista: 'frente',
    poses: [emPeFrente({ alvo: [123, 38] }), emPeFrente({ alvo: [118, 13] })],
    cena: (j) => ({ frente: barra(j) }),
  },
  'Desenvolvimento na máquina': {
    vista: 'frente',
    poses: [sentadoFrente({ alvo: [123, 60] }), sentadoFrente({ alvo: [119, 36] })],
    cena: (j) => {
      const x = F(j)
      const d = x.bracoD[3]
      const e = x.bracoE[3]
      return {
        atras: [ret(62, 12, 7, 110, 2, 'estrutura'), ret(131, 12, 7, 110, 2, 'estrutura'), ret(60, 9, 80, 6, 2, 'estrutura'), ...bancoDeFrente(100, 93, true)],
        frente: [...tubo([[66, e[1]], e], 3.4, 'tEstrutura2'), ...tubo([[134, d[1]], d], 3.4, 'tEstrutura2'), ...pegador(e, 'barra'), ...pegador(d, 'barra')],
      }
    },
  },
  'Elevação lateral': {
    vista: 'frente',
    poses: [emPeFrente([80, 85]), emPeFrente([-5, 5])],
    cena: pesos('ponta'),
  },
  'Elevação lateral sentado': {
    vista: 'frente',
    poses: [sentadoFrente([80, 85]), sentadoFrente([-5, 5])],
    cena: noBanco(false, pesos('ponta')),
  },
  'Elevação lateral no cabo': {
    vista: 'frente',
    poses: [
      emPeFrente([96, 98], { bracoE: { alvo: [65, 64] } }),
      emPeFrente([-4, 2], { bracoE: { alvo: [65, 64] } }),
    ],
    cena: (j) => {
      const d = F(j).bracoD[3]
      return { atras: polia(58, 112, 1), frente: [...cabo([64, 112], d), ...pegador(d, 'estribo')] }
    },
  },
  'Elevação frontal': {
    poses: [emPe({ bracoPerto: [88, 88] }), emPe({ bracoPerto: [0, -2] })],
    cena: halteres('ponta'),
  },
  'Elevação frontal com anilha': {
    poses: [emPe({ bracoPerto: [88, 88] }), emPe({ bracoPerto: [-14, -16] })],
    cena: (j) => ({ frente: anilhaNaMao(L(j).bracoPerto[3], L(j).bracoPerto[2]) }),
  },
  'Elevação posterior': {
    vista: 'frente',
    poses: [curvadoEmPe([84, 88]), curvadoEmPe([-4, 4])],
    cena: pesos('ponta'),
  },
  'Crucifixo inverso': {
    vista: 'frente',
    poses: [curvadoSentado([84, 88]), curvadoSentado([-4, 4])],
    cena: noBanco(false, pesos('ponta')),
  },
  'Crucifixo inverso na máquina': {
    vista: 'frente',
    poses: [
      sentadoFrente({ junta: [116, 67], alvo: [106, 69] }),
      sentadoFrente(porAngulos(ombroD(SENTADO), -2, 0)),
    ],
    cena: (j) => {
      const x = F(j)
      const d = x.bracoD[3]
      const e = x.bracoE[3]
      return {
        atras: [ret(96, 8, 8, 114, 2, 'estrutura'), ret(80, 6, 40, 6, 2, 'estrutura'), ...bancoDeFrente(100, 93, false)],
        sobre: [ret(89, 60, 22, 30, 6, 'estofado')],
        frente: [...tubo([[86, 9], [e[0], e[1] - 8], e], 3, 'tEstrutura2'), ...tubo([[114, 9], [d[0], d[1] - 8], d], 3, 'tEstrutura2'),
          ...pegador(e, 'barra'), ...pegador(d, 'barra')],
      }
    },
  },
  'Remada alta': {
    vista: 'frente',
    poses: [emPeFrente({ junta: [110, 61], alvo: [108, 76] }), emPeFrente({ junta: [127, 37], alvo: [113, 43] })],
    cena: (j) => ({ frente: barra(j) }),
  },
  'Encolhimento de ombros': {
    vista: 'frente',
    poses: [emPeFrente([88, 90], { encolher: 0 }), emPeFrente([88, 90], { encolher: 5 })],
    cena: pesos('ponta'),
  },
}

