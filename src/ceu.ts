type Cor = [number, number, number]
type Quadro = { h: number; alto: Cor; meio: Cor; baixo: Cor }

/** Cores do céu ao longo do dia. Entre um quadro e outro, a cor é misturada. */
const QUADROS: Quadro[] = [
  { h: 0, alto: [11, 16, 48], meio: [24, 32, 84], baixo: [48, 52, 116] },
  { h: 5, alto: [22, 29, 78], meio: [66, 62, 128], baixo: [160, 104, 138] },
  { h: 6.5, alto: [82, 122, 190], meio: [178, 178, 208], baixo: [252, 206, 162] },
  { h: 9, alto: [74, 146, 216], meio: [140, 194, 234], baixo: [214, 234, 244] },
  { h: 15, alto: [66, 136, 208], meio: [134, 188, 230], baixo: [222, 234, 236] },
  { h: 17.4, alto: [66, 84, 158], meio: [170, 116, 146], baixo: [246, 168, 108] },
  { h: 18.6, alto: [30, 34, 92], meio: [96, 62, 122], baixo: [214, 106, 92] },
  { h: 20, alto: [14, 20, 58], meio: [34, 38, 96], baixo: [70, 58, 122] },
  { h: 24, alto: [11, 16, 48], meio: [24, 32, 84], baixo: [48, 52, 116] },
]

export const NASCER = 5.6
export const POR = 18.4
export const eDia = (h: number) => h >= 6.4 && h < 17

export function ceu(h: number) {
  const i = Math.max(1, QUADROS.findIndex((q) => q.h >= h))
  const a = QUADROS[i - 1]!
  const b = QUADROS[i]!
  const t = (h - a.h) / (b.h - a.h)
  const cor = (k: 'alto' | 'meio' | 'baixo') => `rgb(${a[k].map((v, n) => Math.round(v + (b[k][n]! - v) * t)).join(' ')})`
  // O astro faz um arco: sol de dia, lua de noite.
  const dia = h >= NASCER && h <= POR
  const noite = 24 - POR + NASCER
  const passo = dia ? (h - NASCER) / (POR - NASCER) : ((h > POR ? h - POR : h + 24 - POR) / noite)
  return { alto: cor('alto'), meio: cor('meio'), baixo: cor('baixo'), sol: dia, x: 8 + passo * 84, y: 78 - Math.sin(passo * Math.PI) * 64 }
}
