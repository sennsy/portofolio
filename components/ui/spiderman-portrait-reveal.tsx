'use client'

import { useEffect, useRef, useState } from 'react'

export interface SpidermanPortraitRevealProps {
  src: string
  /** User-provided transparent clown/alter-ego portrait path */
  spidermanSrc?: string
  alt: string
  width?: number
  height?: number
  /** Only enable cursor reveal once the real portrait has appeared */
  active: boolean
  /** Disable opening when hovering interactive UI elements outside the portrait */
  disabled?: boolean
  reducedMotion?: boolean
  /** Reports active reveal radius in px (0 when hidden) so the cursor ring can match it */
  onRevealChange?: (radius: number) => void
  className?: string
}

const DEFAULT_SPIDERMAN_SRC = './assets/clown-portrait.webp'

const MIN_REVEAL_RADIUS_PX = 76
const MAX_REVEAL_RADIUS_PX = 132
const REVEAL_RADIUS_RATIO = 0.28
const HOVER_PAD_PX = 24

function computeRevealRadius(rectWidth: number): number {
  return Math.min(
    MAX_REVEAL_RADIUS_PX,
    Math.max(MIN_REVEAL_RADIUS_PX, Math.round(rectWidth * REVEAL_RADIUS_RATIO))
  )
}

/**
 * Circular spotlight reveal sized to clearly frame the clown cutout
 * around the cursor/touch when hovering near the subject portrait.
 */
export function SpidermanPortraitReveal({
  src,
  spidermanSrc = DEFAULT_SPIDERMAN_SRC,
  alt,
  width = 733,
  height = 1099,
  active,
  disabled = false,
  reducedMotion = false,
  onRevealChange,
  className = '',
}: SpidermanPortraitRevealProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const baseLayerRef = useRef<HTMLDivElement | null>(null)
  const revealLayerRef = useRef<HTMLDivElement | null>(null)
  const revealImgRef = useRef<HTMLImageElement | null>(null)
  const [revealReady, setRevealReady] = useState(false)
  const onRevealChangeRef = useRef(onRevealChange)
  onRevealChangeRef.current = onRevealChange

  useEffect(() => {
    setRevealReady(false)
    const img = revealImgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      setRevealReady(true)
    }
  }, [spidermanSrc])

  useEffect(() => {
    const clearEffects = () => {
      if (baseLayerRef.current) {
        baseLayerRef.current.style.webkitMaskImage = 'none'
        baseLayerRef.current.style.maskImage = 'none'
      }
      if (revealLayerRef.current) {
        revealLayerRef.current.style.opacity = '0'
        revealLayerRef.current.style.webkitMaskImage = 'none'
        revealLayerRef.current.style.maskImage = 'none'
      }
    }

    if (!active || reducedMotion || disabled || !revealReady) {
      onRevealChangeRef.current?.(0)
      clearEffects()
      return
    }
    const root = rootRef.current
    const baseEl = baseLayerRef.current
    const revealEl = revealLayerRef.current
    if (!root || !baseEl || !revealEl) return

    clearEffects()

    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0
    let targetR = 0
    let curR = 0
    let lastReportedR = 0
    let inside = false
    let hasInit = false
    let rafId = 0
    let lastNow = performance.now()

    const reportRadius = (r: number) => {
      if (r === lastReportedR) return
      lastReportedR = r
      onRevealChangeRef.current?.(r)
    }

    const closeSpotlight = () => {
      inside = false
      targetR = 0
      reportRadius(0)
      startLoop()
    }

    const updateFromPoint = (clientX: number, clientY: number) => {
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const isNear =
        clientX >= rect.left - HOVER_PAD_PX &&
        clientX <= rect.right + HOVER_PAD_PX &&
        clientY >= rect.top - HOVER_PAD_PX &&
        clientY <= rect.bottom + HOVER_PAD_PX

      if (!isNear) {
        closeSpotlight()
        return
      }

      const lx = clientX - rect.left
      const ly = clientY - rect.top
      targetX = lx
      targetY = ly
      if (!hasInit) {
        curX = lx
        curY = ly
        hasInit = true
      }
      const nextR = computeRevealRadius(rect.width)
      inside = true
      targetR = nextR
      reportRadius(nextR)
      startLoop()
    }

    const onPointerMove = (e: PointerEvent) => {
      updateFromPoint(e.clientX, e.clientY)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        updateFromPoint(e.clientX, e.clientY)
      }
    }

    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        closeSpotlight()
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now

      const posDamp = 1 - Math.exp(-28 * dt)
      const radDamp = 1 - Math.exp((inside ? -16 : -18) * dt)

      curX += (targetX - curX) * posDamp
      curY += (targetY - curY) * posDamp
      curR += (targetR - curR) * radDamp

      if (curR < 0.4 && targetR === 0) {
        curR = 0
        clearEffects()
        rafId = 0
        return
      }

      const cx = curX.toFixed(1)
      const cy = curY.toFixed(1)
      const r = curR.toFixed(1)
      const inner = Math.max(0, curR - 0.75).toFixed(1)

      // Symmetric radial masks ensure identical GPU compositing on both layers without clip-path flicker
      const baseCutoutGrad = `radial-gradient(circle ${r}px at ${cx}px ${cy}px, transparent 0px, transparent ${inner}px, #000 ${r}px)`
      baseEl.style.webkitMaskImage = baseCutoutGrad
      baseEl.style.maskImage = baseCutoutGrad

      const revealGrad = `radial-gradient(circle ${r}px at ${cx}px ${cy}px, #000 0px, #000 ${inner}px, transparent ${r}px)`
      revealEl.style.opacity = '1'
      revealEl.style.webkitMaskImage = revealGrad
      revealEl.style.maskImage = revealGrad

      rafId = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (rafId) return
      lastNow = performance.now()
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerEnd, { passive: true })
    window.addEventListener('pointercancel', onPointerEnd, { passive: true })
    window.addEventListener('pointerleave', closeSpotlight)
    window.addEventListener('touchend', closeSpotlight, { passive: true })
    window.addEventListener('touchcancel', closeSpotlight, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      reportRadius(0)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      window.removeEventListener('pointerleave', closeSpotlight)
      window.removeEventListener('touchend', closeSpotlight)
      window.removeEventListener('touchcancel', closeSpotlight)
    }
  }, [active, disabled, reducedMotion, revealReady])

  const maskBottomStyle: React.CSSProperties = {
    WebkitMaskImage:
      'linear-gradient(to bottom, #000 0%, #000 86%, transparent 100%)',
    maskImage:
      'linear-gradient(to bottom, #000 0%, #000 86%, transparent 100%)',
  }

  return (
    <div
      ref={rootRef}
      className={`relative isolate h-full w-full drop-shadow-[0_0_42px_rgba(255,255,255,0.14)] ${className}`}
    >
      <div style={maskBottomStyle} className="relative h-full w-full">
        {/* z-0: Base original portrait — cleanly masked out inside the spotlight circle */}
        <div ref={baseLayerRef} className="relative z-0 h-full w-full">
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="block h-full w-full select-none object-contain object-bottom"
          />
        </div>

        {/* z-10: Clown reveal portrait — eager loaded and masked to the exact inverse spotlight circle */}
        <div
          ref={revealLayerRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-hidden"
        >
          <img
            ref={revealImgRef}
            src={spidermanSrc}
            alt=""
            width={1024}
            height={1536}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            onLoad={() => setRevealReady(true)}
            style={{
              transform: 'translate(0.5%, -3.2%) scale(1.07)',
              transformOrigin: '50% 35%',
            }}
            className="block h-full w-full select-none object-contain object-bottom"
          />
        </div>
      </div>
    </div>
  )
}

export default SpidermanPortraitReveal
