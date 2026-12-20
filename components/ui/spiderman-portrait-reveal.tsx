'use client'

import { useEffect, useRef } from 'react'

export interface SpidermanPortraitRevealProps {
  src: string
  /** User-provided transparent Spider-Man portrait path */
  spidermanSrc?: string
  alt: string
  width?: number
  height?: number
  /** Only enable cursor reveal once the real portrait has appeared */
  active: boolean
  reducedMotion?: boolean
  className?: string
}

const DEFAULT_SPIDERMAN_SRC =
  './assets/aistudio/bedf0770-ab42-450b-a504-68b95b5433c4_07b8ef1e.png'

/** Compact reveal circle diameter (~2x the 16px-18px arrow cursor = 34px diameter) */
const REVEAL_RADIUS_PX = 18

/**
 * Circular spotlight reveal locked strictly to the compact circle around the
 * cursor (~2x cursor diameter). The original portrait stays 100% visible, and
 * the aligned Spider-Man cutout shows through only inside the small circle
 * where the cursor hovers.
 */
export function SpidermanPortraitReveal({
  src,
  spidermanSrc = DEFAULT_SPIDERMAN_SRC,
  alt,
  width = 733,
  height = 1099,
  active,
  reducedMotion = false,
  className = '',
}: SpidermanPortraitRevealProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const revealLayerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!active || reducedMotion) return
    const root = rootRef.current
    const revealEl = revealLayerRef.current
    if (!root || !revealEl) return

    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0
    let targetR = 0
    let curR = 0
    let inside = false
    let hasInit = false
    let rafId = 0
    let lastNow = performance.now()

    const updateFromPoint = (clientX: number, clientY: number) => {
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const pad = REVEAL_RADIUS_PX + 10
      const isNear =
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad

      if (!isNear) {
        inside = false
        targetR = 0
        startLoop()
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
      inside = true
      targetR = REVEAL_RADIUS_PX
      startLoop()
    }

    const onPointerMove = (e: PointerEvent) => {
      updateFromPoint(e.clientX, e.clientY)
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        updateFromPoint(e.clientX, e.clientY)
      }
    }

    const onPointerLeave = () => {
      inside = false
      targetR = 0
      startLoop()
    }

    const onTouchEnd = () => {
      inside = false
      targetR = 0
      startLoop()
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now

      const posDamp = 1 - Math.exp(-32 * dt)
      const radDamp = 1 - Math.exp((inside ? -22 : -18) * dt)

      curX += (targetX - curX) * posDamp
      curY += (targetY - curY) * posDamp
      curR += (targetR - curR) * radDamp

      if (curR < 0.4 && targetR === 0) {
        curR = 0
        revealEl.style.opacity = '0'
        revealEl.style.webkitMaskImage = 'none'
        revealEl.style.maskImage = 'none'
        rafId = 0
        return
      }

      const inner = Math.max(0, curR - 3)
      const grad = `radial-gradient(circle ${curR.toFixed(1)}px at ${curX.toFixed(1)}px ${curY.toFixed(1)}px, #000 0px, #000 ${inner.toFixed(1)}px, transparent ${curR.toFixed(1)}px)`
      revealEl.style.opacity = '1'
      revealEl.style.webkitMaskImage = grad
      revealEl.style.maskImage = grad

      rafId = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (rafId) return
      lastNow = performance.now()
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [active, reducedMotion])

  const maskBottomStyle: React.CSSProperties = {
    WebkitMaskImage:
      'linear-gradient(to bottom, #000 0%, #000 86%, transparent 100%)',
    maskImage:
      'linear-gradient(to bottom, #000 0%, #000 86%, transparent 100%)',
  }

  return (
    <div ref={rootRef} className={`relative h-full w-full ${className}`}>
      {/* Base original portrait remains 100% visible */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        style={maskBottomStyle}
        className="block h-full w-full select-none object-contain object-bottom drop-shadow-[0_0_48px_rgba(255,255,255,0.14)]"
      />

      {/* Spider-Man cutout revealed strictly inside the small cursor circle (~2x cursor diameter) */}
      <div
        ref={revealLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full will-change-[mask-image,-webkit-mask-image,opacity]"
        style={{ opacity: 0 }}
      >
        <img
          src={spidermanSrc}
          alt=""
          width={1024}
          height={1535}
          decoding="async"
          style={{
            ...maskBottomStyle,
            transform: 'translateX(-1.2%) scale(1.015)',
            transformOrigin: 'center bottom',
          }}
          className="block h-full w-full select-none object-contain object-bottom"
        />
      </div>
    </div>
  )
}

export default SpidermanPortraitReveal
