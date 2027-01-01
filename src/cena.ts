import { ceu } from './ceu'

/**
 * O céu e a usina, num shader só. Cada ponto do chão vira um raio, e o raio procura a fileira de placas que encontra primeiro.
 * Assim as sombras, o reflexo e a profundidade saem da mesma conta, e a cena só é desenhada quando algo muda.
 */
const FILEIRAS = 6
const LARGURA = 0.74 // de uma mesa de placas, em alturas da câmera
const FRAGMENTO = `#version 300 es
precision highp float;
uniform vec2 uTam; uniform float uEsc, uHor, uChao, uRaio, uLuz, uDia, uFoco;
uniform vec2 uAstro; uniform vec3 uAlto, uMeio, uBaixo;
uniform float uS[${FILEIRAS}]; uniform int uN[${FILEIRAS}]; uniform int uO[${FILEIRAS}];
uniform sampler2D uMesas;
out vec4 cor;
const float L = .52, T = .49, Y0 = .07, W = ${LARGURA};
// Sorteio com inteiros: com seno, duas placas de vídeo (e até duas linhas do mesmo código) discordam e o ruído ganha degraus.
float caos(vec2 p) { uvec2 q = uvec2(ivec2(floor(p))) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; return float((n * 2246822519u) >> 8) / 16777215.; }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(caos(i), caos(i + vec2(1, 0)), f.x), mix(caos(i + vec2(0, 1)), caos(i + vec2(1, 1)), f.x), f.y); }
// Linha de uma grade, com a espessura em pixels. Some quando a célula fica pequena demais para se ver.
float grade(float x, float px, float larg) { float d = abs(fract(x - .5) - .5) * px; return (1. - smoothstep(larg - .5, larg + .5, d)) * smoothstep(2.5, 7., px); }
vec4 mesa(int k, float c) { int i = int(c); if (i < 0 || i >= uN[k]) return vec4(0); return texelFetch(uMesas, ivec2(uO[k] + i, 0), 0); }
vec3 abobada(float t) { return t < .6 ? mix(uAlto, uMeio, smoothstep(0., .6, t)) : mix(uMeio, uBaixo, smoothstep(.6, 1., t)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uTam.y * uEsc - gl_FragCoord.y) / uEsc;
  vec3 quente = mix(vec3(1., .56, .26), vec3(1., .95, .82), smoothstep(.0, .55, uLuz));
  vec3 astro = mix(vec3(.80, .85, 1.), quente, uDia);
  vec2 q = p - uAstro; float d = length(q);
  vec3 c = abobada(clamp(p.y / uHor, 0., 1.));
  // Estrelas: poucas, e só onde o céu está escuro.
  float noite = 1. - smoothstep(.07, .15, dot(uAlto, vec3(.3, .6, .1)));
  vec2 g = floor(p / 46.); vec2 e = (vec2(caos(g), caos(g + 9.)) * .8 + .1) * 46. - mod(p, 46.);
  c += noite * step(.62, caos(g + 3.)) * smoothstep(1.3, .2, length(e)) * .55 * caos(g + 5.) * smoothstep(1., .6, p.y / uHor);
  float perto = exp(-pow((p.y - uHor) / (uChao * .42), 2.)) * exp(-pow(q.x / (uTam.x * .34), 2.));
  c = mix(c, astro, perto * mix(.10, .55 * (1. - uLuz * .6), uDia));
  // O halo mistura em vez de somar: assim o disco continua sendo o ponto mais claro.
  c = mix(c, mix(astro, quente * vec3(1., .93, .74), uDia), clamp(exp(-max(d / uRaio - .8, 0.) * 1.05) * .8 + exp(-d / uRaio * .34) * .3, 0., 1.) * mix(.3, 1., uDia));
  float disco = 1. - smoothstep(uRaio - 1., uRaio + .6, d);
  vec2 l = q / uRaio; vec3 lua = vec3(.93, .95, 1.) * (1. - .13 * exp(-dot(l - vec2(-.35, -.25), l - vec2(-.35, -.25)) * 9.) - .10 * exp(-dot(l - vec2(.3, .15), l - vec2(.3, .15)) * 14.) - .08 * exp(-dot(l - vec2(-.1, .5), l - vec2(-.1, .5)) * 20.));
  c = mix(c, mix(lua, mix(quente, vec3(1., .99, .94), .8), uDia), disco);

  // Serra ao longe.
  float x = p.x / uChao;
  float s1 = uChao * (.085 + .05 * sin(x * .9 + 1.) + .03 * sin(x * 2.3) + .012 * ruido(vec2(x * 9., 1.)));
  float s2 = uChao * (.035 + .03 * sin(x * 1.4 + 4.) + .018 * sin(x * 3.1 + 2.) + .012 * ruido(vec2(x * 14., 7.)));
  c = mix(c, mix(uBaixo, uAlto, .46) * .92 + astro * perto * .10 * uDia, smoothstep(uHor - s1 - .6, uHor - s1 + .6, p.y));
  c = mix(c, mix(uBaixo, uAlto, .66) * .72 + astro * perto * .07 * uDia, smoothstep(uHor - s2 - .6, uHor - s2 + .6, p.y));

  float v = p.y - uHor;
  if (v > -2.) {
    float f = max(uTam.x, 760.) * .9, az = (uAstro.x / uTam.x - .5) * 2.1;
    float u = (p.x - uTam.x * .5) / f, vv = max(v, .5) / f;
    float alt = .10 + uLuz * .95;
    vec3 sol = vec3(sin(az) * cos(alt), sin(alt), cos(az) * cos(alt));
    vec3 ceuMedio = mix(uBaixo, uAlto, .5) * mix(1.35, 1., uDia), direta = quente * uDia * pow(uLuz, .55);
    // Chão: terra e capim, na luz deste céu, sumindo na névoa do horizonte.
    float z = 1. / vv, gx = u * z;
    float n = ruido(vec2(gx * 1.3, z * .9)) * .6 + ruido(vec2(gx * 6., z * 3.)) * .4;
    vec3 terra = mix(vec3(.42, .31, .19), vec3(.37, .36, .19), smoothstep(.2, .8, n)) * (.88 + .24 * ruido(vec2(gx * 24., z * 9.)));
    float sombra = 0.;
    for (int k = 0; k < ${FILEIRAS}; k++) {
      float dz = f / uS[k] + L * cos(T) * .5 - z; if (dz < -.3) continue;
      float h = max(dz, 0.) * sol.y / max(sol.z, .2), cx = (gx + max(dz, 0.) * sol.x / max(sol.z, .2)) / W + float(uN[k]) * .5;
      vec4 m = mesa(k, floor(cx)); float fr = fract(cx);
      sombra = max(sombra, m.r * (1. - smoothstep(Y0 + L * sin(T) - .04, Y0 + L * sin(T) + .04, h)) * smoothstep(.0, .05, fr) * smoothstep(1., .95, fr));
    }
    vec3 chao = terra * (ceuMedio * .75 + direta * (1. - sombra * .8) * .95);
    chao = mix(chao, mix(uBaixo, ceuMedio, .35) * .9 + astro * perto * .12 * uDia, exp(-v / (uChao * .11)));
    chao *= mix(1., .42, smoothstep(.55, 1.05, v / uChao));

    // Placas, da frente para o fundo. 'falta' é quanto ainda dá para ver através do que já foi desenhado.
    vec3 soma = vec3(0); float falta = 1.;
    for (int k = 0; k < ${FILEIRAS}; k++) {
      if (falta < .01) break;
      float zk = f / uS[k], a = (1. - Y0 - vv * zk) / (L * (sin(T) + vv * cos(T)));
      float alturaPx = L * sin(T) * uS[k] * 1.12, largPx = W * uS[k];
      float pe = step(a, 0.) * step(vv * zk, 1.);
      if (a > 1.05 || (a < 0. && pe < .5)) continue;
      float prof = zk + clamp(a, 0., 1.) * L * cos(T), cx = u * prof / W + float(uN[k]) * .5;
      vec4 m = mesa(k, floor(cx)); if (m.a < .5) continue;
      float fx = fract(cx), id = floor(cx) + float(uO[k]);
      float borda = smoothstep(.0, 1.2 / largPx, fx - .025) * smoothstep(.0, 1.2 / largPx, .975 - fx);
      float nevoa = exp(-uS[k] / (uChao * .13)) * .8;
      vec3 metal = (vec3(.62, .66, .72) * (ceuMedio * .8 + direta * .75) + .03);
      float realce = m.b * uFoco;
      // Estrutura: dois trilhos e os pés. É o que aparece onde ainda não há contrato.
      float trilhos = max(1. - smoothstep(.5, 1.3, abs(a - .16) * alturaPx), 1. - smoothstep(.5, 1.3, abs(a - .84) * alturaPx)) * borda;
      float pes = 1. - smoothstep(.4, 1.2, min(abs(fx - .2), abs(fx - .8)) * largPx);
      float viga = pes * step(a, .84) * step(0., a);
      float fio = max(max(trilhos, viga * .8), pes * pe) * mix(.08, .95, smoothstep(7., 24., alturaPx));
      vec3 ferro = mix(metal, vec3(1., .80, .30), realce);
      float vidro = borda * smoothstep(0., 1.2 / alturaPx, a) * smoothstep(0., 1.2 / alturaPx, 1. - a) * step(a, m.r + .001) * step(.004, m.r);
      // Vidro: azul escuro, reflexo do céu e o brilho do sol, com cada mesa um pouco torta.
      float j = caos(vec2(id, 3.)) - .5, jj = caos(vec2(id, 8.)) - .5;
      vec3 raio = normalize(vec3(u, -vv, 1.)), nor = normalize(vec3(j * .06 + (fx - .5) * .07, cos(T + jj * .05), -sin(T + jj * .05))), r = reflect(raio, nor);
      float fres = .20 + .55 * pow(1. - max(dot(-raio, nor), 0.), 3.);
      vec3 mira = vec3(sin(az) * cos(.92), sin(.92), cos(az) * cos(.92));
      float br = max(dot(r, normalize(mix(sol, mira, .72))), 0.);
      vec3 cel = vec3(.045, .085, .20) * (.35 + ceuMedio * 1.1 + direta * .7);
      cel += mix(uMeio, uAlto, clamp(r.y, 0., 1.)) * fres * (.72 + a * .4);
      cel += quente * uDia * (pow(br, 420.) * .85 + pow(br, 26.) * .3) * smoothstep(0., .18, uLuz);
      cel += vec3(.55, .65, 1.) * (1. - uDia) * (pow(br, 60.) * .42 + pow(br, 9.) * .10);
      float linhas = max(grade(fx * 3., largPx / 3., .7), grade(a * 2., alturaPx / 2., .7));
      float celulas = max(grade(fx * 12.6, largPx / 12.6, .35), grade(a * 6., alturaPx / 6., .35));
      cel = mix(cel, cel * .6 + metal * .4, celulas * .35); cel = mix(cel, metal * .85, linhas * .7);
      cel = mix(cel, vec3(1., .86, .48), m.g * .8);
      vec3 col = mix(ferro, cel, vidro); float al = max(vidro, fio * (1. - vidro));
      al = max(al, realce * borda * step(0., a) * step(a, 1.) * .5); col = mix(col, vec3(1., .80, .30), realce * (1. - vidro) * .6);
      col = mix(col, mix(uBaixo, ceuMedio, .4), nevoa);
      soma += col * al * falta; falta *= 1. - al;
    }
    chao = soma + chao * falta;
    c = mix(c, chao, smoothstep(-.6, .6, v));
  }
  cor = vec4(c + (caos(gl_FragCoord.xy) - .5) / 160., 1);
}`

const VERTICE = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`

export type Lote = { id: string; kwp: number; pronto: boolean }
type Obra = { de: number; para: number; inicio: number; dura: number; agora: number }
type Medida = { hor: number; topo: number; chao: number }

const junto = (v: number) => Math.max(0, Math.min(1, v))

export class Cena {
  /** Avisa onde o astro está, em pixels a partir do canto da tela desenhada. */
  aoMover: (x: number, y: number, raio: number) => void = () => {}
  gl: WebGL2RenderingContext | null
  private u: Record<string, WebGLUniformLocation | null> = {}
  private h = 12
  private lotes: Lote[] = []
  private obras = new Map<string, Obra>()
  private marcado?: string
  private foco = 0
  private largura = 0
  private altura = 0
  private alvo?: Medida
  private atual?: Medida
  private quadro = 0
  private antes = 0
  private mudo = matchMedia('(prefers-reduced-motion: reduce)')
  private olho = new ResizeObserver(() => this.medir())

  constructor(private tela: HTMLCanvasElement, private faixa: HTMLElement) {
    this.gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
    this.preparar()
    tela.addEventListener('webglcontextlost', this.perder)
    tela.addEventListener('webglcontextrestored', this.voltar)
    this.olho.observe(tela.parentElement!)
    this.olho.observe(faixa)
  }

  hora(h: number) { this.h = h; this.pedir() }

  terreno(lotes: Lote[]) {
    const primeira = !this.lotes.length
    this.lotes = lotes
    for (const l of lotes) {
      const o = this.obras.get(l.id)
      const para = l.pronto ? 1 : 0
      if (!o || primeira || this.mudo.matches) this.obras.set(l.id, { de: para, para, inicio: 0, dura: 1, agora: para })
      else if (o.para !== para) this.obras.set(l.id, { de: o.agora, para, inicio: performance.now(), dura: para ? Math.min(2200, 900 + l.kwp * 24) : 520, agora: o.agora })
    }
    this.pedir()
  }

  marcar(id?: string) { if (id) this.marcado = id; this.focoAlvo = id ? 1 : 0; this.pedir() }
  private focoAlvo = 0

  fim() {
    cancelAnimationFrame(this.quadro)
    this.olho.disconnect()
    this.tela.removeEventListener('webglcontextlost', this.perder)
    this.tela.removeEventListener('webglcontextrestored', this.voltar)
  }

  private perder = (e: Event) => e.preventDefault()
  private voltar = () => { this.preparar(); this.medir() }

  private preparar() {
    const gl = this.gl
    if (!gl) return
    const p = gl.createProgram()!
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
      const s = gl.createShader(tipo)!
      gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('A usina não pôde ser desenhada:', gl.getProgramInfoLog(p))
      this.gl = null
      return
    }
    gl.useProgram(p)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
    this.u = new Proxy(this.u, { get: (o, n: string) => (n in o ? o[n]! : (o[n] = gl.getUniformLocation(p, n))) })
  }

  private medir() {
    const t = this.tela.getBoundingClientRect(), f = this.faixa.getBoundingClientRect()
    if (!t.width || !f.height) return
    const topo = f.top - t.top
    this.alvo = { topo, hor: topo + f.height * 0.42, chao: f.height * 0.58 }
    const cresceu = t.height - this.altura
    // A medida anterior é guardada a partir de baixo, para a paisagem não pular quando a página muda de altura.
    if (this.atual && this.altura) { this.atual.topo += cresceu; this.atual.hor += cresceu }
    if (!this.atual || this.mudo.matches || t.width !== this.largura) this.atual = { ...this.alvo }
    this.largura = t.width; this.altura = t.height
    const esc = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.5e6 / (t.width * t.height)))
    const w = Math.round(t.width * esc), h = Math.round(t.height * esc)
    if (this.tela.width !== w || this.tela.height !== h) { this.tela.width = w; this.tela.height = h }
    cancelAnimationFrame(this.quadro)
    this.quadro = 0
    this.desenhar(performance.now())
  }

  private pedir() { this.quadro ||= requestAnimationFrame((t) => { this.quadro = 0; this.desenhar(t) }) }

  private desenhar(t: number) {
    const m = this.atual, alvo = this.alvo
    if (!m || !alvo) return
    const passo = this.mudo.matches ? 1 : 1 - Math.exp(-Math.min(50, Math.max(1, t - this.antes)) / 95)
    this.antes = t
    let mexendo = false
    for (const k of ['hor', 'topo', 'chao'] as const) {
      if (Math.abs(alvo[k] - m[k]) < 0.3) m[k] = alvo[k]
      else { m[k] += (alvo[k] - m[k]) * passo; mexendo = true }
    }
    if (Math.abs(this.focoAlvo - this.foco) < 0.01) this.foco = this.focoAlvo
    else { this.foco += (this.focoAlvo - this.foco) * passo; mexendo = true }
    for (const o of this.obras.values()) {
      if (o.agora === o.para) continue
      o.agora = o.de + (o.para - o.de) * junto((t - o.inicio) / o.dura)
      mexendo = true
    }
    const c = ceu(this.h)
    const raio = Math.max(17, Math.min(32, m.chao * 0.17))
    const x = MARGEM + c.x * (this.largura - 2 * MARGEM)
    const y = m.hor - c.y * (m.hor - m.topo - raio - 6)
    this.aoMover(x, y, raio)
    if (this.gl) this.pintar(this.gl, c, m, x, y, raio)
    else this.tela.parentElement!.style.background = `linear-gradient(${[c.alto, c.meio, c.baixo].map((k) => `rgb(${k.join(' ')})`).join(',')})`
    if (mexendo) this.pedir()
  }

  private pintar(gl: WebGL2RenderingContext, c: ReturnType<typeof ceu>, m: Medida, x: number, y: number, raio: number) {
    const u = this.u
    const escalas = Array.from({ length: FILEIRAS }, (_, k) => m.chao * 0.66 * 0.69 ** k)
    const cabem = escalas.map((s) => Math.ceil(this.largura / (s * LARGURA)) + 1)
    const inicios = cabem.map((_, k) => cabem.slice(0, k).reduce((a, b) => a + b, 0))
    const total = inicios.at(-1)! + cabem.at(-1)!
    const soma = this.lotes.reduce((s, l) => s + l.kwp, 0)
    // Quantos kWp cada mesa representa: o menor valor em que a soma dos clientes cabe no terreno.
    const unidade = [1, 1.5, 2, 3, 5, 8].find((k) => soma / k + this.lotes.length < total) ?? 12
    const mesas = new Uint8Array(total * 4)
    let i = 0
    for (const l of this.lotes) {
      const n = Math.max(1, Math.round(l.kwp / unidade)), o = this.obras.get(l.id)!, frente = o.agora * (n + 16)
      for (let k = 0; k < n && i < total; k++, i++) {
        const cheia = junto((frente - k) / 4)
        mesas.set([cheia * 255, o.para ? cheia * junto(1 - (frente - k - 4) / 12) * 255 : 0, l.id === this.marcado ? 255 : 0, 255], i * 4)
      }
    }
    gl.viewport(0, 0, this.tela.width, this.tela.height)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, total, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, mesas)
    const cor = (n: string, v: number[]) => gl.uniform3f(u[n]!, v[0]! / 255, v[1]! / 255, v[2]! / 255)
    cor('uAlto', c.alto); cor('uMeio', c.meio); cor('uBaixo', c.baixo)
    gl.uniform2f(u.uTam!, this.largura, this.altura)
    gl.uniform2f(u.uAstro!, x, y)
    gl.uniform1f(u.uEsc!, this.tela.width / this.largura)
    gl.uniform1f(u.uHor!, m.hor); gl.uniform1f(u.uChao!, m.chao); gl.uniform1f(u.uRaio!, raio)
    gl.uniform1f(u.uLuz!, c.luz); gl.uniform1f(u.uDia!, c.dia); gl.uniform1f(u.uFoco!, this.foco)
    gl.uniform1fv(u.uS!, escalas); gl.uniform1iv(u.uN!, cabem); gl.uniform1iv(u.uO!, inicios)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/** Espaço nas pontas do controle. É metade da largura do botão invisível, em `.usina input`. */
export const MARGEM = 40
