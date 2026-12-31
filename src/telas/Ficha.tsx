import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Fazer } from '../App'
import { ETAPAS, interesse, iso, numero, quando, reais, sistema, type Estado, type Lead } from '../dominio'

type Props = { lead: Lead; estado: Estado; fazer: Fazer; fechar: () => void }

/** `<dialog>` nativo: o navegador cuida de foco, Esc e do que fica atrás. */
export function Ficha({ lead, estado, fazer, fechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [nota, setNota] = useState('')
  useEffect(() => { ref.current?.showModal?.() }, [])
  const s = sistema(lead)
  const i = interesse(lead, estado.visitas, new Date())
  const visita = estado.visitas.find((v) => v.leadId === lead.id && v.inicio >= iso(new Date()))

  return (
    <motion.dialog ref={ref} className="ficha vidro" aria-label={lead.nome} open={typeof HTMLDialogElement.prototype.showModal !== 'function' || undefined}
      onCancel={(e) => { e.preventDefault(); fechar() }} onClick={(e) => { if (e.target === ref.current) fechar() }}
      initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }}>
      <div className="miolo">
        <header>
          <div><h2>{lead.nome}</h2><p>{lead.imovel} em {lead.cidade}, com {lead.responsavel}</p></div>
          <button className="fechar" onClick={fechar} aria-label="Fechar ficha">×</button>
        </header>

        <ol className="trilho" aria-label="Etapa">
          {ETAPAS.map((e) => (
            <li key={e} className={ETAPAS.indexOf(e) <= ETAPAS.indexOf(lead.etapa) ? 'feito' : ''}>
              <button aria-current={e === lead.etapa ? 'step' : undefined} onClick={() => fazer({ tipo: 'mover', id: lead.id, etapa: e }, `${lead.nome} foi para ${e}`)}>{e}</button>
            </li>
          ))}
        </ol>

        <div className="sol-e-dados">
          <div className="interesse" role="img" aria-label={`Interesse: ${i.nota} de 100`}>
            <svg viewBox="0 0 120 70">
              <path d="M10 62A50 50 0 0 1 110 62" className="arco" />
              <motion.path d="M10 62A50 50 0 0 1 110 62" className="arco cheio" initial={{ pathLength: 0 }} animate={{ pathLength: i.nota / 100 }} transition={{ duration: 0.7 }} />
              <text x="60" y="58">{i.nota}</text>
            </svg>
            <span>Interesse</span>
          </div>
          <dl>
            <div><dt>Sistema</dt><dd>{numero(s.kwp)} kWp</dd></div>
            <div><dt>Investimento</dt><dd>{reais(s.preco)}</dd></div>
            <div><dt>Economia por ano</dt><dd>{reais(s.economiaAno)}</dd></div>
            <div><dt>Retorno</dt><dd>{numero(s.retornoAnos)} anos</dd></div>
          </dl>
        </div>
        <details>
          <summary>Como a nota é calculada</summary>
          <ul>{i.motivos.map((m) => <li key={m.texto}>{m.texto} <b>{m.pontos > 0 ? `+${m.pontos}` : m.pontos}</b></li>)}</ul>
        </details>

        <p className="visita">
          {visita ? <>Visita {quando(visita.inicio)} <button onClick={() => fazer({ tipo: 'desmarcar', visitaId: visita.id }, 'Visita desmarcada')}>Desmarcar</button></> : 'Sem visita marcada. Escolha um horário na Agenda.'}
        </p>

        <form onSubmit={(e) => { e.preventDefault(); fazer({ tipo: 'anotar', id: lead.id, texto: nota }); setNota('') }}>
          <input value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Nova anotação" placeholder="Escreva uma anotação" />
          <button disabled={!nota.trim()}>Anotar</button>
        </form>

        <ul className="historia" aria-label="Histórico">
          <AnimatePresence initial={false}>
            {lead.eventos.map((e) => (
              <motion.li key={e.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className={e.tipo}>
                <p>{e.texto}</p>
                <time dateTime={e.quando}>{new Date(e.quando).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</time>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </motion.dialog>
  )
}
