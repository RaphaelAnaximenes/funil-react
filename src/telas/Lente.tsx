import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/**
 * Vidro que entorta o fundo nas bordas, como uma lente.
 * Um mapa de cores diz para onde cada ponto do fundo se desloca: vermelho no eixo X, azul no Y.
 * Só o Chromium aplica filtro SVG no fundo. Nos outros navegadores fica o desfoque comum.
 */
const chromium = typeof navigator !== 'undefined' && 'userAgentData' in navigator

const mapa = (w: number, h: number) => {
  const r = h / 2
  const b = 12
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="x" x1="1" x2="0"><stop stop-color="#000"/><stop offset="1" stop-color="red"/></linearGradient>
    <linearGradient id="y" x2="0" y1="1" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="blue"/></linearGradient></defs>
    <rect width="100%" height="100%"/><rect width="100%" height="100%" rx="${r}" fill="url(#x)"/>
    <rect width="100%" height="100%" rx="${r}" fill="url(#y)" style="mix-blend-mode:difference"/>
    <rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" rx="${r - b}" fill="#800080" style="filter:blur(7px)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function Lente({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const id = `lente${useId().replace(/\W/g, '')}`
  const [t, setT] = useState<{ w: number; h: number }>()
  useEffect(() => {
    if (!chromium || !ref.current) return
    const o = new ResizeObserver(() => setT({ w: ref.current!.offsetWidth, h: ref.current!.offsetHeight }))
    o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  return (
    <div ref={ref} className={`${className} vidro`} style={t && { backdropFilter: `url(#${id}) blur(var(--embaca, 3px)) saturate(1.4)` }}>
      {t && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <filter id={id} x="0" y="0" width={t.w} height={t.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={mapa(t.w, t.h)} x="0" y="0" width={t.w} height={t.h} result="mapa" />
            <feDisplacementMap in="SourceGraphic" in2="mapa" scale={-70} xChannelSelector="R" yChannelSelector="B" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
