import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Fazer } from '../App'
import { ETAPAS, horariosLivres, interesse, iso, numero, proximaEtapa, quando, reais, sistema, type Estado, type Etapa, type Lead } from '../dominio'

type Props = { lead: Lead; estado: Estado; fazer: Fazer; levar: (id: string, e: Etapa) => void; fechar: () => void; verAgenda: () => void }

/** `<dialog>` nativo: o navegador cuida de foco, Esc e do que fica atrás. */
export function Ficha({ lead, estado, fazer, levar, fechar, verAgenda }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [nota, setNota] = useState('')
  useEffect(() => { ref.current?.showModal?.() }, [])
  const agora = new Date()
  const s = sistema(lead)
  const i = interesse(lead, estado.visitas, agora)
  const visita = estado.visitas.find((v) => v.leadId === lead.id && v.inicio >= iso(agora))
  const proxima = proximaEtapa(lead.etapa)
  const livres = visita || !proxima ? [] : horariosLivres(estado, lead.id, agora)

  return (
    <motion.dialog ref={ref} className="ficha vidro" aria-label={lead.nome} open={typeof HTMLDialogElement.prototype.showModal !== 'function' || undefined}
      onCancel={(e) => { e.preventDefault(); fechar() }} onClick={(e) => { if (e.target === ref.current) fechar() }}
      initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }}>
      <div className="miolo">
        <header>
          <div><h2>{lead.nome}</h2><p>{lead.imovel} em {lead.cidade}, com {lead.responsavel}</p></div>
          <button className="fechar" onClick={fechar} aria-label="Fechar ficha"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button>
        </header>

        <div>
          <ol className="trilho" aria-label="Etapa">
            {ETAPAS.map((e) => (
              <li key={e} className={ETAPAS.indexOf(e) <= ETAPAS.indexOf(lead.etapa) ? 'feito' : ''}>
                <button aria-label={e} title={e} aria-current={e === lead.etapa ? 'step' : undefined} onClick={() => levar(lead.id, e)} />
              </li>
            ))}
          </ol>
          <div className="passo">
            <p><b>{lead.etapa}</b>, etapa {ETAPAS.indexOf(lead.etapa) + 1} de {ETAPAS.length}</p>
            {proxima && <button className="principal" onClick={() => levar(lead.id, proxima)}>Avançar para {proxima}</button>}
          </div>
        </div>

        <section className="visita">
          {visita ? <p><b>Visita {quando(visita.inicio)}</b> <button onClick={() => fazer({ tipo: 'desmarcar', visitaId: visita.id }, 'Visita desmarcada')}>Desmarcar</button></p>
            : !proxima ? <p>Placas instaladas na usina. Nenhuma visita pendente.</p>
              : (
                <>
                  <p><b>Marcar visita com {lead.responsavel}</b> <button onClick={verAgenda}>Ver agenda</button></p>
                  {livres.length ? (
                    <div className="opcoes">{livres.map((h) => <button key={h} onClick={() => fazer({ tipo: 'agendar', id: lead.id, inicio: h }, `Visita de ${lead.nome} marcada`)}>{quando(h).slice(0, quando(h).lastIndexOf(','))} <span>{new Date(h).getHours()}h</span></button>)}</div>
                  ) : <p>Sem horário livre nos próximos cinco dias úteis.</p>}
                </>
              )}
        </section>

        <dl>
          <div><dt>Sistema</dt><dd>{numero(s.kwp)} kWp</dd></div>
          <div><dt>Investimento</dt><dd>{reais(s.preco)}</dd></div>
          <div><dt>Economia por ano</dt><dd>{reais(s.economiaAno)}</dd></div>
          <div><dt>Retorno</dt><dd>{numero(s.retornoAnos)} anos</dd></div>
        </dl>

        <details className="interesse">
          <summary><span>Interesse</span><span className="medidor" aria-hidden="true"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: i.nota / 100 }} /></span><b>{i.nota} de 100</b></summary>
          <ul>{i.motivos.map((m) => <li key={m.texto}>{m.texto} <b>{m.pontos > 0 ? `+${m.pontos}` : m.pontos}</b></li>)}</ul>
        </details>

        <form onSubmit={(e) => { e.preventDefault(); fazer({ tipo: 'anotar', id: lead.id, texto: nota }); setNota('') }}>
          <input value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Nova anotação" placeholder="Escreva uma anotação" />
          <button disabled={!nota.trim()}>Anotar</button>
        </form>

        <ul className="historia" aria-label="Histórico">
          <AnimatePresence initial={false}>
            {lead.eventos.map((e) => (
              <motion.li key={e.id} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className={e.tipo}>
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
