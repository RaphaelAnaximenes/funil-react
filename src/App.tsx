import { closestCenter, defaultDropAnimationSideEffects, DndContext, DragOverlay, MouseSensor, pointerWithin, TouchSensor, useSensor, useSensors, type CollisionDetection, type DropAnimation } from '@dnd-kit/core'
import { AnimatePresence, animate, MotionConfig, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { ETAPAS, reduzir, type Acao, type Estado, type Etapa } from './dominio'
import { exemplos } from './exemplos'
import { Agenda } from './telas/Agenda'
import { Ficha } from './telas/Ficha'
import { Conteudo, Funil } from './telas/Funil'
import { Lente } from './telas/Lente'
import { Paleta } from './telas/Paleta'
import { Painel } from './telas/Painel'
import { Usina } from './telas/Usina'

export const TELAS = ['Funil', 'Agenda', 'Painel'] as const
export type Tela = (typeof TELAS)[number]
/** `Date` não entra na ação vinda da tela: o App carimba a hora. */
type SemHora<T> = T extends unknown ? Omit<T, 'agora'> : never
export type Fazer = (a: SemHora<Acao>, aviso?: string) => void

const CHAVE = 'solario-1'
function carregar(): Estado {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Estado | null
    if (Array.isArray(v?.leads) && Array.isArray(v.visitas)) return v
  } catch { /* dado corrompido: volta aos exemplos */ }
  return exemplos(new Date())
}

const horaAtual = () => new Date().getHours() + new Date().getMinutes() / 60

/** O destino é onde o dedo está. Só fora de tudo é que vale a coluna mais próxima do cartão. */
const destino: CollisionDetection = (a) => {
  const dentro = pointerWithin(a)
  return dentro.length ? dentro : closestCenter(a)
}
/** O cartão assenta a partir de onde foi solto, já medindo o lugar novo. */
const pousar: DropAnimation = {
  duration: 420,
  easing: 'cubic-bezier(.2, 1.25, .35, 1)',
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0' } } }),
}
/** Cada alvo termina com o nome da etapa: a coluna, a aba do celular ou a própria usina. */
const etapaDe = (id: unknown) => ETAPAS.find((e) => String(id).endsWith(e))

export function App() {
  const [estado, despachar] = useReducer(reduzir, undefined, carregar)
  const [tela, setTela] = useState<Tela>('Funil')
  const [aberto, setAberto] = useState<string>()
  const [marcando, setMarcando] = useState('')
  const [paleta, setPaleta] = useState(false)
  const [arrastando, setArrastando] = useState<string>()
  const [aviso, setAviso] = useState<{ texto: string; antes: Estado }>()
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined)
  // A hora fica fora do estado: mexer no sol redesenha o céu, não a árvore de componentes.
  const hora = useMotionValue(horaAtual())
  const parado = useReducedMotion()

  useEffect(() => localStorage.setItem(CHAVE, JSON.stringify(estado)), [estado])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaleta((p) => !p) }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  const fazer = useCallback<Fazer>((a, texto) => {
    const acao = { ...a, agora: new Date() } as Acao
    if (reduzir(estado, acao) === estado) return
    despachar(acao)
    if (!texto) return
    clearTimeout(relogio.current)
    setAviso({ texto, antes: estado })
    relogio.current = setTimeout(() => setAviso(undefined), 6000)
  }, [estado])
  const levar = (id: string, etapa: Etapa) => fazer({ tipo: 'mover', id, etapa }, `${estado.leads.find((l) => l.id === id)?.nome} foi para ${etapa}`)

  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )
  const lead = estado.leads.find((l) => l.id === aberto)
  // Guarda quem foi solto, porque o cartão ainda precisa do conteúdo enquanto assenta.
  const mao = useRef<string>(undefined)
  if (arrastando) mao.current = arrastando
  const naMao = estado.leads.find((l) => l.id === mao.current)

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <DndContext sensors={sensores} collisionDetection={destino} onDragStart={(e) => setArrastando(String(e.active.id))} onDragCancel={() => setArrastando(undefined)}
        onDragEnd={({ active, over }) => {
          setArrastando(undefined)
          const etapa = etapaDe(over?.id)
          if (etapa) levar(String(active.id), etapa)
        }}>
        <div className="app" data-tela={tela}>
          <header className="topo">
            <h1>Solário</h1>
            <Lente className="doca">
              <nav aria-label="Telas">
                {TELAS.map((t) => (
                  <button key={t} aria-current={t === tela ? 'page' : undefined} onClick={() => { setTela(t); scrollTo(0, 0) }}>
                    {t === tela && <motion.i layoutId="marca" className="marca" />}
                    <span>{t}</span>
                  </button>
                ))}
              </nav>
            </Lente>
            <button className="busca vidro" onClick={() => setPaleta(true)}><span>Buscar cliente</span> <kbd>Ctrl K</kbd></button>
          </header>

          <main>
            {tela === 'Funil' && <Funil estado={estado} levar={levar} abrir={setAberto} />}
            {tela === 'Agenda' && <Agenda estado={estado} fazer={fazer} abrir={setAberto} quem={marcando} setQuem={setMarcando} />}
            {tela === 'Painel' && <Painel estado={estado} abrir={setAberto} />}
          </main>

          <Usina leads={estado.leads} hora={hora} arrastando={arrastando} />

          <AnimatePresence>
            {lead && <Ficha key="ficha" lead={lead} estado={estado} fazer={fazer} levar={levar} fechar={() => setAberto(undefined)}
              verAgenda={() => { setAberto(undefined); setMarcando(lead.id); setTela('Agenda') }} />}
            {paleta && <Paleta key="paleta" leads={estado.leads} fechar={() => setPaleta(false)} abrir={setAberto} irPara={setTela}
              hora={(h) => { if (parado) hora.set(h); else animate(hora, h, { duration: 1.6, ease: [0.4, 0, 0.2, 1] }) }} />}
          </AnimatePresence>

          <div role="status" className="avisos">
            <AnimatePresence>
              {aviso && (
                <motion.div className="aviso vidro" key={aviso.texto} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}>
                  {aviso.texto}
                  <button onClick={() => { despachar({ tipo: 'restaurar', estado: aviso.antes }); setAviso(undefined) }}>Desfazer</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <DragOverlay dropAnimation={parado ? null : pousar}>{naMao && <div className="cartao na-mao"><Conteudo l={naMao} /></div>}</DragOverlay>
      </DndContext>
    </MotionConfig>
  )
}
