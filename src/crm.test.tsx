import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { App } from './App'
import { ceu, eDia, hora, luz } from './ceu'
import { buscar, diasUteis, estaParado, geracao, horariosLivres, impedimento, interesse, porSemana, reduzir, resumo, sistema } from './dominio'
import { exemplos, SEMANAS_ANTIGAS, TERRENO } from './exemplos'

const agora = new Date(2026, 2, 10, 12) // terça-feira
const base = exemplos(agora)
const lead = (id: string, e = base) => e.leads.find((l) => l.id === id)!
beforeEach(() => localStorage.clear())
afterEach(cleanup)

test('o tamanho do sistema sai da conta de luz', () => {
  expect(sistema({ contaMensal: 950 })).toEqual({ kwp: 8, preco: 33600, economiaAno: 10260, retornoAnos: 3.3 })
})

test('mover registra no histórico e zera a contagem; a mesma etapa não muda nada', () => {
  const e = reduzir(base, { tipo: 'mover', id: 'l1', etapa: 'Negociação', agora })
  expect(estaParado(lead('l1'), agora)).toBe(true)
  expect(estaParado(lead('l1', e), agora)).toBe(false)
  expect(lead('l1', e).eventos[0]!.texto).toBe('De Proposta para Negociação')
  expect(reduzir(base, { tipo: 'mover', id: 'l1', etapa: 'Proposta', agora })).toBe(base)
})

test('a mesma pessoa não faz duas visitas na mesma hora, mas pessoas diferentes sim', () => {
  const ocupado = base.visitas.find((v) => v.leadId === 'l3')!.inicio // visita da Lia
  expect(impedimento(base, 'l0', ocupado, agora)).toMatch(/Lia já tem visita/)
  expect(impedimento(base, 'l2', ocupado, agora)).toBeUndefined()
  expect(impedimento(base, 'l2', '2026-03-10T09:00', agora)).toMatch(/já passou/)
  expect(impedimento(base, 'l2', '2026-03-14T09:00', agora)).toMatch(/Fora do horário/)
  expect(reduzir(base, { tipo: 'agendar', id: 'l0', inicio: ocupado, agora })).toBe(base)
})

test('remarcar troca a visita, sem duplicar', () => {
  const e = reduzir(base, { tipo: 'agendar', id: 'l3', inicio: '2026-03-13T15:00', agora })
  expect(e.visitas.filter((v) => v.leadId === 'l3').map((v) => v.inicio)).toEqual(['2026-03-13T15:00'])
})

test('a nota de interesse fica entre 0 e 100 e bate com os motivos', () => {
  for (const l of base.leads) {
    const { nota, motivos } = interesse(l, base.visitas, agora)
    expect(nota).toBe(Math.max(0, Math.min(100, motivos.reduce((s, m) => s + m.pontos, 0))))
  }
})

test('busca, resumo e dias úteis', () => {
  expect(buscar(base.leads, 'aurora ARARAQUARA').map((l) => l.id)).toEqual(['l3'])
  expect(resumo(base.leads).etapas.reduce((s, e) => s + e.quantos, 0)).toBe(base.leads.length)
  expect(diasUteis(new Date(2026, 2, 13)).map((d) => d.getDate())).toEqual([13, 16, 17, 18, 19])
})

test('o céu funciona em qualquer hora', () => {
  for (let h = 0; h < 24; h += 0.25) {
    const c = ceu(h)
    expect(`${c.alto}${c.meio}${c.baixo}${c.x}${c.y}`).not.toMatch(/NaN|undefined/)
  }
  expect([eDia(12), eDia(22)]).toEqual([true, false])
})

test('a geração segue o sol: nada à noite, o máximo ao meio-dia, menos 20% de perdas', () => {
  expect(geracao(100, luz(12))).toBe(80)
  expect(geracao(100, luz(22))).toBe(0)
  expect(geracao(100, luz(9))).toBe(geracao(100, luz(15)))
  expect(geracao(0, luz(12))).toBe(0)
  expect([hora(10), hora(17.5), hora(23.99)]).toEqual(['10h', '17h30', '0h'])
})

test('a semana atual soma só os contratos do funil, e as antigas não mudam', () => {
  const antes = porSemana(base.leads, SEMANAS_ANTIGAS, agora)
  expect(antes.at(-1)).toBe(sistema(lead('l6')).kwp)
  const e = reduzir(base, { tipo: 'mover', id: 'l4', etapa: 'Contratado', agora })
  const depois = porSemana(e.leads, SEMANAS_ANTIGAS, agora)
  expect(depois.at(-1)).toBeCloseTo(antes.at(-1)! + sistema(lead('l4')).kwp)
  expect(depois.slice(0, -1)).toEqual(antes.slice(0, -1))
})

test('a ficha só oferece horário que dá para marcar, um por dia', () => {
  for (const l of base.leads) {
    const livres = horariosLivres(base, l.id, agora)
    expect(livres).toHaveLength(3)
    expect(new Set(livres.map((h) => h.slice(0, 10))).size).toBe(3)
    for (const h of livres) expect(impedimento(base, l.id, h, agora)).toBeUndefined()
  }
})

test('todo cliente tem um lugar na usina', () => {
  expect([...TERRENO].sort()).toEqual(base.leads.map((l) => l.id).sort())
})

test('na tela: o sol anda pelo teclado e a ficha marca a visita ali mesmo', () => {
  render(<App />)
  const sol = screen.getByRole('slider') as HTMLInputElement
  fireEvent.change(sol, { target: { value: '12' } })
  fireEvent.keyDown(sol, { key: 'ArrowRight' })
  expect(sol.getAttribute('aria-valuetext')).toMatch(/^12h30, gerando \d/)
  fireEvent.click(screen.getByText('Teresa Quintela'))
  fireEvent.click(screen.getAllByRole('button', { name: /^\w{3}, \d\d\/\d\d \d+h$/ })[0]!)
  expect(screen.getByText('Desmarcar')).toBeTruthy()
})

test('na tela: Alt+seta move, Desfazer volta', () => {
  render(<App />)
  const coluna = (n: string) => within(screen.getByRole('region', { name: n }))
  fireEvent.keyDown(coluna('Contato').getByText('Teresa Quintela').closest('button')!, { key: 'ArrowRight', altKey: true })
  expect(coluna('Visita técnica').getByText('Teresa Quintela')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
  expect(coluna('Contato').getByText('Teresa Quintela')).toBeTruthy()
})

test('na tela: Ctrl+K acha o cliente e abre a ficha; a anotação fica salva', () => {
  const { unmount } = render(<App />)
  const abrir = () => {
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const campo = screen.getByRole('combobox', { hidden: true })
    fireEvent.change(campo, { target: { value: 'aurora' } })
    fireEvent.keyDown(campo, { key: 'Enter' })
  }
  abrir()
  fireEvent.change(screen.getByLabelText('Nova anotação'), { target: { value: 'Ligar na segunda' } })
  fireEvent.click(screen.getByText('Anotar'))
  expect(screen.getByText('Ligar na segunda')).toBeTruthy()
  unmount(); render(<App />); abrir()
  expect(screen.getByText('Ligar na segunda')).toBeTruthy()
})
