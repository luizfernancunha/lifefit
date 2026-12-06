// Gerado a partir dos desenhos aprovados pelo dono em 24/11/2026. Cada desenho cabe em 200 × 140, com o chão em y = 122.
// Para um aparelho novo: desenhe no mesmo estilo (contorno em tudo, cor chapada, classes abaixo) e acrescente aqui
// e no mapa APARELHOS do ExercicioDataLoader.
import type { ReactElement } from 'react'
import s from './Aparelho.module.css'

const DESENHOS: Record<string, ReactElement> = {
  'halteres': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="50" y="97" width="40" height="10" rx="2" className={s.metal} />
      <path d="M58,98.5 l4,7 M62,98.5 l-4,7 M63,98.5 l4,7 M67,98.5 l-4,7 M68,98.5 l4,7 M72,98.5 l-4,7 M73,98.5 l4,7 M77,98.5 l-4,7 M78,98.5 l4,7 M82,98.5 l-4,7" strokeWidth="0.8" fill="none" />
      <rect x="46" y="94" width="4" height="16" rx="1" className={s.metal} />
      <rect x="90" y="94" width="4" height="16" rx="1" className={s.metal} />
      <rect x="20" y="82" width="26" height="40" rx="3" className={s.peso} />
      <path d="M20,102 H46 V119 Q46,122 43,122 H23 Q20,122 20,119 Z" className={s.peso2} />
      <rect x="94" y="82" width="26" height="40" rx="3" className={s.peso} />
      <path d="M94,102 H120 V119 Q120,122 117,122 H97 Q94,122 94,119 Z" className={s.peso2} />
      <rect x="16" y="95" width="4" height="14" rx="1" className={s.metal} />
      <rect x="120" y="95" width="4" height="14" rx="1" className={s.metal} />
      <rect x="155" y="50" width="10" height="42" rx="2" className={s.metal} />
      <path d="M156.5,58 l7,4 M156.5,62 l7,-4 M156.5,63 l7,4 M156.5,67 l7,-4 M156.5,68 l7,4 M156.5,72 l7,-4 M156.5,73 l7,4 M156.5,77 l7,-4 M156.5,78 l7,4 M156.5,82 l7,-4" strokeWidth="0.8" fill="none" />
      <rect x="152" y="46" width="16" height="4" rx="1" className={s.metal} />
      <rect x="152" y="92" width="16" height="4" rx="1" className={s.metal} />
      <rect x="140" y="96" width="40" height="26" rx="3" className={s.estrutura} />
      <path d="M160,96 H177 Q180,96 180,99 V119 Q180,122 177,122 H160 Z" className={s.estrutura2} />
      <rect x="140" y="20" width="40" height="26" rx="3" className={s.estrutura} />
      <path d="M160,20 H177 Q180,20 180,23 V43 Q180,46 177,46 H160 Z" className={s.estrutura2} />
      <rect x="153" y="16" width="14" height="4" rx="1" className={s.metal} />
      </g>
    </>
  ),
  'kettlebell': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M128,98 V86 Q128,72 140,72 Q152,72 152,86 V98" fill="none" strokeWidth="9.4" />
      <path d="M128,98 V86 Q128,72 140,72 Q152,72 152,86 V98" fill="none" className={s.tEstrutura} strokeWidth="6" />
      <path d="M128.7,122 A18,18 0 1 1 151.3,122 Z" className={s.estrutura} />
      <circle cx="140" cy="110" r="6" className={s.estrutura2} strokeWidth="1.2" />
      <path d="M64,86 V64 Q64,46 80,46 Q96,46 96,64 V86" fill="none" strokeWidth="11.4" />
      <path d="M64,86 V64 Q64,46 80,46 Q96,46 96,64 V86" fill="none" className={s.tPeso} strokeWidth="8" />
      <path d="M65.6,122 A28,28 0 1 1 94.4,122 Z" className={s.peso} />
      <circle cx="80" cy="100" r="9" className={s.peso2} strokeWidth="1.2" />
      </g>
    </>
  ),
  'anilha': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="152" cy="96" r="26" className={s.peso} />
      <circle cx="152" cy="96" r="21.84" fill="none" strokeWidth="1.2" />
      <circle cx="152" cy="80.92" r="3.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="165.06" cy="103.54" r="3.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="138.94" cy="103.54" r="3.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="152" cy="96" r="8.84" className={s.metal} />
      <circle cx="152" cy="96" r="5.2" className={s.metal} />
      <circle cx="152" cy="96" r="1.6" className={s.estrutura} stroke="none" />
      <circle cx="82" cy="76" r="46" className={s.peso} />
      <circle cx="82" cy="76" r="38.64" fill="none" strokeWidth="1.2" />
      <circle cx="82" cy="49.32" r="6.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="105.11" cy="89.34" r="6.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="58.89" cy="89.34" r="6.9" className={s.peso2} strokeWidth="1.2" />
      <circle cx="82" cy="76" r="15.64" className={s.metal} />
      <circle cx="82" cy="76" r="9.2" className={s.metal} />
      <circle cx="82" cy="76" r="1.6" className={s.estrutura} stroke="none" />
      </g>
    </>
  ),
  'barra': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="85" width="164" height="6" rx="2" className={s.metal} />
      <path d="M60,86 l3,4 M63,86 l-3,4 M64,86 l3,4 M67,86 l-3,4 M68,86 l3,4 M71,86 l-3,4 M72,86 l3,4 M75,86 l-3,4 M76,86 l3,4 M79,86 l-3,4 M122,86 l3,4 M125,86 l-3,4 M126,86 l3,4 M129,86 l-3,4 M130,86 l3,4 M133,86 l-3,4 M134,86 l3,4 M137,86 l-3,4 M138,86 l3,4 M141,86 l-3,4" fill="none" strokeWidth="0.7" />
      <rect x="6" y="83" width="38" height="10" rx="2" className={s.metal} />
      <rect x="156" y="83" width="38" height="10" rx="2" className={s.metal} />
      <rect x="44" y="79" width="5" height="18" rx="1.5" className={s.metal} />
      <rect x="151" y="79" width="5" height="18" rx="1.5" className={s.metal} />
      <rect x="34" y="54" width="8" height="68" rx="2.5" className={s.peso} />
      <rect x="36.4" y="67.6" width="3.2" height="40.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="26" y="54" width="8" height="68" rx="2.5" className={s.peso} />
      <rect x="28.4" y="67.6" width="3.2" height="40.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="19" y="64" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="21.1" y="73.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="158" y="54" width="8" height="68" rx="2.5" className={s.peso} />
      <rect x="160.4" y="67.6" width="3.2" height="40.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="166" y="54" width="8" height="68" rx="2.5" className={s.peso} />
      <rect x="168.4" y="67.6" width="3.2" height="40.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="174" y="64" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="176.1" y="73.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="14" y="80" width="5" height="16" rx="1.5" className={s.estrutura} />
      <rect x="181" y="80" width="5" height="16" rx="1.5" className={s.estrutura} />
      </g>
    </>
  ),
  'barra-w': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="8" y="94" width="36" height="8" rx="2" className={s.metal} />
      <rect x="156" y="94" width="36" height="8" rx="2" className={s.metal} />
      <path d="M44,98 H62 L70,90 L80,104 L90,92 H110 L120,104 L130,90 L138,98 H156" fill="none" strokeWidth="7.4" />
      <path d="M44,98 H62 L70,90 L80,104 L90,92 H110 L120,104 L130,90 L138,98 H156" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="42" y="90" width="4" height="16" rx="1.5" className={s.metal} />
      <rect x="154" y="90" width="4" height="16" rx="1.5" className={s.metal} />
      <rect x="28" y="74" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="30.1" y="83.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="21" y="74" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="23.1" y="83.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="165" y="74" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="167.1" y="83.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="172" y="74" width="7" height="48" rx="2.5" className={s.peso} />
      <rect x="174.1" y="83.6" width="2.8" height="28.8" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="16" y="92" width="5" height="12" rx="1.5" className={s.estrutura} />
      <rect x="179" y="92" width="5" height="12" rx="1.5" className={s.estrutura} />
      </g>
    </>
  ),
  'rack': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="24" y="115" width="42" height="7" rx="3" className={s.estrutura} />
      <rect x="134" y="115" width="42" height="7" rx="3" className={s.estrutura} />
      <rect x="40" y="14" width="10" height="102" rx="2" className={s.estrutura} />
      <circle cx="45" cy="30" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="45" cy="40" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="45" cy="70" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="45" cy="80" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="45" cy="100" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="45" cy="108" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <rect x="150" y="14" width="10" height="102" rx="2" className={s.estrutura} />
      <circle cx="155" cy="30" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="155" cy="40" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="155" cy="70" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="155" cy="80" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="155" cy="100" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <circle cx="155" cy="108" r="1.8" className={s.estrutura2} strokeWidth="1" />
      <rect x="34" y="8" width="132" height="8" rx="3" className={s.estrutura} />
      <rect x="30" y="90" width="140" height="5" rx="1.5" className={s.estrutura2} />
      <rect x="37" y="51" width="16" height="7" rx="1.5" className={s.estrutura2} />
      <rect x="147" y="51" width="16" height="7" rx="1.5" className={s.estrutura2} />
      <rect x="14" y="45" width="172" height="6" rx="2" className={s.metal} />
      <rect x="4" y="43" width="34" height="10" rx="2" className={s.metal} />
      <rect x="162" y="43" width="34" height="10" rx="2" className={s.metal} />
      <rect x="36" y="40" width="4" height="16" rx="1.5" className={s.metal} />
      <rect x="160" y="40" width="4" height="16" rx="1.5" className={s.metal} />
      <rect x="22" y="18" width="7" height="60" rx="2.5" className={s.peso} />
      <rect x="24.1" y="30" width="2.8" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="29" y="18" width="7" height="60" rx="2.5" className={s.peso} />
      <rect x="31.1" y="30" width="2.8" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="164" y="18" width="7" height="60" rx="2.5" className={s.peso} />
      <rect x="166.1" y="30" width="2.8" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="171" y="18" width="7" height="60" rx="2.5" className={s.peso} />
      <rect x="173.1" y="30" width="2.8" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="17" y="41" width="5" height="14" rx="1.5" className={s.estrutura} />
      <rect x="178" y="41" width="5" height="14" rx="1.5" className={s.estrutura} />
      </g>
    </>
  ),
  'smith': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="6" y="114" width="188" height="8" rx="3" className={s.estrutura} />
      <rect x="8" y="10" width="9" height="106" rx="2" className={s.estrutura} />
      <rect x="183" y="10" width="9" height="106" rx="2" className={s.estrutura} />
      <rect x="4" y="4" width="192" height="8" rx="3" className={s.estrutura} />
      <rect x="52" y="12" width="4" height="103" rx="0" className={s.metal} strokeWidth="1.2" />
      <rect x="144" y="12" width="4" height="103" rx="0" className={s.metal} strokeWidth="1.2" />
      <rect x="47" y="96" width="14" height="6" rx="1.5" className={s.estrutura2} />
      <rect x="139" y="96" width="14" height="6" rx="1.5" className={s.estrutura2} />
      <rect x="20" y="52" width="160" height="6" rx="2" className={s.metal} />
      <rect x="45" y="46" width="18" height="18" rx="3" className={s.estrutura2} />
      <rect x="137" y="46" width="18" height="18" rx="3" className={s.estrutura2} />
      <rect x="60" y="60" width="8" height="4" rx="1" className={s.metal} />
      <rect x="132" y="60" width="8" height="4" rx="1" className={s.metal} />
      <rect x="18" y="51" width="26" height="8" rx="2" className={s.metal} />
      <rect x="156" y="51" width="26" height="8" rx="2" className={s.metal} />
      <rect x="30" y="27" width="7" height="56" rx="2.5" className={s.peso} />
      <rect x="32.1" y="38.2" width="2.8" height="33.6" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="37" y="27" width="7" height="56" rx="2.5" className={s.peso} />
      <rect x="39.1" y="38.2" width="2.8" height="33.6" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="156" y="27" width="7" height="56" rx="2.5" className={s.peso} />
      <rect x="158.1" y="38.2" width="2.8" height="33.6" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="163" y="27" width="7" height="56" rx="2.5" className={s.peso} />
      <rect x="165.1" y="38.2" width="2.8" height="33.6" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="25" y="49" width="5" height="12" rx="1.5" className={s.estrutura} />
      <rect x="170" y="49" width="5" height="12" rx="1.5" className={s.estrutura} />
      </g>
    </>
  ),
  'supino': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="112" y="114" width="74" height="8" rx="3" className={s.estrutura} />
      <rect x="0" y="-3" width="49" height="6" rx="3" className={s.estrutura2} transform="translate(150,74) rotate(55)" />
      <rect x="150" y="90" width="34" height="5" rx="2" className={s.estrutura2} />
      <rect x="140" y="18" width="10" height="98" rx="2" className={s.estrutura} />
      <rect x="138" y="14" width="14" height="5" rx="2" className={s.estrutura} />
      <g className={s.estrutura2} strokeWidth="1">
      <circle cx="145" cy="60" r="1.8" />
      <circle cx="145" cy="70" r="1.8" />
      <circle cx="145" cy="88" r="1.8" />
      <circle cx="145" cy="98" r="1.8" />
      <circle cx="145" cy="108" r="1.8" />
      </g>
      <rect x="120" y="76" width="20" height="5" rx="1.5" className={s.metal} />
      <rect x="124" y="26" width="4" height="16" rx="2" className={s.estrutura2} />
      <rect x="124" y="38" width="16" height="5" rx="1.5" className={s.estrutura2} />
      <rect x="16" y="115" width="32" height="7" rx="3" className={s.estrutura} />
      <rect x="28" y="90" width="8" height="26" rx="2" className={s.estrutura} />
      <rect x="112" y="90" width="8" height="25" rx="2" className={s.estrutura} />
      <rect x="24" y="85" width="100" height="6" rx="2" className={s.estrutura} />
      <rect x="18" y="74" width="110" height="11" rx="5" className={s.estofado} />
      <line x1="26" y1="79.5" x2="120" y2="79.5" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="133" cy="33" r="21" className={s.peso} />
      <circle cx="133" cy="33" r="18" fill="none" strokeWidth="1.2" />
      <circle cx="133" cy="20.5" r="3.2" className={s.peso2} strokeWidth="1.2" />
      <circle cx="122.2" cy="39.3" r="3.2" className={s.peso2} strokeWidth="1.2" />
      <circle cx="143.8" cy="39.3" r="3.2" className={s.peso2} strokeWidth="1.2" />
      <circle cx="133" cy="33" r="7.5" className={s.metal} />
      <circle cx="133" cy="33" r="4.5" className={s.metal} />
      <circle cx="133" cy="33" r="1.6" className={s.estrutura} stroke="none" />
      </g>
    </>
  ),
  'banco': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="115" width="40" height="7" rx="3" className={s.estrutura} />
      <rect x="142" y="115" width="40" height="7" rx="3" className={s.estrutura} />
      <rect x="34" y="90" width="8" height="26" rx="2" className={s.estrutura} />
      <rect x="158" y="90" width="8" height="26" rx="2" className={s.estrutura} />
      <path d="M168,92 L184,104" fill="none" strokeWidth="7.4" />
      <path d="M168,92 L184,104" fill="none" className={s.tEstrutura} strokeWidth="4" />
      <circle cx="178" cy="116" r="5" className={s.metal} />
      <circle cx="178" cy="116" r="1.8" className={s.estrutura} strokeWidth="1" />
      <rect x="28" y="86" width="144" height="6" rx="2" className={s.estrutura} />
      <path d="M104,86 L112,80 L118,84 L126,78 L132,82" fill="none" strokeWidth="6.4" />
      <path d="M104,86 L112,80 L118,84 L126,78 L132,82" fill="none" className={s.tEstrutura2} strokeWidth="3" />
      <rect x="36" y="82" width="36" height="4" rx="1" className={s.estrutura2} />
      <rect x="76" y="82" width="92" height="4" rx="1" className={s.estrutura2} />
      <rect x="26" y="71" width="46" height="11" rx="5.5" className={s.estofado} />
      <line x1="31" y1="76.5" x2="67" y2="76.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="74" y="71" width="100" height="11" rx="5.5" className={s.estofado} />
      <line x1="79" y1="76.5" x2="169" y2="76.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
    </>
  ),
  'hip-thrust': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="108" y="115" width="78" height="7" rx="3" className={s.estrutura} />
      <rect x="116" y="90" width="8" height="26" rx="2" className={s.estrutura} />
      <rect x="170" y="90" width="8" height="26" rx="2" className={s.estrutura} />
      <rect x="110" y="86" width="72" height="6" rx="2" className={s.estrutura} />
      <rect x="104" y="74" width="82" height="12" rx="6" className={s.estofado} />
      <line x1="109" y1="80" x2="181" y2="80" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <circle cx="62" cy="93" r="29" className={s.peso} />
      <circle cx="62" cy="93" r="24.36" fill="none" strokeWidth="1.2" />
      <circle cx="62" cy="76.18" r="4.35" className={s.peso2} strokeWidth="1.2" />
      <circle cx="76.57" cy="101.41" r="4.35" className={s.peso2} strokeWidth="1.2" />
      <circle cx="47.43" cy="101.41" r="4.35" className={s.peso2} strokeWidth="1.2" />
      <circle cx="62" cy="93" r="9.86" className={s.metal} />
      <circle cx="62" cy="93" r="5.8" className={s.metal} />
      <circle cx="62" cy="93" r="1.6" className={s.estrutura} stroke="none" />
      <circle cx="62" cy="93" r="7.5" className={s.estofado} />
      <circle cx="62" cy="93" r="3" className={s.metal} strokeWidth="1" />
      </g>
    </>
  ),
  'legpress': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <rect x="158" y="16" width="10" height="96" rx="3" className={s.estrutura} />
      <rect x="0" y="-3" width="56" height="6" rx="3" className={s.estrutura2} transform="translate(128,111) rotate(-60)" />
      <g transform="translate(70,110) rotate(-45)">
      <rect x="0" y="-5" width="136" height="10" rx="3" className={s.estrutura} />
      <line x1="6" y1="0" x2="130" y2="0" strokeWidth="1" />
      <rect x="24" y="-10" width="8" height="5" rx="1" className={s.estrutura2} />
      <rect x="50" y="-20" width="40" height="15" rx="3" className={s.estrutura2} />
      <circle cx="57" cy="-5" r="3" className={s.metal} />
      <circle cx="83" cy="-5" r="3" className={s.metal} />
      <rect x="43" y="-52" width="8" height="50" rx="2" className={s.estrutura} />
      <rect x="40" y="-50" width="4" height="46" rx="1" className={s.metal} />
      <rect x="40" y="-8" width="11" height="4" rx="1" className={s.estrutura} />
      </g>
      <circle cx="125" cy="37" r="19" className={s.peso2} />
      <circle cx="122" cy="40" r="19" className={s.peso} />
      <circle cx="122" cy="40" r="15.5" fill="none" strokeWidth="1.2" />
      <circle cx="122" cy="40" r="7" className={s.metal} />
      <circle cx="122" cy="40" r="4" className={s.metal} />
      <circle cx="122" cy="40" r="1.6" className={s.estrutura} stroke="none" />
      <rect x="27" y="82" width="7" height="30" rx="2" className={s.estrutura} />
      <rect x="48" y="98" width="8" height="14" rx="2" className={s.estrutura} />
      <circle cx="30.5" cy="96" r="3.5" className={s.metal} />
      <g transform="translate(44,100) rotate(-10)">
      <rect x="0" y="-11" width="32" height="11" rx="5" className={s.estofado} />
      <line x1="5" y1="-5.5" x2="27" y2="-5.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <g transform="translate(44,100) rotate(-125)">
      <rect x="0" y="0" width="48" height="12" rx="5.5" className={s.estofado} />
      <line x1="6" y1="6" x2="42" y2="6" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <rect x="66" y="82" width="4" height="22" rx="1" className={s.metal} />
      <rect x="61" y="76" width="14" height="8" rx="4" className={s.estrutura} />
      </g>
    </>
  ),
  'hack': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="16" y="111" width="170" height="8" rx="3" className={s.estrutura} />
      <g transform="translate(82,48) rotate(124)">
      <rect x="0" y="-3" width="70" height="6" rx="3" className={s.estrutura2} />
      </g>
      <rect x="80" y="16" width="10" height="96" rx="3" className={s.estrutura} />
      <g transform="translate(140,111) rotate(-120)">
      <rect x="0" y="-5" width="112" height="10" rx="3" className={s.estrutura} />
      <line x1="6" y1="0" x2="106" y2="0" strokeWidth="1" />
      <circle cx="52" cy="-6" r="17" className={s.peso} />
      <circle cx="52" cy="-6" r="14.28" fill="none" strokeWidth="1.2" />
      <circle cx="52" cy="-15.86" r="2.55" className={s.peso2} strokeWidth="1.2" />
      <circle cx="60.54" cy="-1.07" r="2.55" className={s.peso2} strokeWidth="1.2" />
      <circle cx="43.46" cy="-1.07" r="2.55" className={s.peso2} strokeWidth="1.2" />
      <circle cx="52" cy="-6" r="5.78" className={s.metal} />
      <circle cx="52" cy="-6" r="3.4" className={s.metal} />
      <circle cx="52" cy="-6" r="1.6" className={s.estrutura} stroke="none" />
      <rect x="28" y="4" width="56" height="14" rx="3" className={s.estrutura2} />
      <circle cx="34" cy="5" r="3" className={s.metal} />
      <circle cx="78" cy="5" r="3" className={s.metal} />
      <rect x="30" y="18" width="46" height="11" rx="5.5" className={s.estofado} />
      <line x1="35" y1="23.5" x2="71" y2="23.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="78" y="16" width="12" height="22" rx="5" className={s.estofado} />
      <rect x="68" y="34" width="16" height="6" rx="3" className={s.estrutura} />
      </g>
      <g transform="translate(126,106) rotate(-15)">
      <rect x="4" y="0" width="46" height="4" rx="1" className={s.estrutura2} />
      <rect x="0" y="-6" width="54" height="6" rx="1.5" className={s.metal} />
      </g>
      </g>
    </>
  ),
  'extensora': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <rect x="16" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="55" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="12" y="8" width="54" height="8" rx="3" className={s.estrutura} />
      <rect x="36" y="50" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="24" y="55" width="30" height="8" rx="2" className={s.estrutura2} />
      <rect x="25" y="63" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="65.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="68" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="73" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="78" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="83" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="88" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="93" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="98" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="103" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="39" cy="85.5" r="4.5" className={s.estrutura} />
      <circle cx="39" cy="85.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="100" y="84" width="8" height="28" rx="2" className={s.estrutura} />
      <rect x="80" y="80" width="64" height="5" rx="1.5" className={s.estrutura2} />
      <g transform="translate(84,78) rotate(-100)">
      <rect x="0" y="0" width="50" height="12" rx="6" className={s.estofado} />
      <line x1="5" y1="6" x2="45" y2="6" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <rect x="82" y="70" width="60" height="11" rx="5.5" className={s.estofado} />
      <line x1="87" y1="75.5" x2="137" y2="75.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="118" y="84" width="4" height="14" rx="1" className={s.metal} />
      <rect x="112" y="96" width="16" height="7" rx="3.5" className={s.estrutura} />
      <rect x="146" y="74" width="8" height="28" rx="2" className={s.metal} />
      <circle cx="150" cy="74" r="9" className={s.estrutura2} />
      <circle cx="150" cy="74" r="4" className={s.metal} />
      <circle cx="150" cy="67" r="1.5" className={s.estrutura} stroke="none" />
      <circle cx="157" cy="74" r="1.5" className={s.estrutura} stroke="none" />
      <circle cx="143" cy="74" r="1.5" className={s.estrutura} stroke="none" />
      <circle cx="150" cy="100" r="7" className={s.estofado} />
      <circle cx="150" cy="100" r="2.45" className={s.metal} strokeWidth="1" />
      </g>
    </>
  ),
  'mesa-flexora': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="14" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="174" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="12" y="111" width="176" height="8" rx="3" className={s.estrutura} />
      <rect x="14" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="49" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="10" y="8" width="50" height="8" rx="3" className={s.estrutura} />
      <rect x="32" y="55" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="22" y="60" width="26" height="8" rx="2" className={s.estrutura2} />
      <rect x="23" y="68" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="73" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="78" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="83" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="88" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="93" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="98" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="23" y="103" width="24" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="35" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="35" cy="90.5" r="4.5" className={s.estrutura} />
      <circle cx="35" cy="90.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="70" y="90" width="8" height="22" rx="2" className={s.estrutura} />
      <rect x="146" y="90" width="8" height="22" rx="2" className={s.estrutura} />
      <rect x="64" y="86" width="104" height="6" rx="2" className={s.estrutura} />
      <path d="M78,90 L70,100" fill="none" strokeWidth="6.4" />
      <path d="M78,90 L70,100" fill="none" className={s.tMetal} strokeWidth="3" />
      <rect x="60" y="98" width="16" height="6" rx="3" className={s.estrutura} />
      <g transform="translate(64,76) rotate(-7)">
      <rect x="0" y="0" width="52" height="11" rx="5.5" className={s.estofado} />
      <line x1="5" y1="5.5" x2="47" y2="5.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <g transform="translate(116,70) rotate(7)">
      <rect x="0" y="0" width="46" height="11" rx="5.5" className={s.estofado} />
      <line x1="5" y1="5.5" x2="41" y2="5.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <g transform="translate(164,84) rotate(-60)">
      <rect x="0" y="-3" width="30" height="6" rx="2" className={s.metal} />
      </g>
      <circle cx="164" cy="84" r="8" className={s.estrutura2} />
      <circle cx="164" cy="84" r="3.5" className={s.metal} />
      <circle cx="179" cy="58" r="7" className={s.estofado} />
      <circle cx="179" cy="58" r="2.45" className={s.metal} strokeWidth="1" />
      </g>
    </>
  ),
  'panturrilha': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <rect x="16" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="53" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="12" y="8" width="52" height="8" rx="3" className={s.estrutura} />
      <rect x="35" y="50" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="24" y="55" width="28" height="8" rx="2" className={s.estrutura2} />
      <rect x="25" y="63" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="65.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="68" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="73" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="78" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="83" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="88" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="93" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="98" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="103" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="38" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="38" cy="85.5" r="4.5" className={s.estrutura} />
      <circle cx="38" cy="85.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="140" y="22" width="8" height="90" rx="2" className={s.estrutura} />
      <rect x="56" y="26" width="96" height="8" rx="3" className={s.estrutura2} />
      <circle cx="62" cy="30" r="5" className={s.metal} />
      <circle cx="62" cy="30" r="1.8" className={s.estrutura} strokeWidth="1" />
      <rect x="104" y="34" width="30" height="12" rx="6" className={s.estofado} />
      <line x1="109" y1="40" x2="129" y2="40" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="140" y="42" width="16" height="6" rx="3" className={s.estrutura} />
      <rect x="100" y="102" width="38" height="9" rx="2" className={s.estrutura2} />
      <line x1="106" y1="105" x2="132" y2="105" strokeWidth="1" />
      <line x1="106" y1="108" x2="132" y2="108" strokeWidth="1" />
      </g>
    </>
  ),
  'panturrilha-sentado': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="170" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="16" y="111" width="168" height="8" rx="3" className={s.estrutura} />
      <rect x="52" y="90" width="8" height="22" rx="2" className={s.estrutura} />
      <rect x="34" y="80" width="46" height="11" rx="5.5" className={s.estofado} />
      <line x1="39" y1="85.5" x2="75" y2="85.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="124" y="100" width="34" height="11" rx="2" className={s.estrutura2} />
      <line x1="128" y1="104" x2="154" y2="104" strokeWidth="1" />
      <rect x="150" y="84" width="8" height="28" rx="2" className={s.estrutura} />
      <g transform="translate(154,88) rotate(-158)">
      <rect x="0" y="-4" width="104" height="8" rx="3" className={s.estrutura2} />
      </g>
      <circle cx="60" cy="49" r="18" className={s.peso} />
      <circle cx="60" cy="49" r="15.12" fill="none" strokeWidth="1.2" />
      <circle cx="60" cy="38.56" r="2.7" className={s.peso2} strokeWidth="1.2" />
      <circle cx="69.04" cy="54.22" r="2.7" className={s.peso2} strokeWidth="1.2" />
      <circle cx="50.96" cy="54.22" r="2.7" className={s.peso2} strokeWidth="1.2" />
      <circle cx="60" cy="49" r="6.12" className={s.metal} />
      <circle cx="60" cy="49" r="3.6" className={s.metal} />
      <circle cx="60" cy="49" r="1.6" className={s.estrutura} stroke="none" />
      <circle cx="154" cy="88" r="5" className={s.metal} />
      <circle cx="154" cy="88" r="1.8" className={s.estrutura} strokeWidth="1" />
      <rect x="92" y="70" width="30" height="10" rx="5" className={s.estofado} />
      <line x1="97" y1="75" x2="117" y2="75" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <path d="M132,78 L140,66" fill="none" strokeWidth="6.4" />
      <path d="M132,78 L140,66" fill="none" className={s.tMetal} strokeWidth="3" />
      <rect x="134" y="60" width="12" height="7" rx="3.5" className={s.estrutura} />
      </g>
    </>
  ),
  'abdutora': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <rect x="16" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="55" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="12" y="8" width="54" height="8" rx="3" className={s.estrutura} />
      <rect x="36" y="50" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="24" y="55" width="30" height="8" rx="2" className={s.estrutura2} />
      <rect x="25" y="63" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="65.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="68" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="73" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="78" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="83" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="88" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="93" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="98" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="103" width="28" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="39" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="39" cy="85.5" r="4.5" className={s.estrutura} />
      <circle cx="39" cy="85.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="100" y="86" width="8" height="26" rx="2" className={s.estrutura} />
      <rect x="78" y="82" width="60" height="5" rx="1.5" className={s.estrutura2} />
      <g transform="translate(82,80) rotate(-110)">
      <rect x="0" y="0" width="50" height="12" rx="6" className={s.estofado} />
      <line x1="5" y1="6" x2="45" y2="6" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <rect x="80" y="72" width="58" height="11" rx="5.5" className={s.estofado} />
      <line x1="85" y1="77.5" x2="133" y2="77.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <circle cx="134" cy="96" r="5" className={s.estrutura2} />
      <path d="M134,96 L136,86" fill="none" strokeWidth="6.4" />
      <path d="M134,96 L136,86" fill="none" className={s.tMetal} strokeWidth="3" />
      <rect x="124" y="56" width="26" height="32" rx="6" className={s.estofado} />
      <line x1="137" y1="61" x2="137" y2="83" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <path d="M146,92 L162,98" fill="none" strokeWidth="7.4" />
      <path d="M146,92 L162,98" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="158" y="94" width="16" height="8" rx="4" className={s.estrutura} />
      </g>
    </>
  ),
  'polia': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="22" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="168" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="20" y="111" width="162" height="8" rx="3" className={s.estrutura} />
      <rect x="28" y="12" width="7" height="100" rx="2" className={s.estrutura} />
      <rect x="85" y="12" width="7" height="100" rx="2" className={s.estrutura} />
      <rect x="45" y="16" width="3" height="95" className={s.metal} strokeWidth="1.2" />
      <rect x="72" y="16" width="3" height="95" className={s.metal} strokeWidth="1.2" />
      <rect x="146" y="12" width="14" height="100" rx="3" className={s.estrutura} />
      <g className={s.estrutura2} strokeWidth="1">
      <circle cx="153" cy="26" r="1.8" />
      <circle cx="153" cy="36" r="1.8" />
      <circle cx="153" cy="46" r="1.8" />
      <circle cx="153" cy="78" r="1.8" />
      <circle cx="153" cy="88" r="1.8" />
      <circle cx="153" cy="98" r="1.8" />
      </g>
      <rect x="22" y="6" width="154" height="8" rx="3" className={s.estrutura} />
      <rect x="64" y="14" width="6" height="8" className={s.estrutura2} strokeWidth="1.5" />
      <rect x="150" y="14" width="6" height="8" className={s.estrutura2} strokeWidth="1.5" />
      <line x1="60" y1="24" x2="60" y2="60" strokeWidth="4" />
      <line x1="60" y1="24" x2="60" y2="60" className={s.tMetal} strokeWidth="1.6" />
      <line x1="67" y1="17" x2="153" y2="17" strokeWidth="4" />
      <line x1="67" y1="17" x2="153" y2="17" className={s.tMetal} strokeWidth="1.6" />
      <circle cx="67" cy="24" r="7" className={s.metal} />
      <circle cx="67" cy="24" r="2" className={s.estrutura} strokeWidth="1" />
      <circle cx="153" cy="24" r="7" className={s.metal} />
      <circle cx="153" cy="24" r="2" className={s.estrutura} strokeWidth="1" />
      <rect x="57" y="57" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="42" y="62" width="36" height="8" rx="2" className={s.estrutura2} />
      <rect x="43" y="70" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="72.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="75" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="77.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="80" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="82.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="85" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="87.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="90" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="92.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="95" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="97.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="100" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="102.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="43" y="105" width="34" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="60" cy="107.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="46" y="110" width="6" height="2" className={s.estrutura} strokeWidth="1" />
      <rect x="68" y="110" width="6" height="2" className={s.estrutura} strokeWidth="1" />
      <circle cx="60" cy="92.5" r="4.5" className={s.estrutura} />
      <circle cx="60" cy="92.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="140" y="50" width="26" height="18" rx="4" className={s.estrutura2} />
      <rect x="166" y="56" width="6" height="6" className={s.metal} strokeWidth="1.5" />
      <circle cx="175" cy="59" r="3.5" className={s.estofado} />
      <rect x="136" y="66" width="10" height="8" rx="2" className={s.estrutura} />
      <circle cx="141" cy="76" r="6" className={s.metal} />
      <circle cx="141" cy="76" r="2" className={s.estrutura} strokeWidth="1" />
      <line x1="141" y1="82" x2="141" y2="86" strokeWidth="4" />
      <line x1="141" y1="82" x2="141" y2="86" className={s.tMetal} strokeWidth="1.6" />
      <ellipse cx="141" cy="89.5" rx="3" ry="4" fill="none" strokeWidth="2.4" />
      <path d="M141,93.5 L130,104 H152 Z" fill="none" strokeWidth="3.6" />
      <path d="M141,93.5 L130,104 H152 Z" fill="none" className={s.tMetal} strokeWidth="1.4" />
      <rect x="131" y="102" width="20" height="6" rx="3" className={s.estofado} />
      </g>
    </>
  ),
  'puxada': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="36" y="112" width="128" height="8" rx="3" className={s.estrutura} />
      <rect x="38" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <rect x="148" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <rect x="70" y="14" width="8" height="98" rx="2" className={s.estrutura} />
      <rect x="122" y="14" width="8" height="98" rx="2" className={s.estrutura} />
      <rect x="86" y="20" width="3" height="12" rx="0" className={s.metal} strokeWidth="1.2" />
      <rect x="111" y="20" width="3" height="12" rx="0" className={s.metal} strokeWidth="1.2" />
      <rect x="79" y="30" width="42" height="8" rx="2" className={s.estrutura2} />
      <rect x="80" y="38" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="43" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="48" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="53" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="58" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="63" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="68" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="73" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="78" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <rect x="80" y="83" width="40" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="100" cy="60.5" r="4" className={s.estrutura} />
      <circle cx="100" cy="60.5" r="1.6" className={s.metal} strokeWidth="1" />
      <rect x="80" y="6" width="40" height="16" rx="3" className={s.estrutura} />
      <rect x="95" y="16" width="10" height="8" rx="2" className={s.metal} />
      <line x1="100" y1="24" x2="100" y2="46" strokeWidth="4" />
      <line x1="100" y1="24" x2="100" y2="46" className={s.tMetal} strokeWidth="1.6" />
      <path d="M26,58 Q30,46 44,46 H156 Q170,46 174,58" fill="none" strokeWidth="7.4" />
      <path d="M26,58 Q30,46 44,46 H156 Q170,46 174,58" fill="none" className={s.tMetal} strokeWidth="4" />
      <g transform="translate(30,52) rotate(-62)">
      <rect x="-8" y="-3.5" width="16" height="7" rx="3.5" className={s.estrutura} />
      </g>
      <g transform="translate(170,52) rotate(62)">
      <rect x="-8" y="-3.5" width="16" height="7" rx="3.5" className={s.estrutura} />
      </g>
      <circle cx="100" cy="46" r="3.5" className={s.metal} />
      <rect x="96" y="74" width="8" height="12" rx="1" className={s.metal} />
      <rect x="60" y="66" width="38" height="10" rx="5" className={s.estofado} />
      <rect x="102" y="66" width="38" height="10" rx="5" className={s.estofado} />
      <rect x="94" y="94" width="12" height="18" rx="2" className={s.estrutura} />
      <rect x="62" y="84" width="76" height="10" rx="5" className={s.estofado} />
      <line x1="67" y1="89" x2="133" y2="89" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
    </>
  ),
  'remada-baixa': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="176" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="176" height="8" rx="3" className={s.estrutura} />
      <rect x="144" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="181" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="140" y="8" width="52" height="8" rx="3" className={s.estrutura} />
      <rect x="163" y="50" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="152" y="55" width="28" height="8" rx="2" className={s.estrutura2} />
      <rect x="153" y="63" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="65.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="68" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="73" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="78" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="83" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="88" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="93" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="98" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="153" y="103" width="26" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="166" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="166" cy="85.5" r="4.5" className={s.estrutura} />
      <circle cx="166" cy="85.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="26" y="100" width="8" height="11" rx="1" className={s.estrutura} />
      <rect x="116" y="100" width="8" height="11" rx="1" className={s.estrutura} />
      <rect x="20" y="94" width="112" height="8" rx="3" className={s.estrutura} />
      <rect x="30" y="84" width="52" height="11" rx="5.5" className={s.estofado} />
      <line x1="35" y1="89.5" x2="77" y2="89.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <g transform="translate(122,94) rotate(-70)">
      <rect x="0" y="-6" width="30" height="7" rx="2" className={s.metal} />
      </g>
      <line x1="134" y1="104" x2="150" y2="104" strokeWidth="4" />
      <line x1="134" y1="104" x2="150" y2="104" className={s.tMetal} strokeWidth="1.6" />
      <line x1="132" y1="96" x2="106" y2="88" strokeWidth="4" />
      <line x1="132" y1="96" x2="106" y2="88" className={s.tMetal} strokeWidth="1.6" />
      <circle cx="134" cy="100" r="5" className={s.metal} />
      <circle cx="134" cy="100" r="2" className={s.estrutura} strokeWidth="1" />
      <path d="M104,86 L94,96 H114 Z" fill="none" strokeWidth="3.6" />
      <path d="M104,86 L94,96 H114 Z" fill="none" className={s.tMetal} strokeWidth="1.4" />
      <rect x="93" y="94" width="22" height="5" rx="2.5" className={s.estofado} />
      </g>
    </>
  ),
  'cavalinho': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="54" y="110" width="48" height="6" rx="2" className={s.estrutura2} />
      <rect x="58" y="116" width="6" height="6" rx="1" className={s.estrutura} />
      <rect x="92" y="116" width="6" height="6" rx="1" className={s.estrutura} />
      <rect x="10" y="114" width="34" height="8" rx="3" className={s.estrutura} />
      <g transform="translate(26,112) rotate(-20)">
      <rect x="0" y="-3" width="150" height="6" rx="2" className={s.metal} />
      <rect x="118" y="-5" width="32" height="10" rx="2" className={s.metal} />
      <rect x="114" y="-8" width="4" height="16" rx="1" className={s.metal} />
      <rect x="120" y="-30" width="8" height="60" rx="2.5" className={s.peso} />
      <rect x="122.4" y="-18" width="3.2" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="128" y="-30" width="8" height="60" rx="2.5" className={s.peso} />
      <rect x="130.4" y="-18" width="3.2" height="36" rx="1" className={s.peso2} strokeWidth="1" />
      <rect x="136" y="-7" width="4" height="14" rx="1.5" className={s.estrutura} />
      <path d="M100,3 L92,16 H108 Z" fill="none" strokeWidth="3.6" />
      <path d="M100,3 L92,16 H108 Z" fill="none" className={s.tMetal} strokeWidth="1.4" />
      <rect x="90" y="14" width="20" height="5" rx="2.5" className={s.estofado} />
      </g>
      <circle cx="26" cy="112" r="6" className={s.estrutura2} />
      <circle cx="26" cy="112" r="2" className={s.metal} strokeWidth="1" />
      </g>
    </>
  ),
  'peck-deck': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="24" y="112" width="152" height="8" rx="3" className={s.estrutura} />
      <rect x="26" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <rect x="160" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <rect x="26" y="14" width="8" height="98" rx="2" className={s.estrutura} />
      <rect x="166" y="14" width="8" height="98" rx="2" className={s.estrutura} />
      <rect x="20" y="8" width="160" height="8" rx="3" className={s.estrutura} />
      <rect x="94" y="16" width="12" height="96" rx="2" className={s.estrutura2} />
      <path d="M92,22 Q60,22 50,30 L46,40" fill="none" strokeWidth="7.4" />
      <path d="M92,22 Q60,22 50,30 L46,40" fill="none" className={s.tMetal} strokeWidth="4" />
      <path d="M108,22 Q140,22 150,30 L154,40" fill="none" strokeWidth="7.4" />
      <path d="M108,22 Q140,22 150,30 L154,40" fill="none" className={s.tMetal} strokeWidth="4" />
      <circle cx="92" cy="22" r="4" className={s.metal} />
      <circle cx="108" cy="22" r="4" className={s.metal} />
      <rect x="34" y="36" width="18" height="42" rx="6" className={s.estofado} />
      <line x1="43" y1="41" x2="43" y2="73" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="148" y="36" width="18" height="42" rx="6" className={s.estofado} />
      <line x1="157" y1="41" x2="157" y2="73" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="54" y="40" width="5" height="18" rx="2.5" className={s.estrutura} />
      <rect x="141" y="40" width="5" height="18" rx="2.5" className={s.estrutura} />
      <rect x="78" y="30" width="44" height="52" rx="8" className={s.estofado} />
      <line x1="100" y1="36" x2="100" y2="76" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="94" y="92" width="12" height="20" rx="2" className={s.estrutura} />
      <rect x="72" y="82" width="56" height="10" rx="5" className={s.estofado} />
      <line x1="77" y1="87" x2="123" y2="87" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
    </>
  ),
  'maquina-sentado': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <rect x="16" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="59" y="14" width="7" height="97" rx="2" className={s.estrutura} />
      <rect x="12" y="8" width="58" height="8" rx="3" className={s.estrutura} />
      <rect x="38" y="50" width="6" height="5" rx="1" className={s.metal} strokeWidth="1.5" />
      <rect x="24" y="55" width="34" height="8" rx="2" className={s.estrutura2} />
      <rect x="25" y="63" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="65.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="68" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="70.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="73" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="75.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="78" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="80.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="83" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="85.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="88" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="90.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="93" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="95.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="98" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="100.5" r="1.1" className={s.estrutura} stroke="none" />
      <rect x="25" y="103" width="32" height="5" rx="1" className={s.peso} strokeWidth="1.6" />
      <circle cx="41" cy="105.5" r="1.1" className={s.estrutura} stroke="none" />
      <circle cx="41" cy="85.5" r="4.5" className={s.estrutura} />
      <circle cx="41" cy="85.5" r="1.8" className={s.metal} strokeWidth="1" />
      <rect x="88" y="88" width="8" height="24" rx="2" className={s.estrutura} />
      <rect x="96" y="94" width="6" height="4" rx="1" className={s.metal} />
      <circle cx="104" cy="96" r="3.5" className={s.estofado} />
      <rect x="66" y="84" width="52" height="5" rx="1.5" className={s.estrutura2} />
      <g transform="translate(72,82) rotate(-95)">
      <rect x="0" y="0" width="52" height="12" rx="6" className={s.estofado} />
      <line x1="5" y1="6" x2="47" y2="6" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <rect x="68" y="74" width="52" height="11" rx="5.5" className={s.estofado} />
      <line x1="73" y1="79.5" x2="115" y2="79.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <path d="M66,22 L128,30 L134,54" fill="none" strokeWidth="9.4" />
      <path d="M66,22 L128,30 L134,54" fill="none" className={s.tEstrutura2} strokeWidth="6" />
      <circle cx="66" cy="22" r="5" className={s.metal} />
      <circle cx="66" cy="22" r="1.8" className={s.estrutura} strokeWidth="1" />
      <rect x="128" y="48" width="12" height="20" rx="6" className={s.estrutura} />
      <path d="M132,111 L146,98" fill="none" strokeWidth="7.4" />
      <path d="M132,111 L146,98" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="140" y="94" width="16" height="6" rx="3" className={s.estrutura} />
      </g>
    </>
  ),
  'scott': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="20" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="168" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="18" y="111" width="164" height="8" rx="3" className={s.estrutura} />
      <rect x="48" y="94" width="8" height="18" rx="2" className={s.estrutura} />
      <rect x="30" y="84" width="44" height="10" rx="5" className={s.estofado} />
      <line x1="35" y1="89" x2="69" y2="89" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="92" y="74" width="8" height="38" rx="2" className={s.estrutura} />
      <g transform="translate(80,52) rotate(42)">
      <rect x="0" y="0" width="52" height="13" rx="6" className={s.estofado} />
      <line x1="5" y1="6.5" x2="47" y2="6.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      </g>
      <rect x="114" y="88" width="16" height="4" rx="1.5" className={s.estrutura2} />
      <rect x="126" y="80" width="4" height="12" rx="1.5" className={s.estrutura2} />
      <circle cx="122" cy="76" r="11" className={s.peso} />
      <circle cx="122" cy="76" r="9.24" fill="none" strokeWidth="1.2" />
      <circle cx="122" cy="76" r="3.74" className={s.metal} />
      <circle cx="122" cy="76" r="2.2" className={s.metal} />
      <circle cx="122" cy="76" r="1.6" className={s.estrutura} stroke="none" />
      </g>
    </>
  ),
  'barra-fixa': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="40" y="114" width="146" height="8" rx="3" className={s.estrutura} />
      <g transform="translate(132,52) rotate(128)">
      <rect x="0" y="-3" width="76" height="6" rx="3" className={s.estrutura2} />
      </g>
      <g transform="translate(142,52) rotate(52)">
      <rect x="0" y="-3" width="70" height="6" rx="3" className={s.estrutura2} />
      </g>
      <rect x="132" y="10" width="10" height="106" rx="3" className={s.estrutura} />
      <rect x="70" y="10" width="72" height="8" rx="3" className={s.estrutura} />
      <circle cx="70" cy="14" r="6.5" className={s.metal} />
      <circle cx="70" cy="14" r="2" className={s.estrutura} strokeWidth="1" />
      <rect x="120" y="64" width="12" height="38" rx="6" className={s.estofado} />
      <line x1="126" y1="69" x2="126" y2="97" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="100" y="66" width="32" height="6" rx="2" className={s.estrutura} />
      <rect x="92" y="56" width="40" height="10" rx="5" className={s.estofado} />
      <line x1="97" y1="61" x2="127" y2="61" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="86" y="52" width="6" height="20" rx="3" className={s.estrutura} />
      </g>
    </>
  ),
  'hiperextensao': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="114" width="160" height="8" rx="3" className={s.estrutura} />
      <g transform="translate(128,46) rotate(70)">
      <rect x="0" y="-3.5" width="72" height="7" rx="3" className={s.estrutura2} />
      </g>
      <g transform="translate(40,112) rotate(-38)">
      <rect x="0" y="-4" width="118" height="8" rx="3" className={s.estrutura} />
      <rect x="30" y="-12" width="4" height="8" rx="1" className={s.metal} />
      <circle cx="25" cy="-12" r="6" className={s.estofado} />
      <circle cx="25" cy="-12" r="2.1" className={s.metal} strokeWidth="1" />
      <circle cx="39" cy="-12" r="6" className={s.estofado} />
      <circle cx="39" cy="-12" r="2.1" className={s.metal} strokeWidth="1" />
      <rect x="70" y="-14" width="6" height="10" rx="1" className={s.estrutura2} />
      <rect x="80" y="-18" width="34" height="13" rx="6" className={s.estofado} />
      <line x1="85" y1="-11.5" x2="109" y2="-11.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="114" y="-26" width="6" height="18" rx="3" className={s.estrutura} />
      </g>
      <g transform="translate(52,103) rotate(52)">
      <rect x="-16" y="-3" width="32" height="6" rx="2" className={s.metal} />
      </g>
      </g>
    </>
  ),
  'colchonete': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="18" y="114" width="130" height="8" rx="3" className={s.estofado} />
      <line x1="24" y1="118" x2="142" y2="118" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="156" cy="103" r="19" className={s.estofado} />
      <path d="M156,103 m-4,0 a4,4 0 1 1 8,0 a8,8 0 1 1 -16,0 a12,12 0 1 1 24,0 a15,15 0 0 1 -14,15" fill="none" strokeWidth="1.4" />
      <rect x="151" y="84" width="7" height="38" rx="2" className={s.estrutura2} />
      </g>
    </>
  ),
  'roda': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="30" y="116" width="140" height="6" rx="3" className={s.estofado} />
      <circle cx="100" cy="92" r="24" className={s.estrutura} />
      <line x1="120" y1="92" x2="124" y2="92" strokeWidth="1.2" />
      <line x1="117.32" y1="102" x2="120.78" y2="104" strokeWidth="1.2" />
      <line x1="110" y1="109.32" x2="112" y2="112.78" strokeWidth="1.2" />
      <line x1="100" y1="112" x2="100" y2="116" strokeWidth="1.2" />
      <line x1="90" y1="109.32" x2="88" y2="112.78" strokeWidth="1.2" />
      <line x1="82.68" y1="102" x2="79.22" y2="104" strokeWidth="1.2" />
      <line x1="80" y1="92" x2="76" y2="92" strokeWidth="1.2" />
      <line x1="82.68" y1="82" x2="79.22" y2="80" strokeWidth="1.2" />
      <line x1="90" y1="74.68" x2="88" y2="71.22" strokeWidth="1.2" />
      <line x1="100" y1="72" x2="100" y2="68" strokeWidth="1.2" />
      <line x1="110" y1="74.68" x2="112" y2="71.22" strokeWidth="1.2" />
      <line x1="117.32" y1="82" x2="120.78" y2="80" strokeWidth="1.2" />
      <circle cx="100" cy="92" r="16" className={s.estrutura2} />
      <circle cx="100" cy="92" r="8" className={s.metal} />
      <circle cx="100" cy="92" r="5" className={s.estofado} />
      <circle cx="100" cy="92" r="1.6" className={s.estrutura} stroke="none" />
      </g>
    </>
  ),
  'corda': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M56,115 C14,111 36,26 100,26 C164,26 186,111 144,115" fill="none" strokeWidth="6.4" />
      <path d="M56,115 C14,111 36,26 100,26 C164,26 186,111 144,115" fill="none" className={s.tEstrutura2} strokeWidth="3" />
      <rect x="54" y="108" width="38" height="14" rx="7" className={s.estofado} />
      <line x1="62" y1="115" x2="84" y2="115" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="90" y="110" width="5" height="10" rx="1.5" className={s.metal} />
      <rect x="108" y="108" width="38" height="14" rx="7" className={s.estofado} />
      <line x1="116" y1="115" x2="138" y2="115" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="105" y="110" width="5" height="10" rx="1.5" className={s.metal} />
      </g>
    </>
  ),
  'esteira': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="22" y="116" width="12" height="6" rx="1" className={s.estrutura} />
      <rect x="164" y="116" width="12" height="6" rx="1" className={s.estrutura} />
      <rect x="26" y="100" width="150" height="14" rx="4" className={s.estrutura} />
      <rect x="40" y="96" width="134" height="6" rx="3" className={s.estrutura2} />
      <circle cx="170" cy="107" r="5" className={s.metal} />
      <circle cx="170" cy="107" r="1.8" className={s.estrutura} strokeWidth="1" />
      <rect x="14" y="88" width="40" height="26" rx="8" className={s.estrutura} />
      <g transform="translate(30,92) rotate(-75)">
      <rect x="0" y="-5" width="64" height="10" rx="3" className={s.estrutura} />
      </g>
      <path d="M45,44 L104,50 L106,64" fill="none" strokeWidth="7.4" />
      <path d="M45,44 L104,50 L106,64" fill="none" className={s.tMetal} strokeWidth="4" />
      <g transform="translate(26,22) rotate(-12)">
      <rect x="0" y="0" width="52" height="18" rx="5" className={s.estrutura} />
      <rect x="6" y="4" width="28" height="9" rx="2" className={s.estrutura2} />
      <circle cx="42" cy="9" r="3" className={s.peso} strokeWidth="1.2" />
      </g>
      </g>
    </>
  ),
  'bicicleta': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="150" cy="90" r="24" className={s.metal} />
      <circle cx="150" cy="90" r="18" fill="none" strokeWidth="1.2" />
      <rect x="28" y="114" width="48" height="7" rx="3" className={s.estrutura} />
      <rect x="126" y="114" width="52" height="7" rx="3" className={s.estrutura} />
      <path d="M52,114 L72,62" fill="none" strokeWidth="10.4" />
      <path d="M52,114 L72,62" fill="none" className={s.tEstrutura} strokeWidth="7" />
      <path d="M60,98 L150,90 L152,114" fill="none" strokeWidth="10.4" />
      <path d="M60,98 L150,90 L152,114" fill="none" className={s.tEstrutura} strokeWidth="7" />
      <circle cx="150" cy="90" r="6" className={s.estrutura} />
      <circle cx="150" cy="90" r="2" className={s.metal} strokeWidth="1" />
      <path d="M128,92 L120,46" fill="none" strokeWidth="9.4" />
      <path d="M128,92 L120,46" fill="none" className={s.tEstrutura} strokeWidth="6" />
      <rect x="116" y="58" width="9" height="7" rx="2" className={s.estofado} />
      <circle cx="96" cy="96" r="9" className={s.metal} />
      <circle cx="96" cy="96" r="3" className={s.estrutura} strokeWidth="1" />
      <path d="M96,96 L106,110" fill="none" strokeWidth="7.4" />
      <path d="M96,96 L106,110" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="100" y="108" width="16" height="5" rx="2" className={s.estrutura} />
      <rect x="68" y="52" width="8" height="14" rx="1" className={s.metal} />
      <path d="M58,50 Q60,44 74,44 L94,46 Q98,48 94,52 L66,54 Q58,54 58,50 Z" className={s.estofado} />
      <path d="M110,44 H140 Q148,44 148,52" fill="none" strokeWidth="7.4" />
      <path d="M110,44 H140 Q148,44 148,52" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="140" y="50" width="14" height="7" rx="3.5" className={s.estofado} />
      </g>
    </>
  ),
  'eliptico': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="16" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="172" y="118" width="12" height="4" rx="1" className={s.estrutura} />
      <rect x="14" y="111" width="172" height="8" rx="3" className={s.estrutura} />
      <circle cx="42" cy="88" r="24" className={s.estrutura} />
      <circle cx="42" cy="88" r="15" className={s.estrutura2} />
      <circle cx="42" cy="88" r="5" className={s.metal} />
      <g transform="translate(150,112) rotate(-98)">
      <rect x="0" y="-5" width="80" height="10" rx="3" className={s.estrutura} />
      </g>
      <rect x="124" y="20" width="36" height="16" rx="5" className={s.estrutura} />
      <rect x="130" y="24" width="18" height="8" rx="2" className={s.estrutura2} />
      <g transform="translate(44,90) rotate(8)">
      <rect x="0" y="-3.5" width="104" height="7" rx="3" className={s.estrutura2} />
      </g>
      <circle cx="147" cy="105" r="5" className={s.metal} />
      <rect x="76" y="86" width="32" height="7" rx="3.5" className={s.estofado} />
      <line x1="81" y1="89.5" x2="103" y2="89.5" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <path d="M108,24 L140,62 L112,95" fill="none" strokeWidth="7.4" />
      <path d="M108,24 L140,62 L112,95" fill="none" className={s.tMetal} strokeWidth="4" />
      <circle cx="140" cy="62" r="4" className={s.metal} />
      <rect x="100" y="18" width="14" height="10" rx="5" className={s.estofado} />
      </g>
    </>
  ),
  'remo': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="22" y="112" width="40" height="10" rx="3" className={s.estrutura} />
      <rect x="176" y="104" width="8" height="14" rx="2" className={s.estrutura} />
      <rect x="168" y="116" width="24" height="6" rx="3" className={s.estrutura} />
      <circle cx="42" cy="86" r="24" className={s.estrutura} />
      <circle cx="42" cy="86" r="17" className={s.estrutura2} />
      <line x1="47" y1="86" x2="58" y2="86" strokeWidth="1.2" />
      <line x1="44.5" y1="90.33" x2="50" y2="99.86" strokeWidth="1.2" />
      <line x1="39.5" y1="90.33" x2="34" y2="99.86" strokeWidth="1.2" />
      <line x1="37" y1="86" x2="26" y2="86" strokeWidth="1.2" />
      <line x1="39.5" y1="81.67" x2="34" y2="72.14" strokeWidth="1.2" />
      <line x1="44.5" y1="81.67" x2="50" y2="72.14" strokeWidth="1.2" />
      <circle cx="42" cy="86" r="4" className={s.metal} />
      <g transform="translate(60,96) rotate(5)">
      <rect x="0" y="-4" width="124" height="8" rx="3" className={s.metal} />
      </g>
      <rect x="112" y="84" width="30" height="9" rx="4" className={s.estofado} />
      <g transform="translate(74,98) rotate(-62)">
      <rect x="0" y="-5" width="26" height="8" rx="2" className={s.metal} />
      <rect x="9" y="-7" width="8" height="12" rx="1.5" className={s.estrutura} />
      </g>
      <path d="M56,70 L80,42" fill="none" strokeWidth="6.4" />
      <path d="M56,70 L80,42" fill="none" className={s.tMetal} strokeWidth="3" />
      <rect x="72" y="26" width="22" height="16" rx="3" className={s.estrutura} />
      <rect x="76" y="30" width="14" height="8" rx="1.5" className={s.estrutura2} />
      <line x1="60" y1="80" x2="96" y2="78" strokeWidth="4" />
      <line x1="60" y1="80" x2="96" y2="78" className={s.tMetal} strokeWidth="1.6" />
      <rect x="96" y="72" width="6" height="12" rx="3" className={s.estrutura} />
      </g>
    </>
  ),
  'escada': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <rect x="24" y="112" width="152" height="8" rx="3" className={s.estrutura} />
      <rect x="26" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <rect x="160" y="118" width="14" height="4" rx="1" className={s.estrutura} />
      <path d="M50,112 V46 L70,34 L156,112 Z" className={s.estrutura} />
      <path d="M58,104 V52 L70,45 L140,104 Z" className={s.estrutura2} strokeWidth="1.2" />
      <rect x="70" y="40" width="18" height="4" rx="1" className={s.metal} />
      <rect x="83" y="52.4" width="18" height="4" rx="1" className={s.metal} />
      <rect x="96" y="64.8" width="18" height="4" rx="1" className={s.metal} />
      <rect x="109" y="77.2" width="18" height="4" rx="1" className={s.metal} />
      <rect x="122" y="89.6" width="18" height="4" rx="1" className={s.metal} />
      <rect x="135" y="102" width="18" height="4" rx="1" className={s.metal} />
      <rect x="46" y="22" width="10" height="90" rx="3" className={s.estrutura} />
      <path d="M56,32 L116,54 L122,84" fill="none" strokeWidth="7.4" />
      <path d="M56,32 L116,54 L122,84" fill="none" className={s.tMetal} strokeWidth="4" />
      <rect x="28" y="12" width="40" height="14" rx="4" className={s.estrutura} />
      <rect x="33" y="15" width="18" height="7" rx="1.5" className={s.estrutura2} />
      <circle cx="58" cy="19" r="2.6" className={s.peso} strokeWidth="1" />
      </g>
    </>
  ),
  'tenis': (
    <>
      <rect x="10" y="122" width="180" height="6" rx="3" className={s.chao} stroke="none" />
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M30,112 Q30,104 40,104 H160 Q178,104 180,114 Q180,122 170,122 H38 Q30,122 30,112 Z" className={s.metal} />
      <line x1="36" y1="113" x2="176" y2="113" strokeWidth="1" />
      <line x1="44" y1="117" x2="48" y2="122" strokeWidth="1.2" />
      <line x1="56" y1="117" x2="60" y2="122" strokeWidth="1.2" />
      <line x1="68" y1="117" x2="72" y2="122" strokeWidth="1.2" />
      <line x1="80" y1="117" x2="84" y2="122" strokeWidth="1.2" />
      <line x1="92" y1="117" x2="96" y2="122" strokeWidth="1.2" />
      <line x1="104" y1="117" x2="108" y2="122" strokeWidth="1.2" />
      <line x1="116" y1="117" x2="120" y2="122" strokeWidth="1.2" />
      <line x1="128" y1="117" x2="132" y2="122" strokeWidth="1.2" />
      <line x1="140" y1="117" x2="144" y2="122" strokeWidth="1.2" />
      <line x1="152" y1="117" x2="156" y2="122" strokeWidth="1.2" />
      <line x1="164" y1="117" x2="168" y2="122" strokeWidth="1.2" />
      <path d="M38,104 C34,82 40,58 52,52 L82,52 C86,62 96,66 108,66 C128,74 152,84 168,92 Q180,98 178,104 Z" className={s.estofado} />
      <path d="M38,104 C34,86 38,70 46,62 L56,104 Z" className={s.estrutura2} />
      <path d="M150,104 C156,88 172,92 178,104 Z" className={s.estrutura2} />
      <path d="M80,52 C82,42 94,40 100,48 L108,66 C98,66 88,62 84,56 Z" className={s.estrutura2} />
      <path d="M50,54 C56,48 76,48 82,54 C74,60 58,60 50,54 Z" className={s.estrutura} />
      <path d="M60,98 C90,90 120,84 148,88" fill="none" strokeWidth="1.4" />
      <g transform="translate(92,62) rotate(28)">
      <rect x="-7" y="-2" width="14" height="4" rx="2" className={s.metal} strokeWidth="1" />
      </g>
      <g transform="translate(101,66) rotate(28)">
      <rect x="-7" y="-2" width="14" height="4" rx="2" className={s.metal} strokeWidth="1" />
      </g>
      <g transform="translate(110,70) rotate(28)">
      <rect x="-7" y="-2" width="14" height="4" rx="2" className={s.metal} strokeWidth="1" />
      </g>
      <g transform="translate(119,74) rotate(28)">
      <rect x="-7" y="-2" width="14" height="4" rx="2" className={s.metal} strokeWidth="1" />
      </g>
      </g>
    </>
  ),
  'natacao': (
    <>
      <g className={s.traco} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M14,104 q12,-8 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="none" strokeWidth="6.4" />
      <path d="M14,104 q12,-8 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="none" className={s.tEstrutura2} strokeWidth="3" />
      <path d="M14,116 q12,-8 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="none" strokeWidth="6.4" />
      <path d="M14,116 q12,-8 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="none" className={s.tEstrutura2} strokeWidth="3" />
      <path d="M52,60 Q30,60 16,50" fill="none" strokeWidth="8.4" />
      <path d="M52,60 Q30,60 16,50" fill="none" className={s.tEstrutura} strokeWidth="5" />
      <path d="M148,60 Q170,60 184,50" fill="none" strokeWidth="8.4" />
      <path d="M148,60 Q170,60 184,50" fill="none" className={s.tEstrutura} strokeWidth="5" />
      <path d="M94,60 Q100,52 106,60" fill="none" strokeWidth="7.4" />
      <path d="M94,60 Q100,52 106,60" fill="none" className={s.tEstrutura} strokeWidth="4" />
      <ellipse cx="74" cy="62" rx="23" ry="17" className={s.estrutura} />
      <ellipse cx="126" cy="62" rx="23" ry="17" className={s.estrutura} />
      <ellipse cx="74" cy="62" rx="17" ry="12" className={s.estofado} />
      <ellipse cx="126" cy="62" rx="17" ry="12" className={s.estofado} />
      <ellipse cx="67" cy="57" rx="5" ry="2.5" className={s.metal} stroke="none" />
      <ellipse cx="119" cy="57" rx="5" ry="2.5" className={s.metal} stroke="none" />
      </g>
    </>
  ),
}

type Props = {
  /** O aparelho do exercício, como a API manda (`aparelho`). Sem desenho, não mostra nada. */
  aparelho: string | null | undefined
  className?: string
}

/** O desenho do aparelho de um exercício, no visual Açaí. Enfeite: o nome do exercício fica sempre ao lado. */
export default function Aparelho({ aparelho, className }: Props) {
  const desenho = aparelho ? DESENHOS[aparelho] : undefined
  if (!desenho) return null
  return (
    <svg
      viewBox="0 0 200 140"
      className={className ? `${s.figura} ${className}` : s.figura}
      aria-hidden="true"
      focusable="false"
    >
      {desenho}
    </svg>
  )
}
