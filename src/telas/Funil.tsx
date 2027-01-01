import { useDraggable, useDroppable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { diasNaEtapa, estaParado, ETAPAS, numero, proximaEtapa, reais, sistema, type Estado, type Etapa, type Lead } from '../dominio'

type Levar = (id: string, e: Etapa) => void
type Props = { estado: Estado; levar: Levar; abrir: (id: string) => void }

export function Funil({ estado, levar, abrir }: Props) {
  const trilho = useRef<HTMLDivElement>(null)
  const [vista, setVista] = useState(0)
  const focar = useRef<string>(undefined)
  const agora = new Date()
  const colunas = ETAPAS.map((etapa) => ({
    etapa,
    leads: estado.leads.filter((l) => l.etapa === etapa).sort((a, b) => Number(estaParado(b, agora)) - Number(estaParado(a, agora))),
  }))
  // Ao mudar de coluna o cartão é outro elemento. Sem isto, quem usa teclado perderia o lugar.
  useEffect(() => {
    if (!focar.current) return
    // Procura na coluna nova: na antiga, o cartão que está saindo ainda existe por um instante.
    const etapa = estado.leads.find((l) => l.id === focar.current)?.etapa
    trilho.current?.querySelector<HTMLElement>(`[aria-label="${etapa}"] [data-lead="${focar.current}"] button`)?.focus()
    focar.current = undefined
  }, [estado])
  const mostrar = (i: number) => {
    const t = trilho.current, c = t?.children[i] as HTMLElement | undefined
    // Rola só as colunas. Com scrollIntoView, uma página que mostre o CRM num quadro rolaria junto.
    if (t && c) t.scrollTo({ left: c.offsetLeft - (t.children[0] as HTMLElement).offsetLeft, behavior: 'smooth' })
  }

  return (
    <>
      <nav className="abas" aria-label="Etapas">
        {colunas.map(({ etapa, leads }, i) => <Aba key={etapa} etapa={etapa} quantos={leads.length} ativa={i === vista} ir={() => mostrar(i)} />)}
      </nav>
      <div className="funil" ref={trilho} onScroll={(e) => {
        const t = e.currentTarget
        const fim = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4
        setVista(fim && t.scrollLeft > 4 && t.clientWidth < 560 ? ETAPAS.length - 1 : Math.round(t.scrollLeft / ((t.scrollWidth + 12) / ETAPAS.length)))
      }}>
        {colunas.map((c) => <Coluna key={c.etapa} {...c} abrir={abrir} levar={(id, e) => { focar.current = id; levar(id, e) }} />)}
      </div>
    </>
  )
}

function Aba({ etapa, quantos, ativa, ir }: { etapa: Etapa; quantos: number; ativa: boolean; ir: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `aba-${etapa}` })
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const b = ref.current
    if (ativa && b?.parentElement?.scrollTo) b.parentElement.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' })
  }, [ativa])
  return (
    <button ref={(n) => { ref.current = n; setNodeRef(n) }} className={isOver ? 'recebe' : ''} aria-current={ativa ? 'true' : undefined} onClick={ir}>
      {etapa} <b>{quantos}</b>
    </button>
  )
}

function Coluna({ etapa, leads, abrir, levar }: { etapa: Etapa; leads: Lead[]; abrir: Props['abrir']; levar: Levar }) {
  const { setNodeRef, isOver } = useDroppable({ id: `coluna-${etapa}` })
  return (
    <section ref={setNodeRef} className={`coluna${isOver ? ' recebe' : ''}`} aria-label={etapa}>
      <div className="vidro">
        <header>
          <h2>{etapa} <small>{leads.length}</small></h2>
          <span>{reais(leads.reduce((s, l) => s + sistema(l).preco, 0))}</span>
        </header>
        <ul>
          <AnimatePresence initial={false} mode="popLayout">
            {leads.map((l) => (
              <motion.li key={l.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
                <Cartao l={l} abrir={abrir} levar={levar} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {!leads.length && <p className="vazio">{etapa === 'Contratado' ? 'Solte aqui para instalar as placas' : 'Arraste um cliente para cá'}</p>}
      </div>
    </section>
  )
}

function Cartao({ l, abrir, levar }: { l: Lead; abrir: Props['abrir']; levar: Levar }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: l.id })
  const proxima = proximaEtapa(l.etapa)
  const teclado = (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const destino = ETAPAS[ETAPAS.indexOf(l.etapa) + passo]
    if (e.altKey && passo && destino) { e.preventDefault(); levar(l.id, destino) }
  }
  return (
    <div ref={setNodeRef} {...listeners} data-lead={l.id} className={`cartao${isDragging ? ' saiu' : ''}`}>
      <button className="abrir" onClick={() => abrir(l.id)} onKeyDown={teclado} aria-keyshortcuts="Alt+ArrowRight Alt+ArrowLeft"><Conteudo l={l} /></button>
      {proxima && <button className="avancar" aria-label={`Avançar ${l.nome} para ${proxima}`} onClick={() => levar(l.id, proxima)}>Avançar</button>}
    </div>
  )
}

export function Conteudo({ l }: { l: Lead }) {
  const agora = new Date()
  const s = sistema(l)
  return (
    <>
      <strong>{l.nome}</strong>
      <small>{l.cidade}, {l.imovel.toLowerCase()}</small>
      {/* Cada placa vale 5 kWp. Uma casa tem uma ou duas, uma fazenda tem doze. */}
      <span className="placas" aria-hidden="true">{Array.from({ length: Math.max(1, Math.round(s.kwp / 5)) }, (_, i) => <i key={i} />)}</span>
      <span className="pe"><b>{numero(s.kwp)} kWp</b> <span>{reais(s.preco)}</span></span>
      {estaParado(l, agora) && <em>Parado há {diasNaEtapa(l, agora)} dias</em>}
    </>
  )
}
