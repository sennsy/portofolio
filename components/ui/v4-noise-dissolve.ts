/**
 * Lightweight monochrome WebGL2 Noise Dissolve transition overlay for
 * #hero <-> #portfolio (IMMSZKYY noir palette, lazy init, idle 0% CPU/GPU).
 *
 * Adapted from NoiseDissolveReveal:
 * - 3-octave fBm (instead of 5) + capped internal resolution for low GPU load
 * - Bi-phase choreography: swirls closed over the cut (0..26%) then tears
 *   open from the center outward (26..100%) with zero harsh black flash
 * - Crisp monochrome silver-white fibrous rim along the tear contour
 * - Automatic CSS opacity fallback if WebGL2 is unavailable or context is lost
 * - Fully skipped when prefers-reduced-motion is enabled
 */

export interface NoiseDissolveOptions {
  isMobile: boolean
  /** Veil hex color (defaults to IMMSZKYY obsidian #0a0a0c) */
  veilColor?: string
  /** Torn fibrous edge tint (defaults to monochrome silver #ececf0) */
  edgeColor?: string
}

export interface NoiseDissolveController {
  play: (direction: 1 | -1) => void
  stop: () => void
  destroy: () => void
}

/** Asymmetric tear curve: deliberate nucleation, fast runaway release. */
export function tearEase(t: number): number {
  const p = Math.min(1, Math.max(0, t))
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 2.35) / 2
}

function parseHex(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [0.04, 0.04, 0.047]
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ]
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = (a_pos + 1.0) * 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

// 3-octave value-noise fBm with fibrous mid-range stretch + silver tear edge rim.
const FRAG_SRC = `#version 300 es
precision mediump float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform vec3 u_color;
uniform vec3 u_edge;
uniform float u_progress; // 0 = solid veil, 1 = completely open
uniform float u_scale;
uniform float u_soft;
uniform float u_bias;
uniform float u_seed;
uniform float u_dir; // +1 forward (center-out), -1 reverse

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + u_seed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 3; i++) {
    sum += amp * noise(p);
    norm += amp;
    p *= 2.07;
    amp *= 0.5;
  }
  return sum / norm;
}

void main() {
  float m = min(u_res.x, u_res.y);
  vec2 p = (v_uv * u_res) / max(m, 1.0);

  // Subtle vertical drift aligned to scroll direction for tactile continuity
  p.y += u_dir * (1.0 - u_progress) * 0.14;

  float n = fbm(p * u_scale);
  n = smoothstep(0.24, 0.76, n);

  vec2 d2 = (v_uv - 0.5) * vec2(
    max(u_res.x / max(u_res.y, 1.0), 1.0),
    max(u_res.y / max(u_res.x, 1.0), 1.0)
  );
  float d = clamp(length(d2) * 1.41421, 0.0, 1.0);

  float t = mix(-u_soft - 0.03, 1.0 + u_soft + 0.03, u_progress);
  float thr = t * (1.0 + u_bias) - u_bias * d;

  float bodyAlpha = smoothstep(thr - u_soft, thr + u_soft, n);

  // Delicate monochrome silver rim tracing the active tear contour
  float dist = abs(n - thr);
  float rimMask = 1.0 - smoothstep(0.0, u_soft * 2.6 + 0.032, dist);
  float midGate = smoothstep(0.0, 0.09, u_progress) * smoothstep(0.0, 0.12, 1.0 - u_progress);
  float rimStrength = rimMask * midGate * 0.44;

  vec3 col = mix(u_color, u_edge, rimStrength);
  float alpha = clamp(max(bodyAlpha, rimStrength * 0.85), 0.0, 1.0);

  fragColor = vec4(col, alpha);
}`

interface GlResources {
  gl: WebGL2RenderingContext
  prog: WebGLProgram
  vs: WebGLShader
  fs: WebGLShader
  buf: WebGLBuffer
  posAttr: number
  loc: {
    res: WebGLUniformLocation | null
    color: WebGLUniformLocation | null
    edge: WebGLUniformLocation | null
    progress: WebGLUniformLocation | null
    scale: WebGLUniformLocation | null
    soft: WebGLUniformLocation | null
    bias: WebGLUniformLocation | null
    seed: WebGLUniformLocation | null
    dir: WebGLUniformLocation | null
  }
}

export function createNoiseDissolveController(
  opts: NoiseDissolveOptions
): NoiseDissolveController {
  const {
    isMobile,
    veilColor = '#0a0a0c',
    edgeColor = '#ececf0',
  } = opts

  const [cr, cg, cb] = parseHex(veilColor)
  const [er, eg, eb] = parseHex(edgeColor)

  const durationMs = isMobile ? 600 : 780
  const closeRatio = 0.26
  const noiseScale = isMobile ? 4.8 : 5.8
  const softness = 0.022
  const centerBias = 0.22
  // Lightweight internal scale: 0.72x on mobile, max 1.0x on desktop
  const resScale = isMobile ? 0.72 : Math.min(window.devicePixelRatio || 1, 1.0)

  let root: HTMLDivElement | null = null
  let canvas: HTMLCanvasElement | null = null
  let fallbackVeil: HTMLDivElement | null = null
  let glRes: GlResources | null = null
  let glFailed = false
  let ro: ResizeObserver | null = null
  let rafId = 0
  let fallbackTimer: number | null = null
  let destroyed = false
  let seed = 3.1

  const ensureDom = () => {
    if (root || destroyed || typeof document === 'undefined') return
    root = document.createElement('div')
    root.className = 'v4-noise-overlay'
    root.setAttribute('aria-hidden', 'true')
    root.style.setProperty('--v4-ndr-bg', veilColor)
    root.dataset.active = 'false'
    document.body.appendChild(root)
  }

  const resizeCanvas = () => {
    if (!canvas || !glRes) return
    const vw = window.innerWidth || 1
    const vh = window.innerHeight || 1
    const w = Math.max(1, Math.round(vw * resScale))
    const h = Math.max(1, Math.round(vh * resScale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    glRes.gl.viewport(0, 0, canvas.width, canvas.height)
  }

  const ensureFallback = () => {
    ensureDom()
    if (!root || fallbackVeil) return
    fallbackVeil = document.createElement('div')
    fallbackVeil.className = 'v4-noise-fallback'
    root.appendChild(fallbackVeil)
  }

  const onContextLost = (e: Event) => {
    e.preventDefault()
    glFailed = true
    glRes = null
    ensureFallback()
  }

  const initGl = (): boolean => {
    if (glRes) return true
    if (glFailed) return false
    ensureDom()
    if (!root) return false

    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.className = 'v4-noise-canvas'
      canvas.addEventListener('webglcontextlost', onContextLost)
      root.appendChild(canvas)
    }

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    })
    if (!gl) {
      glFailed = true
      canvas.remove()
      canvas = null
      ensureFallback()
      return false
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)
      if (!s) return null
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s)
        return null
      }
      return s
    }

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC)
    const prog = gl.createProgram()
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs)
      if (fs) gl.deleteShader(fs)
      if (prog) gl.deleteProgram(prog)
      glFailed = true
      canvas.remove()
      canvas = null
      ensureFallback()
      return false
    }

    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      glFailed = true
      canvas.remove()
      canvas = null
      ensureFallback()
      return false
    }

    const buf = gl.createBuffer()
    if (!buf) {
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      glFailed = true
      canvas.remove()
      canvas = null
      ensureFallback()
      return false
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )

    const u = (name: string) => gl.getUniformLocation(prog, name)
    glRes = {
      gl,
      prog,
      vs,
      fs,
      buf,
      posAttr: gl.getAttribLocation(prog, 'a_pos'),
      loc: {
        res: u('u_res'),
        color: u('u_color'),
        edge: u('u_edge'),
        progress: u('u_progress'),
        scale: u('u_scale'),
        soft: u('u_soft'),
        bias: u('u_bias'),
        seed: u('u_seed'),
        dir: u('u_dir'),
      },
    }

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resizeCanvas)
      ro.observe(root)
    }
    resizeCanvas()
    return true
  }

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer)
      fallbackTimer = null
    }
    if (glRes) {
      const { gl } = glRes
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    if (fallbackVeil) {
      fallbackVeil.dataset.state = 'idle'
    }
    if (root) {
      root.dataset.active = 'false'
    }
  }

  const playFallback = () => {
    ensureFallback()
    if (!root || !fallbackVeil) return
    stop()
    root.dataset.active = 'true'
    fallbackVeil.dataset.state = 'in'
    fallbackTimer = window.setTimeout(() => {
      if (fallbackVeil) fallbackVeil.dataset.state = 'out'
      fallbackTimer = window.setTimeout(() => {
        stop()
      }, 320)
    }, Math.round(durationMs * closeRatio))
  }

  const play = (direction: 1 | -1) => {
    if (destroyed) return
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    if (!initGl() || !glRes || !root) {
      playFallback()
      return
    }

    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }

    resizeCanvas()
    seed = (seed + 4.37 + Math.random() * 2.1) % 16.0
    root.dataset.active = 'true'

    const startAt = performance.now()
    const { gl, prog, buf, posAttr, loc } = glRes

    const frame = (now: number) => {
      if (destroyed || !glRes) return
      const raw = Math.min(1, Math.max(0, (now - startAt) / durationMs))

      // Bi-phase progress:
      // 0..closeRatio -> seals closed (u_progress 1 -> 0) over the page switch
      // closeRatio..1 -> tears open outward (u_progress 0 -> 1) revealing destination
      let uProgress: number
      if (raw < closeRatio) {
        const k = raw / closeRatio
        uProgress = 1 - k * k * (3 - 2 * k)
      } else {
        const k = (raw - closeRatio) / (1 - closeRatio)
        uProgress = tearEase(k)
      }

      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(posAttr)
      gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0)

      gl.uniform2f(loc.res, canvas!.width, canvas!.height)
      gl.uniform3f(loc.color, cr, cg, cb)
      gl.uniform3f(loc.edge, er, eg, eb)
      gl.uniform1f(loc.progress, uProgress)
      gl.uniform1f(loc.scale, noiseScale)
      gl.uniform1f(loc.soft, softness)
      gl.uniform1f(loc.bias, centerBias)
      gl.uniform1f(loc.seed, seed)
      gl.uniform1f(loc.dir, direction)

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      if (raw >= 1) {
        stop()
        return
      }
      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
  }

  const destroy = () => {
    destroyed = true
    stop()
    ro?.disconnect()
    ro = null
    if (canvas) {
      canvas.removeEventListener('webglcontextlost', onContextLost)
    }
    if (glRes) {
      const { gl, prog, vs, fs, buf } = glRes
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteBuffer(buf)
      glRes = null
    }
    root?.remove()
    root = null
    canvas = null
    fallbackVeil = null
  }

  return { play, stop, destroy }
}
