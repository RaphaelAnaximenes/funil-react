import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type KeyboardEvent } from 'react'
import type { Fazer } from '../App'
import { diasNaEtapa, estaParado, ETAPAS, numero, reais, sistema, type Estado, type Etapa, type Lead } from '../dominio'

type Props = { estado: Estado; fazer: Fazer; abrir: (id: string) => void }

export function Funil({ estado, fazer, abrir }: Props) {
  const [arrastando, setArrastando] = useState<string>()
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )
  const levar = (l: Lead, etapa: Etapa) => fazer({ tipo: 'mover', id: l.id, etapa }, `${l.nome} foi para ${etapa}`)
  const naMao = estado.leads.find((l) => l.id === arrastando)

  return (
    <DndContext sensors={sensores} onDragStart={(e) => setArrastando(String(e.active.id))} onDragCancel={() => setArrastando(undefined)}
      onDragEnd={({ active, over }) => {
        setArrastando(undefined)
        const l = estado.leads.find((x) => x.id === active.id)
        if (l && over) levar(l, over.id as Etapa)
      }}>
      <div className="funil">
        {ETAPAS.map((etapa) => <Coluna key={etapa} etapa={etapa} leads={estado.leads.filter((l) => l.etapa === etapa)} abrir={abrir} levar={levar} />)}
      </div>
      <DragOverlay dropAnimation={null}>{naMao && <div className="cartao na-mao"><Conteudo l={naMao} /></div>}</DragOverlay>
    </DndContext>
  )
}

function Coluna({ etapa, leads, abrir, levar }: { etapa: Etapa; leads: Lead[]; abrir: Props['abrir']; levar: (l: Lead, e: Etapa) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: etapa })
  return (
    <section ref={setNodeRef} className={`coluna vidro${isOver ? ' recebe' : ''}`} aria-label={etapa}>
      <header>
        <h2>{etapa}</h2>
        <span>{reais(leads.reduce((s, l) => s + sistema(l).preco, 0))}</span>
      </header>
      <ul>
        <AnimatePresence initial={false} mode="popLayout">
          {leads.map((l) => (
            <motion.li key={l.id} layout layoutId={`cartao-${l.id}`} exit={{ opacity: 0 }}>
              <Cartao l={l} abrir={abrir} levar={levar} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!leads.length && <p className="vazio">Arraste um cliente para cá</p>}
    </section>
  )
}

function Cartao({ l, abrir, levar }: { l: Lead; abrir: Props['abrir']; levar: (l: Lead, e: Etapa) => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: l.id })
  const teclado = (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const destino = ETAPAS[ETAPAS.indexOf(l.etapa) + passo]
    if (e.altKey && passo && destino) { e.preventDefault(); levar(l, destino) }
  }
  return (
    <button ref={setNodeRef} {...listeners} className={`cartao${isDragging ? ' saiu' : ''}`} onClick={() => abrir(l.id)} onKeyDown={teclado}
      aria-keyshortcuts="Alt+ArrowRight Alt+ArrowLeft">
      <Conteudo l={l} />
    </button>
  )
}

function Conteudo({ l }: { l: Lead }) {
  const agora = new Date()
  const s = sistema(l)
  return (
    <>
      <strong>{l.nome}</strong>
      <small>{l.cidade}, {l.imovel.toLowerCase()}</small>
      {/* Cada célula acesa vale 5 kWp: o tamanho do projeto aparece como um painel. */}
      <span className="placas" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < Math.max(1, Math.round(s.kwp / 5)) ? 'on' : ''} />)}</span>
      <span className="pe"><b>{numero(s.kwp)} kWp</b> {reais(s.preco)}</span>
      {estaParado(l, agora) && <em>Parado há {diasNaEtapa(l, agora)} dias</em>}
    </>
  )
}
