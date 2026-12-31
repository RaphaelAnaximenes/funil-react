import { motion } from 'motion/react'
import { Fragment, useState } from 'react'
import type { Fazer } from '../App'
import { diasUteis, HORAS, impedimento, iso, type Estado } from '../dominio'

export function Agenda({ estado, fazer, abrir }: { estado: Estado; fazer: Fazer; abrir: (id: string) => void }) {
  const [quem, setQuem] = useState('')
  const agora = new Date()
  const dias = diasUteis(agora)
  const abertos = estado.leads.filter((l) => l.etapa !== 'Contratado')
  const lead = abertos.find((l) => l.id === quem)

  return (
    <section className="agenda vidro" aria-label="Agenda de visitas">
      <header>
        <h2>Visitas dos próximos dias</h2>
        <label>Marcar visita para{' '}
          <select value={quem} onChange={(e) => setQuem(e.target.value)}>
            <option value="">escolha o cliente</option>
            {abertos.map((l) => <option key={l.id} value={l.id}>{l.nome} ({l.responsavel})</option>)}
          </select>
        </label>
      </header>
      <div className="rolagem">
        <div className="grade">
          <span />
          {dias.map((d) => <b key={d.getTime()}>{d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '')}</b>)}
          {HORAS.map((h) => (
            <Fragment key={h}>
              <span className="h">{h}h</span>
              {dias.map((d) => {
                const inicio = iso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h))
                const visitas = estado.visitas.filter((v) => v.inicio === inicio)
                const motivo = lead && impedimento(estado, lead.id, inicio, agora)
                return (
                  <div key={inicio} className="vaga">
                    {visitas.map((v) => {
                      const l = estado.leads.find((x) => x.id === v.leadId)!
                      return <motion.button layoutId={`visita-${v.leadId}`} key={v.id} className={`visita-bloco ${l.responsavel}`} onClick={() => abrir(l.id)}><strong>{l.nome}</strong><small>{l.responsavel}</small></motion.button>
                    })}
                    {lead && !visitas.some((v) => v.leadId === lead.id) && (
                      <button className="marcar" disabled={!!motivo} title={motivo} aria-label={`Marcar ${lead.nome}, ${d.toLocaleDateString('pt-BR', { weekday: 'long' })} às ${h}h`}
                        onClick={() => fazer({ tipo: 'agendar', id: lead.id, inicio }, `Visita de ${lead.nome} marcada`)}>{motivo ? '' : 'Marcar'}</button>
                    )}
                  </div>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
