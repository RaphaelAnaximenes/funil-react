import { motion } from 'motion/react'
import type { Fazer } from '../App'
import { diasUteis, HORAS, impedimento, iso, quando, type Estado } from '../dominio'

type Props = { estado: Estado; fazer: Fazer; abrir: (id: string) => void; quem: string; setQuem: (id: string) => void }

export function Agenda({ estado, fazer, abrir, quem, setQuem }: Props) {
  const agora = new Date()
  const dias = diasUteis(agora)
  const abertos = estado.leads.filter((l) => l.etapa !== 'Contratado')
  const marcada = (id: string) => estado.visitas.find((v) => v.leadId === id && v.inicio >= iso(agora))
  const fila = [...abertos].sort((a, b) => (marcada(a.id)?.inicio ?? '').localeCompare(marcada(b.id)?.inicio ?? ''))
  const lead = abertos.find((l) => l.id === quem)

  return (
    <div className="agenda">
      <section className="fila vidro" aria-label="Clientes para visitar">
        <h2>Marcar visita</h2>
        <p>{lead ? `Escolha um horário livre de ${lead.responsavel}.` : 'Escolha o cliente para ver os horários livres.'}</p>
        <ul>
          {fila.map((l) => {
            const v = marcada(l.id)
            return (
              <li key={l.id}>
                <button aria-pressed={l.id === quem} onClick={() => setQuem(l.id === quem ? '' : l.id)}>
                  <strong>{l.nome}</strong><small>{v ? quando(v.inicio) : 'sem visita'}, {l.responsavel}</small>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      <section className={`semana vidro${lead ? ' escolhendo' : ''}`} aria-label="Agenda de visitas">
        <ol className="horas" aria-hidden="true">{HORAS.map((h) => <li key={h} data-h={h}>{h}h</li>)}</ol>
        {dias.map((d, n) => {
          const nome = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '')
          const doDia = HORAS.map((h) => iso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h)))
          const acabou = doDia.every((i) => new Date(i) <= agora)
          const vazio = !estado.visitas.some((v) => doDia.includes(v.inicio))
          return (
            <div key={d.getTime()} className="dia">
              <h3>{nome}{n === 0 && d.toDateString() === agora.toDateString() && <small> hoje</small>}</h3>
              <ol>
                {HORAS.map((h, k) => {
                  const inicio = doDia[k]!
                  const visitas = estado.visitas.filter((v) => v.inicio === inicio)
                  const motivo = lead && impedimento(estado, lead.id, inicio, agora)
                  const passou = new Date(inicio) <= agora
                  const oferece = lead && !motivo && !visitas.some((v) => v.leadId === lead.id)
                  return (
                    <li key={h} data-h={h} className={`vaga${passou ? ' passou' : ''}${visitas.length || oferece ? '' : ' livre'}`} title={lead ? motivo : undefined}>
                      {visitas.map((v) => {
                        const l = estado.leads.find((x) => x.id === v.leadId)!
                        return <motion.button layoutId={`visita-${v.leadId}`} key={v.id} className={`visita-bloco ${l.responsavel}`} onClick={() => abrir(l.id)}><strong>{l.nome}</strong><small><span className="so-celular">{h}h, </span>{l.responsavel}</small></motion.button>
                      })}
                      {oferece && (
                        <button className="marcar" aria-label={`Marcar ${lead.nome}, ${d.toLocaleDateString('pt-BR', { weekday: 'long' })} às ${h}h`}
                          onClick={() => { fazer({ tipo: 'agendar', id: lead.id, inicio }, `Visita de ${lead.nome} marcada`); setQuem('') }}>{h}h</button>
                      )}
                    </li>
                  )
                })}
              </ol>
              {(acabou || (vazio && !lead)) && <p className="nada">{acabou ? 'O dia já acabou.' : 'Nenhuma visita.'}</p>}
            </div>
          )
        })}
      </section>
    </div>
  )
}
