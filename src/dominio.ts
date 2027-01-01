export const ETAPAS = ['Contato', 'Visita técnica', 'Proposta', 'Negociação', 'Contratado'] as const
export type Etapa = (typeof ETAPAS)[number]
export const EQUIPE = ['Lia', 'Otto', 'Nina'] as const
export type Pessoa = (typeof EQUIPE)[number]
export type Evento = { id: string; quando: string; tipo: 'nota' | 'etapa' | 'visita'; texto: string }
export type Lead = {
  id: string; nome: string; cidade: string; imovel: 'Casa' | 'Comércio' | 'Rural'
  contaMensal: number; origem: string; responsavel: Pessoa; etapa: Etapa; mudouEm: string; eventos: Evento[]
}
export type Visita = { id: string; leadId: string; inicio: string }
export type Estado = { leads: Lead[]; visitas: Visita[] }

export type Acao =
  | { tipo: 'mover'; id: string; etapa: Etapa; agora: Date }
  | { tipo: 'anotar'; id: string; texto: string; agora: Date }
  | { tipo: 'agendar'; id: string; inicio: string; agora: Date }
  | { tipo: 'desmarcar'; visitaId: string; agora: Date }
  | { tipo: 'restaurar'; estado: Estado }

const umaCasa = (n: number) => Math.round(n * 10) / 10
const DIA = 86_400_000
export const DIAS_PARADO = 7
export const HORAS = [8, 9, 10, 11, 13, 14, 15, 16] as const

/** Premissas ilustrativas, iguais para todos os exemplos. */
const TARIFA = 0.95
const GERACAO_POR_KWP = 125
const PRECO_POR_KWP = 4200
/** Parte da potência que chega à tomada, depois do calor e dos fios. */
const APROVEITA = 0.8

export function sistema(l: Pick<Lead, 'contaMensal'>) {
  const kwp = umaCasa(l.contaMensal / TARIFA / GERACAO_POR_KWP)
  const preco = Math.round((kwp * PRECO_POR_KWP) / 100) * 100
  const economiaAno = Math.round(l.contaMensal * 12 * 0.9)
  return { kwp, preco, economiaAno, retornoAnos: umaCasa(preco / economiaAno) }
}

/** Geração do momento, em kW. Conta ilustrativa: potência instalada vezes a altura do sol (0 a 1), menos as perdas. */
export const geracao = (kwp: number, luz: number) => umaCasa(kwp * luz * APROVEITA)

export const proximaEtapa = (e: Etapa): Etapa | undefined => ETAPAS[ETAPAS.indexOf(e) + 1]
export const diasNaEtapa = (l: Lead, agora: Date) => Math.max(0, Math.floor((agora.getTime() - Date.parse(l.mudouEm)) / DIA))
export const estaParado = (l: Lead, agora: Date) => l.etapa !== 'Contratado' && diasNaEtapa(l, agora) >= DIAS_PARADO

/** A nota vem com os motivos, para a pessoa poder discordar dela. */
export function interesse(l: Lead, visitas: Visita[], agora: Date) {
  const motivos: { texto: string; pontos: number }[] = [
    { texto: `Conta de ${reais(l.contaMensal)} por mês`, pontos: Math.min(35, Math.round(l.contaMensal / 40)) },
    { texto: `Está em ${l.etapa}`, pontos: ETAPAS.indexOf(l.etapa) * 12 },
  ]
  if (visitas.some((v) => v.leadId === l.id && v.inicio >= iso(agora))) motivos.push({ texto: 'Tem visita marcada', pontos: 20 })
  if (estaParado(l, agora)) motivos.push({ texto: `${diasNaEtapa(l, agora)} dias sem avançar`, pontos: -15 })
  return { nota: Math.max(0, Math.min(100, motivos.reduce((s, m) => s + m.pontos, 0))), motivos }
}

/** Uma pessoa não faz duas visitas na mesma hora. Devolve o motivo, ou undefined se pode marcar. */
export function impedimento(e: Estado, id: string, inicio: string, agora: Date): string | undefined {
  const lead = e.leads.find((l) => l.id === id)
  if (!lead) return 'Cliente não encontrado'
  const d = new Date(inicio)
  if (!HORAS.includes(d.getHours() as never) || d.getDay() === 0 || d.getDay() === 6) return 'Fora do horário de visitas'
  if (d <= agora) return 'Esse horário já passou'
  const ocupado = e.visitas.find((v) => v.inicio === inicio && v.leadId !== id && e.leads.find((l) => l.id === v.leadId)?.responsavel === lead.responsavel)
  return ocupado ? `${lead.responsavel} já tem visita nesse horário` : undefined
}

/** O primeiro horário possível de cada dia, para a ficha oferecer poucas opções boas. */
export function horariosLivres(e: Estado, id: string, agora: Date, quantos = 3): string[] {
  return diasUteis(agora).flatMap((d) => {
    const livre = HORAS.map((h) => iso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h))).find((i) => !impedimento(e, id, i, agora))
    return livre ? [livre] : []
  }).slice(0, quantos)
}

/** Soma os contratos do funil às semanas antigas. A última posição é a semana atual. */
export function porSemana(leads: Lead[], antigos: readonly number[], agora: Date): number[] {
  const semanas = [...antigos]
  for (const l of leads) {
    const n = semanas.length - 1 - Math.floor(diasNaEtapa(l, agora) / 7)
    if (l.etapa === 'Contratado' && n >= 0) semanas[n] = umaCasa(semanas[n]! + sistema(l).kwp)
  }
  return semanas
}

export function reduzir(e: Estado, a: Acao): Estado {
  if (a.tipo === 'restaurar') return a.estado
  const registrar = (id: string, tipo: Evento['tipo'], texto: string, muda: Partial<Lead> = {}) =>
    e.leads.map((l) => (l.id === id ? { ...l, ...muda, eventos: [{ id: crypto.randomUUID(), quando: a.agora.toISOString(), tipo, texto }, ...l.eventos] } : l))
  switch (a.tipo) {
    case 'mover': {
      const l = e.leads.find((x) => x.id === a.id)
      if (!l || l.etapa === a.etapa) return e
      return { ...e, leads: registrar(a.id, 'etapa', `De ${l.etapa} para ${a.etapa}`, { etapa: a.etapa, mudouEm: a.agora.toISOString() }) }
    }
    case 'anotar':
      return a.texto.trim() ? { ...e, leads: registrar(a.id, 'nota', a.texto.trim()) } : e
    case 'agendar':
      if (impedimento(e, a.id, a.inicio, a.agora)) return e
      return {
        visitas: [...e.visitas.filter((v) => v.leadId !== a.id), { id: crypto.randomUUID(), leadId: a.id, inicio: a.inicio }],
        leads: registrar(a.id, 'visita', `Visita marcada para ${quando(a.inicio)}`),
      }
    case 'desmarcar': {
      const v = e.visitas.find((x) => x.id === a.visitaId)
      return v ? { visitas: e.visitas.filter((x) => x !== v), leads: registrar(v.leadId, 'visita', `Visita de ${quando(v.inicio)} desmarcada`) } : e
    }
  }
}

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export function buscar(leads: Lead[], texto: string): Lead[] {
  const palavras = simples(texto).split(/\s+/).filter(Boolean)
  return leads.filter((l) => palavras.every((p) => simples(`${l.nome} ${l.cidade} ${l.imovel} ${l.responsavel}`).includes(p)))
}

export function resumo(leads: Lead[]) {
  const contratados = leads.filter((l) => l.etapa === 'Contratado')
  const soma = (ls: Lead[], f: (l: Lead) => number) => ls.reduce((s, l) => s + f(l), 0)
  return {
    kwp: umaCasa(soma(contratados, (l) => sistema(l).kwp)),
    economia: soma(contratados, (l) => sistema(l).economiaAno),
    aberto: soma(leads.filter((l) => l.etapa !== 'Contratado'), (l) => sistema(l).preco),
    etapas: ETAPAS.map((etapa) => {
      const daqui = leads.filter((l) => l.etapa === etapa)
      return { etapa, quantos: daqui.length, valor: soma(daqui, (l) => sistema(l).preco) }
    }),
  }
}

export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const numero = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const p2 = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:00`
export const quando = (i: string) => `${new Date(i).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '')}, ${new Date(i).getHours()}h`

/** Próximos cinco dias úteis, começando hoje. */
export function diasUteis(agora: Date): Date[] {
  const dias: Date[] = []
  for (let d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()); dias.length < 5; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    if (d.getDay() % 6 !== 0) dias.push(d)
  }
  return dias
}
