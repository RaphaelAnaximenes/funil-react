import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { App } from './App'
import { buscar, diasParado, estaParado, exemplos, mover } from './funil'

const agora = new Date('2026-03-10T12:00:00Z')
const lista = exemplos(agora)
beforeEach(() => localStorage.clear())
afterEach(cleanup)

test('busca ignora acento, maiúscula e ordem', () => {
  expect(buscar(lista, 'CARLOS aurora sao').map((c) => c.id)).toEqual(['1'])
  expect(buscar(lista, '  ')).toHaveLength(lista.length)
})

test('mover zera os dias parados, mas soltar na mesma etapa não', () => {
  const doDois = (l: typeof lista) => diasParado(l.find((c) => c.id === '2')!, agora)
  expect(doDois(mover(lista, '2', 'Novo', agora))).toBe(9)
  expect(doDois(mover(lista, '2', 'Proposta', agora))).toBe(0)
})

test('cartão fechado nunca aparece como parado', () => {
  expect(lista.filter((c) => estaParado(c, agora)).map((c) => c.id)).toEqual(['2', '4'])
})

test('mudar a etapa pelo teclado move o cartão e fica salvo', () => {
  const { unmount } = render(<App />)
  fireEvent.change(screen.getByLabelText('Etapa de Padaria Aurora'), { target: { value: 'Proposta' } })
  expect(within(screen.getByRole('region', { name: 'Proposta' })).getByText('Padaria Aurora')).toBeTruthy()
  unmount(); render(<App />)
  expect(within(screen.getByRole('region', { name: 'Proposta' })).getByText('Padaria Aurora')).toBeTruthy()
})

test('Ctrl+K vai para a busca, e a busca filtra o quadro', () => {
  render(<App />)
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  const campo = screen.getByRole('searchbox')
  expect(document.activeElement).toBe(campo)
  fireEvent.change(campo, { target: { value: 'santos' } })
  expect(screen.getAllByRole('article')).toHaveLength(1)
})

test('soltar o cartão em outra coluna muda a etapa', () => {
  render(<App />)
  const dados = new Map<string, string>()
  const dataTransfer = { setData: (t: string, v: string) => dados.set(t, v), getData: (t: string) => dados.get(t) ?? '' }
  const coluna = screen.getByRole('region', { name: 'Fechado' })
  fireEvent.dragStart(screen.getByText('Padaria Aurora').closest('article')!, { dataTransfer })
  fireEvent.drop(coluna, { dataTransfer })
  expect(within(coluna).getByText('Padaria Aurora')).toBeTruthy()
})
