export type Cor = [number, number, number]
type Quadro = { h: number; alto: Cor; meio: Cor; baixo: Cor }

/** Cores do céu ao longo do dia. Entre um quadro e outro, a cor é misturada. */
const QUADROS: Quadro[] = [
  { h: 0, alto: [9, 13, 42], meio: [20, 28, 78], baixo: [50, 56, 122] },
  { h: 5, alto: [18, 24, 70], meio: [58, 54, 120], baixo: [170, 106, 134] },
  { h: 6.5, alto: [38, 70, 140], meio: [128, 126, 178], baixo: [254, 198, 146] },
  { h: 9, alto: [20, 84, 168], meio: [72, 148, 216], baixo: [198, 226, 238] },
  { h: 15, alto: [18, 78, 162], meio: [74, 144, 210], baixo: [212, 226, 226] },
  { h: 17.4, alto: [36, 50, 124], meio: [150, 98, 142], baixo: [252, 168, 98] },
  { h: 18.6, alto: [24, 28, 82], meio: [92, 56, 116], baixo: [226, 108, 84] },
  { h: 20, alto: [12, 17, 52], meio: [30, 34, 90], baixo: [74, 62, 126] },
  { h: 24, alto: [9, 13, 42], meio: [20, 28, 78], baixo: [50, 56, 122] },
]

export const NASCER = 5.6
export const POR = 18.4
export const eDia = (h: number) => h >= NASCER && h <= POR

/** Quanto o sol ilumina, de 0 a 1: nada à noite, tudo ao meio-dia. */
export const luz = (h: number) => (eDia(h) ? Math.sin(((h - NASCER) / (POR - NASCER)) * Math.PI) : 0)

/** 1 de dia, 0 à noite, e a passagem de um para o outro em meia hora. */
const claridade = (h: number) => Math.max(0, Math.min(1, 0.5 + 2 * Math.min(h - NASCER, POR - h)))

export function ceu(h: number) {
  const i = Math.max(1, QUADROS.findIndex((q) => q.h >= h))
  const a = QUADROS[i - 1]!
  const b = QUADROS[i]!
  const t = (h - a.h) / (b.h - a.h)
  const cor = (k: 'alto' | 'meio' | 'baixo') => a[k].map((v, n) => v + (b[k][n]! - v) * t) as Cor
  // x anda por igual com a hora, porque o astro também é o botão do controle. y é a altura: 0 no horizonte, 1 no ponto mais alto.
  const noite = 24 - POR + NASCER
  const y = eDia(h) ? luz(h) : Math.sin(((h > POR ? h - POR : h + 24 - POR) / noite) * Math.PI)
  return { alto: cor('alto'), meio: cor('meio'), baixo: cor('baixo'), dia: claridade(h), luz: luz(h), x: h / 24, y }
}

export const hora = (h: number) => {
  const m = Math.round((h * 60) / 5) * 5
  return `${Math.floor(m / 60) % 24}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
}
