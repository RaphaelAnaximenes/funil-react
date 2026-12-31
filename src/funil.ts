export const ETAPAS = ['Novo', 'Em conversa', 'Proposta', 'Fechado'] as const
export type Etapa = (typeof ETAPAS)[number]
export type Cartao = { id: string; nome: string; cidade: string; valor: number; etapa: Etapa; mudouEm: string }

const DIA = 86_400_000
export const LIMITE_PARADO = 7

export const diasParado = (c: Cartao, agora: Date) => Math.max(0, Math.floor((agora.getTime() - Date.parse(c.mudouEm)) / DIA))
export const estaParado = (c: Cartao, agora: Date) => c.etapa !== 'Fechado' && diasParado(c, agora) >= LIMITE_PARADO

/** Soltar na mesma etapa não zera a contagem de dias. */
export const mover = (cartoes: Cartao[], id: string, etapa: Etapa, agora: Date): Cartao[] =>
  cartoes.map((c) => (c.id === id && c.etapa !== etapa ? { ...c, etapa, mudouEm: agora.toISOString() } : c))

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Cada palavra precisa aparecer no nome ou na cidade, sem ligar para acento ou ordem. */
export function buscar(cartoes: Cartao[], texto: string): Cartao[] {
  const palavras = simples(texto).split(/\s+/).filter(Boolean)
  return cartoes.filter((c) => palavras.every((p) => simples(`${c.nome} ${c.cidade}`).includes(p)))
}

export function exemplos(agora: Date): Cartao[] {
  const ha = (dias: number) => new Date(agora.getTime() - dias * DIA).toISOString()
  return [
    { id: '1', nome: 'Padaria Aurora', cidade: 'São Carlos', valor: 4200, etapa: 'Novo', mudouEm: ha(1) },
    { id: '2', nome: 'Oficina Três Irmãos', cidade: 'Bauru', valor: 9800, etapa: 'Novo', mudouEm: ha(9) },
    { id: '3', nome: 'Livraria Entrelinhas', cidade: 'Curitiba', valor: 6100, etapa: 'Em conversa', mudouEm: ha(3) },
    { id: '4', nome: 'Clínica Horizonte', cidade: 'Londrina', valor: 15400, etapa: 'Proposta', mudouEm: ha(12) },
    { id: '5', nome: 'Estúdio Maré', cidade: 'Santos', valor: 7300, etapa: 'Fechado', mudouEm: ha(20) },
  ]
}
