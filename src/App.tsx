import { useEffect, useRef, useState } from 'react'
import { buscar, diasParado, estaParado, ETAPAS, exemplos, mover, type Cartao, type Etapa } from './funil'

const CHAVE = 'funil-react'
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

function carregar(): Cartao[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
    if (Array.isArray(salvo)) return salvo as Cartao[]
  } catch { /* dado corrompido: volta aos exemplos */ }
  return exemplos(new Date())
}

export function App() {
  const [cartoes, setCartoes] = useState(carregar)
  const [texto, setTexto] = useState('')
  const [sobre, setSobre] = useState<Etapa>()
  const busca = useRef<HTMLInputElement>(null)
  const agora = new Date()
  const visiveis = buscar(cartoes, texto)

  useEffect(() => localStorage.setItem(CHAVE, JSON.stringify(cartoes)), [cartoes])
  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); busca.current?.focus() }
    }
    addEventListener('keydown', atalho)
    return () => removeEventListener('keydown', atalho)
  }, [])

  const levar = (id: string, etapa: Etapa) => setCartoes((c) => mover(c, id, etapa, new Date()))

  return (
    <main>
      <header>
        <h1>Funil</h1>
        <input ref={busca} type="search" value={texto} onChange={(e) => setTexto(e.target.value)}
          aria-label="Buscar por nome ou cidade" placeholder="Buscar (Ctrl+K)" />
      </header>
      <div className="quadro">
        {ETAPAS.map((etapa) => {
          const daqui = visiveis.filter((c) => c.etapa === etapa)
          return (
            <section key={etapa} aria-label={etapa} className={sobre === etapa ? 'sobre' : undefined}
              onDragOver={(e) => { e.preventDefault(); setSobre(etapa) }} onDragLeave={() => setSobre(undefined)}
              onDrop={(e) => { e.preventDefault(); setSobre(undefined); levar(e.dataTransfer.getData('text/plain'), etapa) }}>
              <h2>{etapa} <span>{daqui.length} · {reais.format(daqui.reduce((s, c) => s + c.valor, 0))}</span></h2>
              {daqui.map((c) => (
                <article key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
                  className={estaParado(c, agora) ? 'parado' : undefined}>
                  <h3>{c.nome}</h3>
                  <p>{c.cidade} · {reais.format(c.valor)}</p>
                  {estaParado(c, agora) && <strong>Parado há {diasParado(c, agora)} dias</strong>}
                  <select aria-label={`Etapa de ${c.nome}`} value={c.etapa} onChange={(e) => levar(c.id, e.target.value as Etapa)}>
                    {ETAPAS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </article>
              ))}
              {!daqui.length && <p className="vazio">{texto ? 'Nada encontrado' : 'Arraste um cartão para cá'}</p>}
            </section>
          )
        })}
      </div>
    </main>
  )
}
