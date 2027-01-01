import { useDroppable } from '@dnd-kit/core'
import { useMotionValueEvent, type MotionValue } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Cena } from '../cena'
import { eDia, hora as escrever, luz } from '../ceu'
import { geracao, numero, reais, resumo, sistema, type Lead } from '../dominio'
import { TERRENO } from '../exemplos'
import { Lente } from './Lente'

/** Alt+setas é do funil. Aqui, cada tecla anda um tanto de horas. */
const PASSOS: Record<string, number> = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 3, PageDown: -3 }
const lugar = (l: Lead) => { const i = TERRENO.indexOf(l.id); return i < 0 ? TERRENO.length : i }

/** A usina é o funil visto no chão: cada contrato instala as suas placas, e o sol é o controle da hora. */
export function Usina({ leads, hora, arrastando }: { leads: Lead[]; hora: MotionValue<number>; arrastando?: string }) {
  const tela = useRef<HTMLCanvasElement>(null)
  const faixa = useRef<HTMLElement>(null)
  const astro = useRef<HTMLDivElement>(null)
  const cena = useRef<Cena>(undefined)
  const [h, setH] = useState(hora.get())
  const [mexeu, setMexeu] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: 'usina-Contratado' })

  useMotionValueEvent(hora, 'change', (v) => { cena.current?.hora(v); setH(v) })
  useEffect(() => {
    // Nos testes não há tela de desenho nem medida de elemento.
    if (typeof ResizeObserver === 'undefined') return
    const c = new Cena(tela.current!, faixa.current!)
    c.aoMover = (x, y, raio) => {
      const a = astro.current
      if (!a) return
      const topo = faixa.current!.offsetTop
      a.style.transform = `translate(${x}px, ${y - topo}px)`
      a.style.setProperty('--raio', `${raio}px`)
      a.classList.toggle('vira', x > innerWidth - 190)
      a.classList.toggle('simples', !c.gl)
    }
    c.hora(hora.get())
    cena.current = c
    return () => { c.fim(); cena.current = undefined }
  }, [hora])
  useEffect(() => {
    cena.current?.terreno([...leads].sort((a, b) => lugar(a) - lugar(b)).map((l) => ({ id: l.id, kwp: sistema(l).kwp, pronto: l.etapa === 'Contratado' })))
  }, [leads])
  useEffect(() => cena.current?.marcar(arrastando), [arrastando])

  const r = resumo(leads)
  const agora = geracao(r.kwp, luz(h))
  const mudar = (v: number) => { hora.set(Math.max(0, Math.min(24, v))); setMexeu(true) }
  const teclado = (e: KeyboardEvent) => {
    const passo = PASSOS[e.key]
    if (passo && !e.altKey) { e.preventDefault(); mudar(h + passo) }
  }

  return (
    <>
      <canvas className="ceu" ref={tela} aria-hidden="true" />
      <section className={`usina${isOver ? ' recebe' : ''}`} ref={(n) => { faixa.current = n; setNodeRef(n) }} aria-label="Usina">
        <input type="range" min={0} max={24} step={0.05} value={h} onChange={(e) => mudar(+e.target.value)} onKeyDown={teclado}
          aria-label="Hora do céu" aria-valuetext={`${escrever(h)}, gerando ${numero(agora)} quilowatts`} />
        <div className="astro" ref={astro} aria-hidden="true"><i /><span>{escrever(h)}{!mexeu && <small>arraste {eDia(h) ? 'o sol' : 'a lua'}</small>}</span></div>
        <Lente className="leitura">
          <p title="Conta ilustrativa: potência instalada vezes a altura do sol, menos 20% de perdas.">
            <b>{numero(agora)} kW</b><span>{agora ? 'gerando agora, estimativa' : 'sem sol a esta hora'}</span>
          </p>
          <p><b>{numero(r.kwp)} kWp</b><span>instalados</span></p>
          <p className="economia"><b>{reais(r.economia)}</b><span>economia por ano</span></p>
        </Lente>
      </section>
    </>
  )
}
