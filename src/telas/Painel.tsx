import { motion } from 'motion/react'
import { useId, useState, type PointerEvent } from 'react'
import { diasNaEtapa, estaParado, numero, reais, resumo, type Estado } from '../dominio'
import { CONTRATADO_POR_SEMANA } from '../exemplos'

export function Painel({ estado, abrir }: { estado: Estado; abrir: (id: string) => void }) {
  const r = resumo(estado.leads)
  const agora = new Date()
  const parados = estado.leads.filter((l) => estaParado(l, agora)).sort((a, b) => diasNaEtapa(b, agora) - diasNaEtapa(a, agora))
  const maior = Math.max(...r.etapas.map((e) => e.valor), 1)
  return (
    <div className="painel">
      <section className="vidro curva">
        <h2>Energia contratada por semana</h2>
        <Curva valores={CONTRATADO_POR_SEMANA} />
      </section>
      <section className="vidro numeros" aria-label="Resumo">
        <p><b>{numero(r.kwp)} kWp</b> nos contratos do funil</p>
        <p><b>{reais(r.economia)}</b> de economia por ano para esses clientes</p>
        <p><b>{reais(r.aberto)}</b> em negociações abertas</p>
      </section>
      <section className="vidro">
        <h2>Valor em cada etapa</h2>
        <ul className="barras">
          {r.etapas.map((e) => (
            <li key={e.etapa}>
              <span>{e.etapa}</span>
              <div><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: e.valor / maior }} /></div>
              <b>{reais(e.valor)}</b><small>{e.quantos} {e.quantos === 1 ? 'cliente' : 'clientes'}</small>
            </li>
          ))}
        </ul>
      </section>
      <section className="vidro">
        <h2>Precisam de atenção</h2>
        {parados.length ? (
          <ul className="parados">{parados.map((l) => <li key={l.id}><button onClick={() => abrir(l.id)}><strong>{l.nome}</strong><span>{l.etapa} há {diasNaEtapa(l, agora)} dias</span></button></li>)}</ul>
        ) : <p>Ninguém parado há 7 dias ou mais.</p>}
      </section>
    </div>
  )
}

function Curva({ valores }: { valores: number[] }) {
  const [i, setI] = useState(valores.length - 1)
  const id = useId()
  const W = 640, H = 210, topo = 16, base = H - 26, esq = 34
  const max = Math.ceil(Math.max(...valores) / 25) * 25
  const x = (n: number) => esq + (n / (valores.length - 1)) * (W - esq - 14)
  const y = (v: number) => base - (v / max) * (base - topo)
  const linha = valores.map((v, n) => `${n ? 'L' : 'M'}${x(n)} ${y(v)}`).join('')
  const semana = (n: number) => (n === valores.length - 1 ? 'Esta semana' : `Há ${valores.length - 1 - n} sem.`)
  const seguir = (e: PointerEvent<SVGSVGElement>) => {
    const c = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - c.left) / c.width) * W
    setI(Math.max(0, Math.min(valores.length - 1, Math.round(((px - esq) / (W - esq - 14)) * (valores.length - 1)))))
  }
  return (
    <>
      <p className="lido"><b>{valores[i]} kWp</b> {semana(i).toLowerCase()}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Energia contratada nas últimas ${valores.length} semanas, de ${valores[0]} a ${valores.at(-1)} kWp`}
        onPointerMove={seguir} onPointerLeave={() => setI(valores.length - 1)}>
        <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="var(--serie)" stopOpacity=".4" /><stop offset="1" stopColor="var(--serie)" stopOpacity="0" /></linearGradient></defs>
        {[0, max / 2, max].map((v) => <g key={v}><line x1={esq} x2={W} y1={y(v)} y2={y(v)} className="regua" /><text x={esq - 8} y={y(v) + 4} textAnchor="end">{numero(v)}</text></g>)}
        <text x={x(0)} y={H - 6}>{semana(0)}</text><text x={W - 4} y={H - 6} textAnchor="end">{semana(valores.length - 1)}</text>
        <motion.path d={`${linha}L${x(valores.length - 1)} ${base}L${x(0)} ${base}Z`} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
        <motion.path d={linha} className="linha" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />
        <line x1={x(i)} x2={x(i)} y1={topo} y2={base} className="mira" /><circle cx={x(i)} cy={y(valores[i]!)} r="5" className="ponto" />
      </svg>
      <details><summary>Ver como tabela</summary>
        <table><thead><tr><th>Semana</th><th>kWp</th></tr></thead><tbody>{valores.map((v, n) => <tr key={n}><td>{semana(n)}</td><td>{v}</td></tr>)}</tbody></table>
      </details>
    </>
  )
}
