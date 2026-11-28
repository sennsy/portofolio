'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

/**
 * FuzzyGazeFooter & SunglassesGazeEyes
 *
 * Interactive heavy-lidded eyes that follow the cursor, blink naturally, and wander
 * when the pointer is idle. Includes both the standalone FuzzyGazeFooter block and
 * the tilt-aware SunglassesGazeEyes overlay designed to lock cleanly onto tilted
 * sunglasses lenses on a portrait image.
 */

export interface FooterLink {
  label: string
  href: string
}

export interface FooterColumn {
  title: string
  links: FooterLink[]
}

/** One closed eye in the picture: centre and radius as fractions of the picture (x and r of its width, y of its height). */
export interface FooterEye {
  x: number
  y: number
  r: number
}

/** One tilted lens eye placed over a portrait: centre and size as fractions of portrait width/height (0..1). */
export interface SunglassesEyeSpec {
  /** Horizontal center as fraction of portrait width (0..1) */
  x: number
  /** Vertical center as fraction of portrait height (0..1) */
  y: number
  /** Lens eye width as fraction of portrait width (0..1) */
  w: number
  /** Lens eye height as fraction of portrait height (0..1) */
  h: number
  /** Clockwise tilt angle in degrees matching the sunglasses frame */
  rotate?: number
  /** Optional subtle perspective skewX in degrees for 3/4 face angles */
  skewX?: number
  /** Optional custom CSS border-radius matching the sunglasses lens contour */
  borderRadius?: string
  /** Optional sclera brightness multiplier (e.g. slightly dimmer on the shaded far lens) */
  brightness?: number
}

export interface FuzzyGazeFooterProps {
  /** Script word at the top centre. Hover or focus turns it to mist. */
  wordmark?: string
  wordmarkHref?: string
  /** Link columns. The first half sits left of the wordmark, the rest right of it. */
  columns?: FooterColumn[]
  /** Shown in capitals on the creature and used for the mailto link. */
  email?: string
  /** The creature, eyes shut, 3:2, on a flat background that matches `background`. */
  image?: string
  /** A smaller copy of the same picture for narrow screens. */
  imageSmall?: string
  /** Where the shut eyes are on `image`, as fractions. */
  eyes?: readonly FooterEye[]
  /** Vertical room for the whole footer. */
  height?: string
  /** Page colour; the picture sits on this. */
  background?: string
  /** Default text colour. */
  ink?: string
  /** Accent for the script wordmark and link hover. */
  accent?: string
  /** Eyeball colour. */
  sclera?: string
  /** Pupil colour. */
  pupil?: string
  /** Extra classes on the <footer>. */
  className?: string
  /** Set true to stop all motion. */
  reducedMotion?: boolean
}

export interface SunglassesGazeEyesProps {
  /** Calibrated eye lens definitions in normalized portrait coordinates (0..1). */
  eyes?: readonly SunglassesEyeSpec[]
  /** Eyeball sclera colour. */
  sclera?: string
  /** Pupil colour. */
  pupil?: string
  /** Whether the eyes are visible and tracking (syncs with hero intro). */
  active?: boolean
  /** Disable motion for reduced-motion mode. */
  reducedMotion?: boolean
  /** Extra classes on the overlay container. */
  className?: string
}

const DEFAULT_COLUMNS: FooterColumn[] = [
  {
    title: 'Studio',
    links: [
      { label: 'Home', href: '#hero' },
      { label: 'Portofolio', href: '#portfolio' },
      { label: 'Prices', href: '#prices' },
      { label: 'Order', href: '#payment' },
    ],
  },
  {
    title: 'Social',
    links: [
      { label: 'Instagram', href: 'https://www.instagram.com/immszkyy/' },
      { label: 'TikTok', href: 'https://www.tiktok.com/@immszkyy' },
      { label: 'WhatsApp', href: '#payment' },
    ],
  },
]

const DEFAULT_EYES: readonly FooterEye[] = [
  { x: 0.422, y: 0.506, r: 0.088 },
  { x: 0.562, y: 0.492, r: 0.089 },
]

/**
 * Pixel-calibrated lens placement for `/assets/hero-portrait.webp` (733x1099).
 * Both lenses align to the sunglasses' +13.5deg clockwise frame tilt, clearing the
 * subject's fingertips on the left lens and tucking cleanly inside the 3/4 right lens.
 */
export const DEFAULT_SUNGLASSES_EYES: readonly SunglassesEyeSpec[] = [
  {
    // Viewer's left lens: centered cleanly inside black glass, clearing fingertips
    x: 486 / 733,
    y: 387 / 1099,
    w: 36 / 733,
    h: 34 / 1099,
    rotate: 13.5,
    skewX: -3,
    borderRadius: '46% 48% 52% 48% / 44% 46% 54% 56%',
    brightness: 0.94,
  },
  {
    // Viewer's right lens (3/4 foreshortened): tucked fully inside the outer black frame
    x: 538 / 733,
    y: 393 / 1099,
    w: 30 / 733,
    h: 31 / 1099,
    rotate: 13.5,
    skewX: -8,
    borderRadius: '48% 46% 50% 50% / 44% 44% 56% 56%',
    brightness: 0.87,
  },
]

/**
 * Shared gaze & eyelid physics from FuzzyGazeFooter:
 * heavy-lidded curve, smooth 3D pupil foreshortening, idle wandering, and natural blinks.
 */
const GAZE = {
  max: 0.27,
  falloff: 0.22,
  ease: 0.14,
  idle: 2600,
  wander: 0.48,
  /** Eyelid resting droop. 0 = wide open, 100 = fully shut. */
  lid: 22,
  lidRange: 10,
  /** 3D eyeball curvature: pupils squash along their travel axis near the rim. */
  curve: 0.28,
  /** Blink timing (ms). */
  blinkMin: 2600,
  blinkMax: 6000,
  blinkClose: 85,
  blinkHold: 45,
  blinkOpen: 165,
}

const MIST = {
  in: 620,
  out: 560,
  blur: 5.5,
  scale: 18,
  baseFreq: 0.022,
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** Pupil offset as a fraction of the eye's size for a pointer delta (dx, dy) in pixels. */
function gazeFor(dx: number, dy: number, span: number): [number, number] {
  const dist = Math.hypot(dx, dy)
  if (dist < 0.001) return [0, 0]
  const k = Math.tanh(dist / span) * GAZE.max
  return [(dx / dist) * k, (dy / dist) * k]
}

/** Rotate a 2D vector by `deg` degrees (used to map screen deltas into tilted lens space). */
function rotateVec(dx: number, dy: number, deg: number): [number, number] {
  if (!deg) return [dx, dy]
  const rad = (deg * Math.PI) / 180
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return [dx * c - dy * s, dx * s + dy * c]
}

/** A dot sitting on a curved ball gets thinner along the way it moved. */
function pupilPose(gx: number, gy: number) {
  const a = (Math.atan2(gy, gx) * 180) / Math.PI
  const d = Math.hypot(gx, gy) / GAZE.max
  const sq = 1 - GAZE.curve * d * d
  return {
    tx: gx * 100,
    ty: gy * 100,
    a,
    sq,
    txS: gx * 100 * 0.35,
    tyS: gy * 100 * 0.35,
  }
}

/** Upper eyelid droop in percent: opens slightly when looking up, relaxes when looking down. */
function lidFor(gy: number, baseLid = GAZE.lid) {
  return clamp(baseLid + (gy / GAZE.max) * GAZE.lidRange, 2, 92)
}

/** Blink progress 0..1 given `elapsed` ms since the blink started; -1 once finished. */
function blinkAt(elapsed: number) {
  const { blinkClose, blinkHold, blinkOpen } = GAZE
  if (elapsed < blinkClose) return ease(elapsed / blinkClose)
  if (elapsed < blinkClose + blinkHold) return 1
  if (elapsed < blinkClose + blinkHold + blinkOpen) {
    return 1 - ease((elapsed - blinkClose - blinkHold) / blinkOpen)
  }
  return -1
}

function useReducedMotion(prop?: boolean) {
  const [sys, setSys] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setSys(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])
  return prop ?? sys
}

/* -------------------------------------------------------------------------- */
/*  SunglassesGazeEyes — Tilt-locked heavy-lidded eyes for portrait lenses    */
/* -------------------------------------------------------------------------- */

const SUNGLASSES_EYES_CSS = `
.sgf-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
  transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.sgf-eye {
  position: absolute;
  transform-origin: center center;
  overflow: hidden;
  border-radius: 50%;
  /* Soft dark recessed seat so eyeballs sit naturally inside the sunglasses lenses */
  box-shadow:
    inset 0 2px 5px rgba(0, 0, 0, 0.78),
    0 0 2px 1px rgba(0, 0, 0, 0.72);
}

/* The open white eyeball, clipped by a circular upper eyelid so blinking reveals the real dark lens underneath */
.sgf-open {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  clip-path: circle(160% at 50% calc(var(--sgf-lid, 22%) + 160%));
  will-change: clip-path;
}

.sgf-ball {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(
    circle at 46% 40%,
    var(--sgf-sclera, #efede7) 0%,
    #dcd9d0 68%,
    #b5b2a9 100%
  );
  box-shadow:
    inset 0 -3px 6px rgba(0, 0, 0, 0.36),
    inset 0 2px 5px rgba(0, 0, 0, 0.3);
}

/* Curved 3D-foreshortening pupil + subtle dark lens specular catchlight */
.sgf-pupil {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 36%;
  height: 40%;
  border-radius: 50%;
  background: radial-gradient(
    circle at 38% 34%,
    #26262a 0%,
    var(--sgf-pupil, #0e0e11) 58%,
    #050507 100%
  );
  transform: translate(-50%, -50%)
    translate(var(--sgf-px, 0%), var(--sgf-py, 0%))
    rotate(var(--sgf-pa, 0deg))
    scaleX(var(--sgf-ps, 1))
    rotate(calc(var(--sgf-pa, 0deg) * -1));
  will-change: transform;
}

.sgf-pupil::after {
  content: "";
  position: absolute;
  top: 18%;
  left: 20%;
  width: 26%;
  height: 26%;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.76);
}

/* Soft upper shadow cast by the heavy eyelid onto the sclera */
.sgf-shade {
  position: absolute;
  inset: -6%;
  border-radius: inherit;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.48) 0%,
    rgba(0, 0, 0, 0.16) 28%,
    transparent 58%
  );
  transform: translate(var(--sgf-sx, 0%), var(--sgf-sy, 0%));
  pointer-events: none;
}

/* Crisp curved eyelid edge matching the FuzzyGazeFooter rim */
.sgf-rim {
  position: absolute;
  top: 0;
  left: -14%;
  width: 128%;
  height: 22%;
  border-radius: 50% / 100% 100% 0 0;
  border-top: 2px solid rgba(6, 6, 8, 0.78);
  transform: translateY(calc(var(--sgf-lid, 22%) * 4.4 - 4px));
  opacity: 0.88;
  pointer-events: none;
}

/* Subtle dark sunglass lens sheen + vignette sitting over the eyeball */
.sgf-glass {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    linear-gradient(
      128deg,
      rgba(255, 255, 255, 0.16) 0%,
      rgba(255, 255, 255, 0.03) 30%,
      rgba(10, 10, 14, 0.18) 68%,
      rgba(0, 0, 0, 0.42) 100%
    );
  box-shadow: inset 0 0 4px 1.5px rgba(0, 0, 0, 0.68);
  pointer-events: none;
}
`

export function SunglassesGazeEyes({
  eyes = DEFAULT_SUNGLASSES_EYES,
  sclera = '#f3f2ec',
  pupil = '#0d0d10',
  active = true,
  reducedMotion,
  className,
}: SunglassesGazeEyesProps) {
  const reduced = useReducedMotion(reducedMotion)
  const overlayRef = useRef<HTMLDivElement>(null)
  const eyeRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const root = overlayRef.current
    if (!root || !active) return

    const write = (el: HTMLSpanElement, gx: number, gy: number, lid: number) => {
      const p = pupilPose(gx, gy)
      const s = el.style
      s.setProperty('--sgf-px', `${p.tx.toFixed(2)}%`)
      s.setProperty('--sgf-py', `${p.ty.toFixed(2)}%`)
      s.setProperty('--sgf-pa', `${p.a.toFixed(1)}deg`)
      s.setProperty('--sgf-ps', p.sq.toFixed(3))
      s.setProperty('--sgf-sx', `${p.txS.toFixed(2)}%`)
      s.setProperty('--sgf-sy', `${p.tyS.toFixed(2)}%`)
      s.setProperty('--sgf-lid', `${lid.toFixed(2)}%`)
    }

    if (reduced) {
      eyeRefs.current.forEach((el) => {
        if (el) write(el, 0.04, 0.03, GAZE.lid)
      })
      return
    }

    const ptr = { x: 0, y: 0, at: 0 }
    const pos = eyes.map(() => ({ x: 0, y: 0 }))
    let blinkStart = 0
    let nextBlink =
      performance.now() +
      GAZE.blinkMin +
      Math.random() * (GAZE.blinkMax - GAZE.blinkMin)
    let visible = true
    let raf = 0

    const onPointer = (e: PointerEvent) => {
      ptr.x = e.clientX
      ptr.y = e.clientY
      ptr.at = performance.now()
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })

    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting
        },
        { threshold: 0.01 }
      )
      io.observe(root)
    }

    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      if (!visible || document.hidden) return

      const idle = !ptr.at || now - ptr.at > GAZE.idle
      const span = Math.max(window.innerWidth, window.innerHeight) * GAZE.falloff

      let blink = 0
      if (blinkStart) {
        const b = blinkAt(now - blinkStart)
        if (b < 0) {
          blinkStart = 0
          nextBlink =
            now + GAZE.blinkMin + Math.random() * (GAZE.blinkMax - GAZE.blinkMin)
        } else {
          blink = b
        }
      } else if (now >= nextBlink) {
        blinkStart = now
      }

      const wx = Math.sin(now * 0.00055) * GAZE.max * GAZE.wander
      const wy = Math.cos(now * 0.00039) * GAZE.max * GAZE.wander * 0.55

      eyes.forEach((spec, i) => {
        const el = eyeRefs.current[i]
        if (!el) return
        const p = pos[i] ?? (pos[i] = { x: 0, y: 0 })

        let tx = wx
        let ty = wy
        if (!idle) {
          const r = el.getBoundingClientRect()
          if (r.width > 0) {
            const dx = ptr.x - (r.left + r.width / 2)
            const dy = ptr.y - (r.top + r.height / 2)
            // Counter-rotate screen delta into the tilted sunglasses' local axis
            const [lx, ly] = rotateVec(dx, dy, -(spec.rotate ?? 0))
            ;[tx, ty] = gazeFor(lx, ly, span)
          }
        }

        p.x += (tx - p.x) * GAZE.ease
        p.y += (ty - p.y) * GAZE.ease

        const rest = lidFor(p.y, GAZE.lid)
        const lid = rest + (100 - rest) * blink
        write(el, p.x, p.y, lid)
      })
    }

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      io?.disconnect()
    }
  }, [active, eyes, reduced])

  const rootStyle = {
    '--sgf-sclera': sclera,
    '--sgf-pupil': pupil,
    opacity: active ? 1 : 0,
  } as CSSProperties

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className={className ? `sgf-overlay ${className}` : 'sgf-overlay'}
      style={rootStyle}
    >
      <style>{SUNGLASSES_EYES_CSS}</style>
      {eyes.map((eye, i) => {
        const rot = eye.rotate ?? 0
        const skew = eye.skewX ?? 0
        const transform = `translate(-50%, -50%) rotate(${rot}deg)${
          skew ? ` skewX(${skew}deg)` : ''
        }`
        return (
          <span
            key={i}
            ref={(el) => {
              eyeRefs.current[i] = el
            }}
            className="sgf-eye"
            style={{
              left: `${(eye.x * 100).toFixed(3)}%`,
              top: `${(eye.y * 100).toFixed(3)}%`,
              width: `${(eye.w * 100).toFixed(3)}%`,
              height: `${(eye.h * 100).toFixed(3)}%`,
              borderRadius: eye.borderRadius ?? '50%',
              transform,
              filter:
                eye.brightness !== undefined
                  ? `brightness(${eye.brightness})`
                  : undefined,
            }}
          >
            <span className="sgf-open">
              <span className="sgf-ball" />
              <span className="sgf-pupil" />
              <span className="sgf-shade" />
              <span className="sgf-rim" />
            </span>
            <span className="sgf-glass" />
          </span>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  FuzzyGazeFooter — Standalone full-screen interactive creature footer      */
/* -------------------------------------------------------------------------- */

const FOOTER_CSS = `
.fgf-root {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
  align-items: start;
  width: 100%;
  min-height: var(--fgf-h);
  overflow: hidden;
  background: var(--fgf-bg);
  color: var(--fgf-ink);
  font-family: "Poppins", ui-sans-serif, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.fgf-root a {
  color: inherit;
  text-decoration: none;
}

.fgf-top {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: start;
  gap: clamp(1rem, 3vw, 3rem);
  padding: clamp(2rem, 4.5vw, 4rem) clamp(1.5rem, 4vw, 4rem) 0;
}

.fgf-side {
  display: flex;
  gap: clamp(1.5rem, 4vw, 4rem);
  padding-top: clamp(0.6rem, 1.5vw, 1.4rem);
}

.fgf-side-r {
  justify-content: flex-end;
}

.fgf-col h2 {
  margin: 0 0 0.7rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.55;
}

.fgf-col ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}

.fgf-col a {
  font-size: clamp(0.95rem, 1.05vw, 1.05rem);
  transition: color 0.18s ease;
}

.fgf-col a:hover,
.fgf-col a:focus-visible {
  color: var(--fgf-accent);
  outline: none;
}

.fgf-mark {
  display: inline-block;
  font-size: clamp(3.4rem, 7.6vw, 7.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 0.92;
  color: var(--fgf-accent);
  padding: 0.04em 0.12em;
  user-select: none;
  cursor: pointer;
}

.fgf-mark:focus-visible {
  outline: 2px solid var(--fgf-accent);
  outline-offset: 4px;
}

.fgf-stage {
  position: relative;
  align-self: end;
  justify-self: center;
  width: min(100%, 1380px);
  aspect-ratio: 3 / 2;
  margin-top: clamp(-3rem, -5vw, -1rem);
  user-select: none;
  pointer-events: none;
}

.fgf-pic {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fgf-eye {
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  overflow: hidden;
}

.fgf-open {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  clip-path: circle(160% at 50% calc(var(--fgf-lid, 20%) + 160%));
  will-change: clip-path;
}

.fgf-ball {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(
    circle at 46% 38%,
    var(--fgf-sclera) 0%,
    #e2dfd5 76%,
    #cac6bb 100%
  );
  box-shadow: inset 0 -6px 14px rgba(0, 0, 0, 0.18);
}

.fgf-pupil {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 31%;
  height: 35%;
  border-radius: 50%;
  background: var(--fgf-pupil);
  transform: translate(-50%, -50%)
    translate(var(--fgf-px, 0%), var(--fgf-py, 0%))
    rotate(var(--fgf-pa, 0deg))
    scaleX(var(--fgf-ps, 1))
    rotate(calc(var(--fgf-pa, 0deg) * -1));
  will-change: transform;
}

.fgf-shade {
  position: absolute;
  inset: -6%;
  border-radius: 50%;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.34) 0%,
    rgba(0, 0, 0, 0.1) 28%,
    transparent 55%
  );
  transform: translate(var(--fgf-sx, 0%), var(--fgf-sy, 0%));
}

.fgf-rim {
  position: absolute;
  top: 0;
  left: -14%;
  width: 128%;
  height: 22%;
  border-radius: 50% / 100% 100% 0 0;
  border-top: 2px solid rgba(0, 0, 0, 0.45);
  transform: translateY(calc(var(--fgf-lid, 20%) * 4.4 - 4px));
  opacity: 0.7;
}

.fgf-mail {
  position: absolute;
  left: 50%;
  bottom: clamp(1rem, 4%, 2.8rem);
  transform: translateX(-50%);
  z-index: 3;
  pointer-events: auto;
  font-size: clamp(1.2rem, 3.2vw, 3rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--fgf-ink);
  transition: color 0.18s ease, transform 0.2s ease;
}

.fgf-mail:hover,
.fgf-mail:focus-visible {
  color: var(--fgf-accent);
  transform: translateX(-50%) translateY(-2px);
  outline: none;
}

@media (max-width: 720px) {
  .fgf-top {
    grid-template-columns: 1fr 1fr;
    row-gap: 1.5rem;
  }
  .fgf-mark {
    grid-column: 1 / -1;
    grid-row: 1;
    justify-self: center;
  }
  .fgf-side-l {
    grid-column: 1;
    grid-row: 2;
  }
  .fgf-side-r {
    grid-column: 2;
    grid-row: 2;
  }
  .fgf-stage {
    margin-top: 0;
  }
}
`

export function FuzzyGazeFooter({
  wordmark = 'Immszkyy',
  wordmarkHref = '#hero',
  columns = DEFAULT_COLUMNS,
  email = 'hello@immszkyy.studio',
  image = '',
  imageSmall,
  eyes = DEFAULT_EYES,
  height = 'clamp(640px, 92svh, 960px)',
  background = '#111111',
  ink = '#f2f2f2',
  accent = '#ffffff',
  sclera = '#f3f1ea',
  pupil = '#141414',
  className,
  reducedMotion,
}: FuzzyGazeFooterProps) {
  const reduced = useReducedMotion(reducedMotion)
  const filterId = `fgf-mist-${useId().replace(/:/g, '')}`

  const rootRef = useRef<HTMLElement>(null)
  const eyeRefs = useRef<(HTMLSpanElement | null)[]>([])
  const blurRef = useRef<SVGFEGaussianBlurElement>(null)
  const dispRef = useRef<SVGFEDisplacementMapElement>(null)
  const markRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const write = (el: HTMLSpanElement, gx: number, gy: number, lid: number) => {
      const p = pupilPose(gx, gy)
      const s = el.style
      s.setProperty('--fgf-px', `${p.tx.toFixed(2)}%`)
      s.setProperty('--fgf-py', `${p.ty.toFixed(2)}%`)
      s.setProperty('--fgf-pa', `${p.a.toFixed(1)}deg`)
      s.setProperty('--fgf-ps', p.sq.toFixed(3))
      s.setProperty('--fgf-sx', `${p.txS.toFixed(2)}%`)
      s.setProperty('--fgf-sy', `${p.tyS.toFixed(2)}%`)
      s.setProperty('--fgf-lid', `${lid.toFixed(2)}%`)
    }

    if (reduced) {
      eyeRefs.current.forEach((el) => {
        if (el) write(el, 0, 0, GAZE.lid)
      })
      return
    }

    const ptr = { x: 0, y: 0, at: 0 }
    const pos = eyes.map(() => ({ x: 0, y: 0 }))
    let blinkStart = 0
    let nextBlink =
      performance.now() +
      GAZE.blinkMin +
      Math.random() * (GAZE.blinkMax - GAZE.blinkMin)
    let visible = true
    let raf = 0

    const onPointer = (e: PointerEvent) => {
      ptr.x = e.clientX
      ptr.y = e.clientY
      ptr.at = performance.now()
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })

    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting
        },
        { threshold: 0.01 }
      )
      io.observe(root)
    }

    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      if (!visible || document.hidden) return

      const idle = !ptr.at || now - ptr.at > GAZE.idle
      const span = Math.max(window.innerWidth, window.innerHeight) * GAZE.falloff

      let blink = 0
      if (blinkStart) {
        const b = blinkAt(now - blinkStart)
        if (b < 0) {
          blinkStart = 0
          nextBlink =
            now + GAZE.blinkMin + Math.random() * (GAZE.blinkMax - GAZE.blinkMin)
        } else {
          blink = b
        }
      } else if (now >= nextBlink) {
        blinkStart = now
      }

      const wx = Math.sin(now * 0.00055) * GAZE.max * GAZE.wander
      const wy = Math.cos(now * 0.00039) * GAZE.max * GAZE.wander * 0.55

      eyes.forEach((_, i) => {
        const el = eyeRefs.current[i]
        if (!el) return
        const p = pos[i] ?? (pos[i] = { x: 0, y: 0 })

        let tx = wx
        let ty = wy
        if (!idle) {
          const r = el.getBoundingClientRect()
          if (r.width > 0) {
            ;[tx, ty] = gazeFor(
              ptr.x - (r.left + r.width / 2),
              ptr.y - (r.top + r.height / 2),
              span
            )
          }
        }
        p.x += (tx - p.x) * GAZE.ease
        p.y += (ty - p.y) * GAZE.ease

        const rest = lidFor(p.y)
        const lid = rest + (100 - rest) * blink
        write(el, p.x, p.y, lid)
      })
    }

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      io?.disconnect()
    }
  }, [eyes, reduced])

  const mistRef = useRef({ target: 0, v: 0, raf: 0 })
  const setMist = (target: 0 | 1) => {
    if (reduced) return
    const st = mistRef.current
    st.target = target
    if (st.raf) return

    let prev = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(48, now - prev)
      prev = now
      const dur = st.target ? MIST.in : MIST.out
      const dir = st.target ? 1 : -1
      st.v = clamp(st.v + (dir * dt) / dur, 0, 1)
      const k = ease(st.v)

      blurRef.current?.setAttribute('stdDeviation', (MIST.blur * k).toFixed(2))
      dispRef.current?.setAttribute('scale', (MIST.scale * k).toFixed(2))
      if (markRef.current) {
        markRef.current.style.filter = k > 0.001 ? `url(#${filterId})` : ''
        markRef.current.style.opacity = String(1 - 0.18 * k)
      }

      if (st.v !== st.target) {
        st.raf = requestAnimationFrame(tick)
      } else {
        st.raf = 0
      }
    }
    st.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const st = mistRef.current
    return () => {
      if (st.raf) cancelAnimationFrame(st.raf)
    }
  }, [])

  const mid = Math.ceil(columns.length / 2)
  const leftCols = columns.slice(0, mid)
  const rightCols = columns.slice(mid)

  const style = {
    '--fgf-h': height,
    '--fgf-bg': background,
    '--fgf-ink': ink,
    '--fgf-accent': accent,
    '--fgf-sclera': sclera,
    '--fgf-pupil': pupil,
  } as CSSProperties

  return (
    <footer
      ref={rootRef}
      style={style}
      className={className ? `fgf-root ${className}` : 'fgf-root'}
    >
      <style>{FOOTER_CSS}</style>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: 'absolute', pointerEvents: 'none' }}
      >
        <defs>
          <filter id={filterId} x="-20%" y="-30%" width="140%" height="160%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={MIST.baseFreq}
              numOctaves={2}
              seed={7}
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale={0}
              xChannelSelector="R"
              yChannelSelector="G"
              result="warped"
            />
            <feGaussianBlur ref={blurRef} in="warped" stdDeviation={0} />
          </filter>
        </defs>
      </svg>

      <div className="fgf-top">
        <div className="fgf-side fgf-side-l">
          {leftCols.map((col) => (
            <nav key={col.title} className="fgf-col" aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <a
          ref={markRef}
          href={wordmarkHref}
          className="fgf-mark"
          onPointerEnter={() => setMist(1)}
          onPointerLeave={() => setMist(0)}
          onFocus={() => setMist(1)}
          onBlur={() => setMist(0)}
        >
          {wordmark}
        </a>

        <div className="fgf-side fgf-side-r">
          {rightCols.map((col) => (
            <nav key={col.title} className="fgf-col" aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="fgf-stage" aria-hidden="true">
        {image ? (
          <picture>
            {imageSmall && (
              <source media="(max-width: 720px)" srcSet={imageSmall} />
            )}
            <img src={image} alt="" className="fgf-pic" decoding="async" />
          </picture>
        ) : null}

        {eyes.map((eye, i) => (
          <span
            key={i}
            ref={(el) => {
              eyeRefs.current[i] = el
            }}
            className="fgf-eye"
            style={{
              left: `${(eye.x * 100).toFixed(2)}%`,
              top: `${(eye.y * 100).toFixed(2)}%`,
              width: `${(eye.r * 200).toFixed(2)}%`,
              aspectRatio: '1 / 1',
            }}
          >
            <span className="fgf-open">
              <span className="sgf-ball fgf-ball" />
              <span className="fgf-pupil" />
              <span className="fgf-shade" />
              <span className="fgf-rim" />
            </span>
          </span>
        ))}
      </div>

      {email ? (
        <a href={`mailto:${email}`} className="fgf-mail">
          {email}
        </a>
      ) : null}
    </footer>
  )
}

export default FuzzyGazeFooter
