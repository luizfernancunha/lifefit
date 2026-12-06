// As peças em volta do boneco (bancos, barras, halteres, cabos e máquinas), na mesma escala dele e no estilo dos
// desenhos dos aparelhos: contorno em tudo, cor chapada, só as classes do Boneco.module.css.
import { angulo, circulo, curvaAberta, dist, elipse, linha, meio, poligono, pt, rad, ret, retGirado, soma, tubo, unit } from './corpo'
import type { Forma, P } from './corpo'

export const CHAO = 122

/* ---------- pesos na mão ---------- */

/**
 * Halter: de ponta (visto de lado, o disco), deitado (de frente), martelo (atravessado no antebraço),
 * no eixo do antebraço, ou girado como for dito (`giro`).
 */
export function halter(mao: P, punho: P, tipo: 'ponta' | 'deitado' | 'martelo' | 'eixo' | number = 'ponta'): Forma[] {
  const c = pt(mao, angulo(punho, mao), 0.5)
  if (tipo === 'ponta') {
    const pts = Array.from({ length: 6 }, (_, i) => pt(c, 60 * i + 30, 5.5))
    return [poligono(pts, 'peso'), circulo(c, 2.2, 'peso2', { strokeWidth: 1.2 })]
  }
  const giro = typeof tipo === 'number' ? tipo : tipo === 'deitado' ? 0 : tipo === 'eixo' ? angulo(punho, mao) : angulo(punho, mao) + 90
  return [
    retGirado(c, 10, 3.4, 1, giro, 'metal'),
    retGirado(pt(c, giro, 7.6), 5.4, 9.6, 1.5, giro, 'peso'),
    retGirado(pt(c, giro + 180, 7.6), 5.4, 9.6, 1.5, giro, 'peso'),
  ]
}
/** Barra vista de lado: a anilha (atrás do boneco) com o furo no meio. */
export function anilha(c: P, r = 13): Forma[] {
  return [
    circulo(c, r, 'peso'),
    circulo(c, r * 0.8, 'semFundo', { strokeWidth: 1.2 }),
    circulo(c, Math.max(2.4, r * 0.28), 'metal'),
  ]
}
/** Barra vista de frente: o ferro passando pelas mãos e as anilhas nas pontas. */
export function barraFrente(e: P, d: P, meiaLargura = 44, altura = 22): Forma[] {
  const c = meio(e, d)
  const u = unit(e, d)
  const ponta = (k: number) => soma(c, u, k)
  const g = angulo(e, d)
  return [
    ...tubo([ponta(-meiaLargura - 6), ponta(meiaLargura + 6)], 2.2, 'tMetal'),
    retGirado(ponta(-meiaLargura), 5, altura, 1.5, g, 'peso'),
    retGirado(ponta(-meiaLargura + 5), 4, altura * 0.75, 1.5, g, 'peso2'),
    retGirado(ponta(meiaLargura), 5, altura, 1.5, g, 'peso'),
    retGirado(ponta(meiaLargura - 5), 4, altura * 0.75, 1.5, g, 'peso2'),
  ]
}
/** Barra curta de lado (rosca, tríceps): só a ponta com uma anilha pequena. */
export function barraCurta(c: P): Forma[] {
  return anilha(c, 8)
}
export function kettlebell(mao: P): Forma[] {
  const corpoK: P = [mao[0], mao[1] + 9]
  return [
    ...tubo([[mao[0] - 4, mao[1] + 4], [mao[0] - 4, mao[1] - 1], [mao[0] + 4, mao[1] - 1], [mao[0] + 4, mao[1] + 4]], 2.4, 'tEstrutura'),
    circulo(corpoK, 7, 'estrutura'),
    elipse([corpoK[0] + 2.4, corpoK[1] + 1.4], 2.2, 3.4, 0, 'estrutura2'),
  ]
}
/** Anilha segurada com as duas mãos, vista de lado (de pé, de frente para quem segura). */
export function anilhaNaMao(mao: P, punho: P): Forma[] {
  return [retGirado(pt(mao, angulo(punho, mao), 1), 4.4, 24, 2, angulo(punho, mao), 'peso')]
}

/* ---------- cabos ---------- */

/** Coluna da polia, com a roldana na altura `y`. `lado` diz para onde a roldana fica virada. */
export function polia(x: number, y: number, lado: 1 | -1 = 1, topo = 22): Forma[] {
  return [
    ret(x - 5, topo, 10, CHAO - topo, 2, 'estrutura'),
    ret(x - 9, CHAO - 4, 18, 4, 2, 'estrutura'),
    ret(x - 8, topo - 3, 16, 5, 2, 'estrutura'),
    ret(x + (lado > 0 ? 2 : -8), y - 3.5, 6, 7, 1.5, 'estrutura2'),
    circulo([x + lado * 6, y], 3.6, 'metal'),
  ]
}
export function cabo(de: P, ate: P): Forma[] {
  return tubo([de, ate], 1, 'tMetal')
}
/** Pegadores na ponta do cabo. */
export function pegador(mao: P, tipo: 'barra' | 'corda' | 'triangulo' | 'estribo', de?: P): Forma[] {
  if (tipo === 'barra') return [circulo(mao, 3.2, 'metal')]
  if (tipo === 'estribo') return [circulo(mao, 3.6, 'semFundo', { strokeWidth: 2.4 }), circulo(mao, 3.6, 'semFundo tMetal', { strokeWidth: 1.2 })]
  if (tipo === 'triangulo') {
    const a = de ? angulo(mao, de) : -90
    return [poligono([pt(mao, a, 7), pt(mao, a + 90, 3.4), pt(mao, a - 90, 3.4)], 'metal')]
  }
  const a = de ? angulo(de, mao) : 90
  return [...tubo([pt(mao, a, -6), pt(mao, a, 3)], 2.6, 'tPeso2'), circulo(pt(mao, a, 3.4), 2.2, 'peso2')]
}

/* ---------- bancos ---------- */

/** Banco reto de lado, com o estofado em cima a `topo`. */
export function bancoReto(x1: number, x2: number, topo = 96): Forma[] {
  return [
    ret(x1 + 2, CHAO - 4, 16, 4, 2, 'estrutura'),
    ret(x2 - 18, CHAO - 4, 16, 4, 2, 'estrutura'),
    ret(x1 + 8, topo + 8, 5, CHAO - 3 - topo - 8, 1, 'estrutura'),
    ret(x2 - 13, topo + 8, 5, CHAO - 3 - topo - 8, 1, 'estrutura'),
    ret(x1 + 5, topo + 6, x2 - x1 - 10, 4, 1.5, 'estrutura'),
    ret(x1, topo, x2 - x1, 7, 3.5, 'estofado'),
  ]
}
/**
 * Banco com encosto inclinado, de lado: `dobra` é onde o assento encontra o encosto (em cima do estofado);
 * o encosto sobe para trás (esquerda) com `inclinacao` graus; o assento vai para a frente.
 */
export function bancoInclinado(dobra: P, inclinacao: number, encosto = 50, assento = 24): Forma[] {
  const d: P = [-Math.cos(rad(inclinacao)), -Math.sin(rad(inclinacao))]
  const dentro: P = [-Math.sin(rad(inclinacao)), Math.cos(rad(inclinacao))]
  const centro = soma(soma(dobra, d, encosto / 2), dentro, 3.5)
  const apoio = soma(dobra, d, encosto * 0.6)
  const atras = Math.min(dobra[0] - 14, apoio[0])
  return [
    ret(atras - 6, CHAO - 4, dobra[0] + assento - atras + 4, 4, 2, 'estrutura'),
    ret(dobra[0] - 2, dobra[1] + 6, 5, CHAO - 3 - dobra[1] - 6, 1, 'estrutura'),
    ...tubo([[apoio[0] + 2, apoio[1] + 4], [apoio[0] + 6, CHAO - 3]], 3, 'tEstrutura'),
    ret(dobra[0] + assento - 8, dobra[1] + 6, 5, CHAO - 3 - dobra[1] - 6, 1, 'estrutura'),
    retGirado(centro, encosto, 7, 3.5, inclinacao, 'estofado'),
    ret(dobra[0] - 3, dobra[1], assento + 3, 7, 3.5, 'estofado'),
  ]
}
/** Banco declinado: a cabeça fica mais baixa (esquerda), com o rolo para prender as pernas. */
export function bancoDeclinado(alto: P, inclinacao: number, comp = 64): Forma[] {
  const d: P = [-Math.cos(rad(inclinacao)), Math.sin(rad(inclinacao))]
  const dentro: P = [Math.sin(rad(inclinacao)), Math.cos(rad(inclinacao))]
  const centro = soma(soma(alto, d, comp / 2), dentro, 3.5)
  const baixo = soma(alto, d, comp)
  return [
    ret(baixo[0] - 4, CHAO - 4, alto[0] - baixo[0] + 24, 4, 2, 'estrutura'),
    // O pé do lado baixo só aparece se houver espaço até o chão.
    ...(CHAO - 3 - baixo[1] - 6 > 2 ? [ret(baixo[0] + 4, baixo[1] + 6, 5, CHAO - 3 - baixo[1] - 6, 1, 'estrutura')] : []),
    ret(alto[0] - 6, alto[1] + 6, 5, CHAO - 3 - alto[1] - 6, 1, 'estrutura'),
    ...tubo([[alto[0] - 2, alto[1] + 8], [alto[0] + 14, alto[1] + 14]], 3, 'tEstrutura'),
    circulo([alto[0] + 15, alto[1] + 12], 4.4, 'estofado'),
    retGirado(centro, comp, 7, 3.5, -inclinacao, 'estofado'),
  ]
}
/** Banco com encosto reto (sentado), de lado; o boneco senta virado para a direita. */
export function bancoEncosto(x: number, assento = 96, altura = 52): Forma[] {
  return [
    ret(x - 2, CHAO - 4, 16, 4, 2, 'estrutura'),
    ret(x + 34, CHAO - 4, 16, 4, 2, 'estrutura'),
    ret(x + 4, assento + 8, 5, CHAO - 3 - assento - 8, 1, 'estrutura'),
    ret(x + 39, assento + 8, 5, CHAO - 3 - assento - 8, 1, 'estrutura'),
    ret(x, assento + 6, 48, 4, 1.5, 'estrutura'),
    ret(x - 3, assento - altura, 8, altura + 4, 4, 'estofado'),
    ret(x, assento, 48, 7, 3.5, 'estofado'),
  ]
}
/** Banco visto de frente, com ou sem encosto. */
export function bancoDeFrente(cx: number, assento = 93, encosto = true): Forma[] {
  return [
    ...(encosto ? [ret(cx - 15, assento - 43, 30, 46, 6, 'estofado')] : []),
    ret(cx - 3, assento + 9, 6, CHAO - 3 - assento - 9, 1, 'estrutura'),
    ret(cx - 8, CHAO - 4, 16, 4, 2, 'estrutura'),
    ret(cx - 13, assento + 7, 26, 4, 1.5, 'estrutura'),
    ret(cx - 18, assento, 36, 8, 4, 'estofado'),
  ]
}
/** Caixa ou banco baixo de subir (step), de lado. */
export function caixote(x1: number, x2: number, topo: number): Forma[] {
  return [ret(x1, topo, x2 - x1, CHAO - topo, 3, 'estrutura'), ret(x1 + 3, topo, x2 - x1 - 6, 5, 2, 'estofado')]
}
export function colchonete(x1: number, x2: number): Forma[] {
  return [ret(x1, CHAO - 3, x2 - x1, 4, 2, 'estofado')]
}

/* ---------- estruturas ---------- */

/** Rack de agachamento de lado: as colunas atrás, com o apoio na altura `y`. */
export function rack(x: number, y: number, topo = 18): Forma[] {
  return [
    ret(x - 4, topo, 8, CHAO - topo, 2, 'estrutura'),
    ret(x - 24, topo, 8, CHAO - topo, 2, 'estrutura2'),
    ret(x - 28, CHAO - 4, 36, 4, 2, 'estrutura'),
    ret(x - 24, topo - 2, 28, 5, 2, 'estrutura'),
    ret(x + 2, y, 8, 4, 1.5, 'metal'),
  ]
}
/** Smith de lado: o trilho por onde a barra corre, atrás do boneco. */
export function smith(x: number, topo = 16): Forma[] {
  return [
    ret(x - 18, topo, 8, CHAO - topo, 2, 'estrutura2'),
    ret(x - 3, topo, 6, CHAO - topo, 2, 'metal'),
    ret(x - 22, CHAO - 4, 30, 4, 2, 'estrutura'),
    ret(x - 20, topo - 3, 26, 5, 2, 'estrutura'),
  ]
}
/** Barra fixa vista de lado (a ponta da barra, presa na trave) ou de frente (a barra inteira). */
export function barraFixaLado(c: P): Forma[] {
  return [ret(c[0] - 30, c[1] - 6, 6, CHAO - c[1] + 6, 2, 'estrutura'), ...tubo([[c[0] - 28, c[1] - 4], [c[0], c[1] - 4], c], 3, 'tEstrutura'), circulo(c, 3.4, 'metal')]
}
export function barraFixaFrente(cx: number, y: number, meia = 34): Forma[] {
  return [
    ret(cx - meia - 6, y - 6, 6, CHAO - y + 6, 2, 'estrutura'),
    ret(cx + meia, y - 6, 6, CHAO - y + 6, 2, 'estrutura'),
    ...tubo([[cx - meia - 2, y], [cx + meia + 2, y]], 3, 'tMetal'),
  ]
}
/** Paralelas de lado: a barra na altura `y`. */
export function paralelas(x1: number, x2: number, y: number): Forma[] {
  return [
    ret(x1, y, 6, CHAO - y, 2, 'estrutura'),
    ret(x2 - 6, y, 6, CHAO - y, 2, 'estrutura'),
    ret(x1 - 4, CHAO - 4, x2 - x1 + 8, 4, 2, 'estrutura'),
    ...tubo([[x1 - 4, y], [x2 + 4, y]], 3.4, 'tMetal'),
  ]
}

/* ---------- setas e enfeites ---------- */

/** Cronômetro (HIIT): o desenho diz que é por tempo. */
export function cronometro(c: P): Forma[] {
  return [
    ret(c[0] - 2.5, c[1] - 13, 5, 4, 1, 'metal'),
    circulo(c, 10, 'superficie'),
    linha([c, pt(c, -60, 6.5)], 2),
    circulo(c, 1.4, 'estrutura'),
  ]
}
export function agua(x1: number, x2: number, y: number): Forma[] {
  const ondas: P[] = []
  for (let x = x1; x <= x2; x += 4) ondas.push([x, y + (Math.round((x - x1) / 4) % 2 ? 1.6 : -1.6)])
  return [ret(x1, y, x2 - x1, CHAO - y + 6, 0, 'agua semTraco'), linha(ondas, 1.6, 'tAgua')]
}
export { curvaAberta, dist }
