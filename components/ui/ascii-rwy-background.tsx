'use client'

import { useEffect, useRef } from 'react'

export interface AsciiRwyBackgroundProps {
  /** Primary word rendered as the crisp grey ASCII luminance sculpture */
  text?: string
  /** Optional subtitle accent woven below the primary ASCII wordmark */
  subtext?: string
  /** Grid cell size in CSS pixels */
  cellSize?: number
  /** Extra classes on the fixed canvas container */
  className?: string
}

const ASCII_RECIPE = {
  bgColor: '#111112',
  cellSize: 8,
  charSet: ' .:-=+*#%@',
  contrast: 122,
  edgeEmphasis: 34,
  pfx: {
    vignette: { enabled: true, intensity: 58 },
    scanLines: { enabled: true, intensity: 40 },
    bloom: { enabled: true, intensity: 22 },
    glitch: { enabled: true, intensity: 18 },
    filmDust: { enabled: true, intensity: 18 },
  },
  animIntensity: 55,
} as const

interface CellData {
  cx: number
  cy: number
  baseLum: number
  charIdx: number
  isEdge: boolean
  seed: number
}

interface DustSpec {
  x: number
  y: number
  r: number
  alpha: number
  vx: number
  vy: number
  len: number
  angle: number
}

/**
 * Pure neutral-grey monochrome Canvas2D "rwy" ASCII-art background featuring
 * high-clarity "IMMSZKYY" typography with Sobel edge emphasis, subtle CRT flicker,
 * scanlines, monochrome bloom, occasional glitch slices, film dust, and vignette.
 */
export function AsciiRwyBackground({
  text = 'IMMSZKYY',
  subtext = 'GRAPHIC DESIGN STUDIO',
  cellSize = ASCII_RECIPE.cellSize,
  className = '',
}: AsciiRwyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    const srcCanvas = document.createElement('canvas')
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true })
    const baseCanvas = document.createElement('canvas')
    const baseCtx = baseCanvas.getContext('2d')
    const scanCanvas = document.createElement('canvas')
    const scanCtx = scanCanvas.getContext('2d')
    const bloomCanvas = document.createElement('canvas')
    const bloomCtx = bloomCanvas.getContext('2d')

    if (!srcCtx || !baseCtx || !scanCtx || !bloomCtx) return

    let width = 0
    let height = 0
    let dpr = 1
    let activeCellSize = cellSize
    let cells: CellData[] = []
    let brightCells: CellData[] = []
    let dust: DustSpec[] = []
    let rafId = 0
    let lastFrameTime = 0
    let frameCount = 0

    const chars = ASCII_RECIPE.charSet
    const charLen = chars.length
    const contrastFactor = ASCII_RECIPE.contrast / 100
    const edgeWeight = ASCII_RECIPE.edgeEmphasis / 100

    const drawSourceComposition = (w: number, h: number) => {
      srcCanvas.width = w
      srcCanvas.height = h

      // Clean near-black field so the grey "IMMSZKYY" ASCII letters read with razor clarity
      srcCtx.fillStyle = '#040404'
      srcCtx.fillRect(0, 0, w, h)

      // Subtle neutral grey ambient band behind the centerpiece
      const g1 = srcCtx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        w * 0.02,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.52
      )
      g1.addColorStop(0, 'rgba(72, 72, 72, 0.24)')
      g1.addColorStop(0.55, 'rgba(34, 34, 34, 0.1)')
      g1.addColorStop(1, 'rgba(4, 4, 4, 0)')
      srcCtx.fillStyle = g1
      srcCtx.fillRect(0, 0, w, h)

      // Fit primary "IMMSZKYY" cleanly inside 88% of viewport width for crisp letterforms
      const refSize = 100
      srcCtx.textAlign = 'center'
      srcCtx.textBaseline = 'middle'
      srcCtx.font = `900 ${refSize}px "Inter", "Poppins", sans-serif`
      const measured = Math.max(1, srcCtx.measureText(text).width)
      const mainSize = Math.max(
        11,
        Math.min((w * 0.88 * refSize) / measured, h * 0.44)
      )

      // Primary crisp grey "IMMSZKYY" sculpture
      srcCtx.font = `900 ${Math.round(mainSize)}px "Inter", "Poppins", sans-serif`
      const textGrad = srcCtx.createLinearGradient(
        w * 0.06,
        h * 0.36,
        w * 0.94,
        h * 0.64
      )
      textGrad.addColorStop(0, '#c8c8c8')
      textGrad.addColorStop(0.5, '#ffffff')
      textGrad.addColorStop(1, '#c8c8c8')
      srcCtx.fillStyle = textGrad
      srcCtx.fillText(text, w * 0.5, h * 0.5)

      // Subtle crisp stroke for sharp letter edges in Sobel edge emphasis
      srcCtx.lineWidth = Math.max(0.8, mainSize * 0.025)
      srcCtx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
      srcCtx.strokeText(text, w * 0.5, h * 0.5)

      // Quiet monochrome subtitle bar below the main wordmark
      const subSize = Math.max(4.5, Math.min(mainSize * 0.22, 11))
      srcCtx.font = `700 ${subSize.toFixed(1)}px "IBM Plex Mono", monospace`
      srcCtx.fillStyle = 'rgba(195, 195, 195, 0.6)'
      srcCtx.fillText(subtext, w * 0.5, h * 0.5 + mainSize * 0.72)
    }

    const buildGridAndBase = () => {
      const cols = Math.ceil(width / activeCellSize)
      const rows = Math.ceil(height / activeCellSize)

      drawSourceComposition(cols, rows)
      const imgData = srcCtx.getImageData(0, 0, cols, rows).data

      const lumBuf = new Float32Array(cols * rows)
      for (let i = 0; i < cols * rows; i++) {
        const idx = i * 4
        const r = imgData[idx]
        const g = imgData[idx + 1]
        const b = imgData[idx + 2]
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
        lum = Math.max(0, Math.min(1, (lum - 0.48) * contrastFactor + 0.48))
        lumBuf[i] = lum
      }

      cells = []
      brightCells = []
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col
          const l = lumBuf[i]
          let edge = 0
          if (col > 0 && col < cols - 1 && row > 0 && row < rows - 1) {
            const gx =
              -lumBuf[(row - 1) * cols + (col - 1)] +
              lumBuf[(row - 1) * cols + (col + 1)] -
              2 * lumBuf[row * cols + (col - 1)] +
              2 * lumBuf[row * cols + (col + 1)] -
              lumBuf[(row + 1) * cols + (col - 1)] +
              lumBuf[(row + 1) * cols + (col + 1)]
            const gy =
              -lumBuf[(row - 1) * cols + (col - 1)] -
              2 * lumBuf[(row - 1) * cols + col] -
              lumBuf[(row - 1) * cols + (col + 1)] +
              lumBuf[(row + 1) * cols + (col - 1)] +
              2 * lumBuf[(row + 1) * cols + col] +
              lumBuf[(row + 1) * cols + (col + 1)]
            edge = Math.min(1, Math.hypot(gx, gy) * 0.52)
          }

          const combined = Math.min(1, l + edge * edgeWeight)
          const charIdx = Math.min(
            charLen - 1,
            Math.max(0, Math.floor(combined * (charLen - 1)))
          )

          const cell: CellData = {
            cx: col * activeCellSize + activeCellSize * 0.5,
            cy: row * activeCellSize + activeCellSize * 0.5,
            baseLum: combined,
            charIdx,
            isEdge: edge > 0.24,
            seed: Math.random() * 1000,
          }
          cells.push(cell)
          if (combined > 0.14) {
            brightCells.push(cell)
          }
        }
      }

      // Pre-bake clean pure-grey monochrome ASCII canvas
      baseCanvas.width = width
      baseCanvas.height = height
      baseCtx.fillStyle = ASCII_RECIPE.bgColor
      baseCtx.fillRect(0, 0, width, height)

      // Subtle architectural 34px grid lines matching Immszkyy's visual language
      baseCtx.strokeStyle = 'rgba(255, 255, 255, 0.024)'
      baseCtx.lineWidth = 1
      baseCtx.beginPath()
      for (let gx = 0; gx < width; gx += 34) {
        baseCtx.moveTo(gx + 0.5, 0)
        baseCtx.lineTo(gx + 0.5, height)
      }
      for (let gy = 0; gy < height; gy += 34) {
        baseCtx.moveTo(0, gy + 0.5)
        baseCtx.lineTo(width, gy + 0.5)
      }
      baseCtx.stroke()

      baseCtx.font = `700 ${Math.round(activeCellSize * 0.96)}px "IBM Plex Mono", ui-monospace, monospace`
      baseCtx.textAlign = 'center'
      baseCtx.textBaseline = 'middle'

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i]
        const glyph = chars[c.charIdx]
        if (glyph === ' ') continue

        // Strong contrast separation: dim quiet noise outside letters, crisp readable grey on "IMMSZKYY"
        const isLetterBody = c.baseLum > 0.24
        const alpha = isLetterBody
          ? Math.min(0.56, 0.18 + c.baseLum * 0.34 + (c.isEdge ? 0.1 : 0))
          : 0.045 + c.baseLum * 0.12
        const gray = isLetterBody
          ? Math.round(158 + c.baseLum * 64)
          : Math.round(115 + c.baseLum * 45)
        baseCtx.fillStyle = `rgba(${gray}, ${gray}, ${gray}, ${alpha.toFixed(3)})`
        baseCtx.fillText(glyph, c.cx, c.cy)
      }

      // Pure monochrome bloom buffer
      const bw = Math.max(64, Math.round(width * 0.22))
      const bh = Math.max(64, Math.round(height * 0.22))
      bloomCanvas.width = bw
      bloomCanvas.height = bh
      bloomCtx.clearRect(0, 0, bw, bh)
      bloomCtx.filter = 'blur(7px)'
      bloomCtx.drawImage(baseCanvas, 0, 0, bw, bh)
      bloomCtx.filter = 'none'

      // Pre-bake neutral scanlines + vignette
      scanCanvas.width = width
      scanCanvas.height = height
      scanCtx.clearRect(0, 0, width, height)

      if (ASCII_RECIPE.pfx.scanLines.enabled) {
        const scanAlpha = (ASCII_RECIPE.pfx.scanLines.intensity / 100) * 0.22
        scanCtx.fillStyle = `rgba(0, 0, 0, ${scanAlpha.toFixed(3)})`
        for (let y = 0; y < height; y += 3) {
          scanCtx.fillRect(0, y, width, 1)
        }
      }

      if (ASCII_RECIPE.pfx.vignette.enabled) {
        const vigAlpha = (ASCII_RECIPE.pfx.vignette.intensity / 100) * 0.85
        const vig = scanCtx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.26,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.8
        )
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)')
        vig.addColorStop(0.68, `rgba(10, 10, 10, ${(vigAlpha * 0.34).toFixed(3)})`)
        vig.addColorStop(1, `rgba(6, 6, 6, ${vigAlpha.toFixed(3)})`)
        scanCtx.fillStyle = vig
        scanCtx.fillRect(0, 0, width, height)
      }

      // Pure neutral-grey film dust specks
      const dustCount = Math.round(
        (ASCII_RECIPE.pfx.filmDust.intensity / 100) * (width < 640 ? 18 : 34)
      )
      dust = Array.from({ length: dustCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.1,
        alpha: 0.05 + Math.random() * 0.12,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.22,
        len: Math.random() > 0.8 ? 5 + Math.random() * 8 : 0,
        angle: Math.random() * Math.PI,
      }))
    }

    const renderFrame = (now: number) => {
      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.drawImage(baseCanvas, 0, 0, width, height)

      // Pure grey monochrome flicker pass over active "IMMSZKYY" cells
      if (!reducedMotion && brightCells.length > 0) {
        const flickerCount = Math.min(
          brightCells.length,
          Math.round(
            brightCells.length *
              (ASCII_RECIPE.animIntensity / 100) *
              0.15
          )
        )
        ctx.font = `700 ${Math.round(activeCellSize * 0.96)}px "IBM Plex Mono", ui-monospace, monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        for (let i = 0; i < flickerCount; i++) {
          const idx =
            Math.floor(
              ((Math.sin(now * 0.004 + i * 19.37) + 1) * 0.5) *
                brightCells.length
            ) % brightCells.length
          const c = brightCells[idx]
          const jitter = Math.sin(now * 0.018 + c.seed)
          const nextIdx = Math.max(
            2,
            Math.min(
              charLen - 1,
              c.charIdx + (jitter > 0.35 ? 1 : jitter < -0.35 ? -1 : 0)
            )
          )
          ctx.fillStyle = ASCII_RECIPE.bgColor
          ctx.fillRect(
            c.cx - activeCellSize * 0.5,
            c.cy - activeCellSize * 0.5,
            activeCellSize,
            activeCellSize
          )

          const pulse = jitter > 0.55 ? 0.14 : jitter < -0.55 ? -0.06 : 0.03
          const alpha = Math.max(
            0.14,
            Math.min(0.62, 0.2 + c.baseLum * 0.32 + pulse)
          )
          const gray = jitter > 0.65 ? 216 : 186
          ctx.fillStyle = `rgba(${gray}, ${gray}, ${gray}, ${alpha.toFixed(3)})`
          ctx.fillText(chars[nextIdx], c.cx, c.cy)
        }
      }

      // Monochrome bloom pass
      if (ASCII_RECIPE.pfx.bloom.enabled) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = (ASCII_RECIPE.pfx.bloom.intensity / 100) * 0.45
        ctx.drawImage(bloomCanvas, 0, 0, width, height)
        ctx.restore()
      }

      // Subtle monochrome horizontal glitch slice
      if (
        !reducedMotion &&
        ASCII_RECIPE.pfx.glitch.enabled &&
        frameCount % 10 === 0 &&
        Math.random() < 0.38
      ) {
        const slices = 1 + Math.floor(Math.random() * 2)
        const maxShift = (ASCII_RECIPE.pfx.glitch.intensity / 100) * 22
        for (let s = 0; s < slices; s++) {
          const sy = Math.floor(Math.random() * height)
          const sh = Math.floor(4 + Math.random() * 12)
          const dx = (Math.random() - 0.5) * 2 * maxShift
          ctx.drawImage(baseCanvas, 0, sy, width, sh, dx, sy, width, sh)
          ctx.fillStyle = 'rgba(200, 200, 200, 0.07)'
          ctx.fillRect(0, sy, width, 1)
        }
      }

      // Monochrome film dust
      if (ASCII_RECIPE.pfx.filmDust.enabled) {
        ctx.strokeStyle = 'rgba(210, 210, 210, 0.12)'
        ctx.lineWidth = 0.75
        for (let i = 0; i < dust.length; i++) {
          const d = dust[i]
          if (!reducedMotion) {
            d.x = (d.x + d.vx + width) % width
            d.y = (d.y + d.vy + height) % height
          }
          ctx.fillStyle = `rgba(215, 215, 215, ${d.alpha.toFixed(3)})`
          if (d.len > 0) {
            ctx.beginPath()
            ctx.moveTo(d.x, d.y)
            ctx.lineTo(
              d.x + Math.cos(d.angle) * d.len,
              d.y + Math.sin(d.angle) * d.len
            )
            ctx.stroke()
          } else {
            ctx.fillRect(d.x, d.y, d.r, d.r)
          }
        }
      }

      ctx.drawImage(scanCanvas, 0, 0, width, height)
      ctx.restore()
    }

    const resize = () => {
      const nextW = window.innerWidth
      const nextH = window.innerHeight
      if (!nextW || !nextH) return
      if (Math.abs(nextW - width) < 2 && Math.abs(nextH - height) < 60) return

      width = nextW
      height = nextH
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      activeCellSize = width < 640 ? 7 : cellSize

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      buildGridAndBase()
      renderFrame(performance.now())
    }

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (document.hidden) return
      const minInterval = 1000 / 18
      if (now - lastFrameTime < minInterval) return
      lastFrameTime = now
      frameCount++
      renderFrame(now)
    }

    resize()
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick)
    }

    let resizeTimer: number | undefined
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(resize, 150)
    }
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
    }
  }, [text, subtext, cellSize])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 h-full w-full ${className}`.trim()}
    />
  )
}

export default AsciiRwyBackground
