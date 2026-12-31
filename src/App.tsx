import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react'
import { ceu, eDia } from './ceu'
import { reduzir, type Acao, type Estado } from './dominio'
import { exemplos } from './exemplos'
import { Agenda } from './telas/Agenda'
import { Ficha } from './telas/Ficha'
import { Funil } from './telas/Funil'
import { Lente } from './telas/Lente'
import { Paleta } from './telas/Paleta'
import { Painel } from './telas/Painel'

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

export function App() {
  const [estado, despachar] = useReducer(reduzir, undefined, carregar)
  const [tela, setTela] = useState<Tela>('Funil')
  const [aberto, setAberto] = useState<string>()
  const [paleta, setPaleta] = useState(false)
  const [hora, setHora] = useState(horaAtual)
  const [aviso, setAviso] = useState<{ texto: string; antes: Estado }>()
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined)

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

  const c = useMemo(() => ceu(hora), [hora])
  const lead = estado.leads.find((l) => l.id === aberto)
  const cores = { '--alto': c.alto, '--meio': c.meio, '--baixo': c.baixo, '--astro-x': `${c.x}%`, '--astro-y': `${c.y}%` } as CSSProperties

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <div className="app" data-tema={eDia(hora) ? 'dia' : 'noite'} style={cores}>
        <div className="ceu" aria-hidden="true"><i className={c.sol ? 'sol' : 'lua'} /><b /></div>
        <header className="topo">
          <h1>Solário</h1>
          <button className="busca vidro" onClick={() => setPaleta(true)}>Buscar cliente ou tela <kbd>Ctrl K</kbd></button>
          <label className="hora">
            <span>Céu às {Math.floor(hora)}h</span>
            <input type="range" min={0} max={23.75} step={0.25} value={hora} onChange={(e) => setHora(+e.target.value)} />
          </label>
        </header>

        <main>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tela} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
              {tela === 'Funil' && <Funil estado={estado} fazer={fazer} abrir={setAberto} />}
              {tela === 'Agenda' && <Agenda estado={estado} fazer={fazer} abrir={setAberto} />}
              {tela === 'Painel' && <Painel estado={estado} abrir={setAberto} />}
            </motion.div>
          </AnimatePresence>
        </main>

        <Lente className="doca">
          <nav aria-label="Telas">
            {TELAS.map((t) => (
              <button key={t} aria-current={t === tela ? 'page' : undefined} onClick={() => setTela(t)}>
                {t === tela && <motion.i layoutId="marca" className="marca" />}
                <span>{t}</span>
              </button>
            ))}
          </nav>
        </Lente>

        <AnimatePresence>
          {lead && <Ficha key="ficha" lead={lead} estado={estado} fazer={fazer} fechar={() => setAberto(undefined)} />}
          {paleta && <Paleta key="paleta" leads={estado.leads} fechar={() => setPaleta(false)} abrir={setAberto} irPara={setTela} hora={setHora} />}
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
    </MotionConfig>
  )
}
