import { motion } from 'motion/react'
import { useState, type CSSProperties } from 'react'
import { diasNaEtapa, estaParado, numero, porSemana, reais, resumo, type Estado } from '../dominio'
import { SEMANAS_ANTIGAS } from '../exemplos'

export function Painel({ estado, abrir }: { estado: Estado; abrir: (id: string) => void }) {
  const r = resumo(estado.leads)
  const agora = new Date()
  const parados = estado.leads.filter((l) => estaParado(l, agora)).sort((a, b) => diasNaEtapa(b, agora) - diasNaEtapa(a, agora))
  const abertas = r.etapas.filter((e) => e.etapa !== 'Contratado')
  const maior = Math.max(...abertas.map((e) => e.valor), 1)
  return (
    <div className="painel">
      <section className="vidro aberto">
        <h2><b>{reais(r.aberto)}</b> em negociações abertas</h2>
        <ul>
          {abertas.map((e) => (
            <motion.li key={e.etapa} initial={false} animate={{ flexGrow: r.aberto ? e.valor : 1 }} className={e.valor ? '' : 'zero'}>
              <i style={{ '--parte': `${(e.valor / maior) * 100}%` } as CSSProperties} /><span>{e.etapa}</span><b>{reais(e.valor)}</b><small>{e.quantos} {e.quantos === 1 ? 'cliente' : 'clientes'}</small>
            </motion.li>
          ))}
        </ul>
      </section>
      <Semanas valores={porSemana(estado.leads, SEMANAS_ANTIGAS, agora)} />
      <section className="vidro atencao">
        <h2>Precisam de atenção</h2>
        {parados.length ? (
          <ul className="parados">{parados.map((l) => <li key={l.id}><button onClick={() => abrir(l.id)}><strong>{l.nome}</strong><span>Parado em {l.etapa} há {diasNaEtapa(l, agora)} dias</span></button></li>)}</ul>
        ) : <p>Ninguém parado há 7 dias ou mais.</p>}
      </section>
    </div>
  )
}

/** Cada coluna é uma pilha de placas de 5 kWp, a mesma medida dos cartões do funil. */
function Semanas({ valores }: { valores: number[] }) {
  const ultima = valores.length - 1
  const [i, setI] = useState(ultima)
  const max = Math.ceil(Math.max(...valores, 20) / 20) * 20
  const semana = (n: number) => (n === ultima ? 'esta semana' : n === ultima - 1 ? 'na semana passada' : `há ${ultima - n} semanas`)
  return (
    <section className="vidro semanas">
      <h2>Energia contratada por semana</h2>
      <p className="lido"><b>{numero(valores[i]!)} kWp</b> {semana(i)}</p>
      <div className="colunas" role="img" aria-label={`Energia contratada nas últimas ${valores.length} semanas. Nesta semana, ${numero(valores[ultima]!)} kWp`} style={{ '--placas': max / 5 } as CSSProperties} onPointerLeave={() => setI(ultima)}>
        {[max, max / 2].map((v) => <em key={v} style={{ bottom: `${(v / max) * 100}%` }}>{numero(v)}</em>)}
        {valores.map((v, n) => (
          <div key={n} className={n === i ? 'vista' : ''} onPointerEnter={() => setI(n)} onPointerDown={() => setI(n)}>
            <motion.i initial={false} animate={{ height: `${(v / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <p className="eixo"><span>Há {ultima} semanas</span><span>Esta semana</span></p>
      <details><summary>Ver como tabela</summary>
        <table><thead><tr><th>Semana</th><th>kWp</th></tr></thead><tbody>{valores.map((v, n) => <tr key={n}><td>{semana(n)}</td><td>{numero(v)}</td></tr>)}</tbody></table>
        <p>Inclui contratos antigos, que já saíram do funil.</p>
      </details>
    </section>
  )
}
