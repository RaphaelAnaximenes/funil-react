import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { TELAS, type Tela } from '../App'
import { buscar, type Lead } from '../dominio'

type Props = { leads: Lead[]; fechar: () => void; abrir: (id: string) => void; irPara: (t: Tela) => void; hora: (h: number) => void }

export function Paleta({ leads, fechar, abrir, irPara, hora }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [texto, setTexto] = useState('')
  const [i, setI] = useState(0)
  useEffect(() => { ref.current?.showModal?.() }, [])

  const comandos = [
    ...TELAS.map((t) => ({ id: t, nome: `Ir para ${t}`, extra: 'Tela', fazer: () => irPara(t) })),
    ...([['amanhecer', 6.5], ['meio-dia', 12], ['pôr do sol', 17.6], ['noite', 22]] as const).map(([n, h]) => ({ id: n, nome: `Céu: ${n}`, extra: 'Aparência', fazer: () => hora(h) })),
  ].filter((c) => c.nome.toLowerCase().includes(texto.trim().toLowerCase()))
  const clientes = texto.trim() ? buscar(leads, texto).map((l) => ({ id: l.id, nome: l.nome, extra: `${l.cidade}, ${l.etapa}`, fazer: () => abrir(l.id) })) : []
  const itens = [...clientes, ...comandos].slice(0, 8)
  const escolher = (n: number) => { const x = itens[n]; if (x) { fechar(); x.fazer() } }

  return (
    <motion.dialog ref={ref} className="paleta vidro" aria-label="Busca" open={typeof HTMLDialogElement.prototype.showModal !== 'function' || undefined}
      onCancel={(e) => { e.preventDefault(); fechar() }} onClick={(e) => { if (e.target === ref.current) fechar() }}
      initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}>
      <input autoFocus role="combobox" aria-expanded="true" aria-controls="achados" aria-activedescendant={itens[i] && `achado-${i}`} aria-label="Buscar cliente ou tela"
        placeholder="Nome, cidade, responsável ou tela" value={texto} onChange={(e) => { setTexto(e.target.value); setI(0) }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); escolher(i) }
          const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
          if (passo && itens.length) { e.preventDefault(); setI((i + passo + itens.length) % itens.length) }
        }} />
      <ul id="achados" role="listbox" aria-label="Resultados">
        {itens.map((x, n) => (
          <li key={x.id} id={`achado-${n}`} role="option" aria-selected={n === i} onPointerMove={() => setI(n)} onClick={() => escolher(n)}>
            {n === i && <motion.i layoutId="foco" className="marca" />}<span>{x.nome}</span><small>{x.extra}</small>
          </li>
        ))}
      </ul>
      {!itens.length && <p className="vazio">Nada encontrado. Tente só o primeiro nome.</p>}
    </motion.dialog>
  )
}
