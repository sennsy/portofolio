import gsap from 'gsap'
import {
  createNoiseDissolveController,
  type NoiseDissolveController,
} from './v4-noise-dissolve'

/**
 * Single master intensity knob for all v4 BRUTAL motion effects:
 *   0.5 = sedang / controlled
 *   1.0 = default brutal (Awwwards level)
 *   1.5 = ekstrem
 * Every amplitude (distance, rotation, skew, shake, blur, RGB-split) multiplies this value.
 */
export const BRUTAL = 1.0

export const VEL_RGB_THRESHOLD_DESKTOP = 14
export const VEL_RGB_THRESHOLD_MOBILE = 24
export const MAX_CONCURRENT_ELS = 14

export function getBrutalScale(isMobile: boolean): number {
  return isMobile ? BRUTAL * 0.52 : BRUTAL
}

/** Deterministic pseudo-random offset in [-1, 1] for replayable wild motion. */
export function seededUnit(index: number, seed = 1): number {
  const x = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453123
  return (x - Math.floor(x)) * 2 - 1
}

export function clearWillChange(targets: gsap.TweenTarget): void {
  const list = gsap.utils.toArray<HTMLElement>(targets)
  for (const el of list) {
    if (el && el.style) {
      el.style.willChange = 'auto'
    }
  }
}

export function setWillChange(targets: gsap.TweenTarget, value: string): void {
  const list = gsap.utils.toArray<HTMLElement>(targets)
  for (const el of list) {
    if (el && el.style) {
      el.style.willChange = value
    }
  }
}

/** Brief 4–8px hard-cut camera punch on slam landing. */
export function triggerCameraShake(
  el: HTMLElement | null,
  isMobile: boolean
): gsap.core.Timeline | null {
  if (!el) return null
  const scale = getBrutalScale(isMobile)
  const amp = gsap.utils.clamp(2, 9, (isMobile ? 3.5 : 6.5) * scale)
  setWillChange(el, 'transform')

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.set(el, { x: 0, y: 0 })
      clearWillChange(el)
    },
  })

  tl.to(el, { x: amp, y: -amp * 0.65, duration: 0.045, ease: 'steps(1)' })
    .to(el, { x: -amp * 0.8, y: amp * 0.5, duration: 0.045, ease: 'steps(1)' })
    .to(el, { x: amp * 0.45, y: -amp * 0.3, duration: 0.05, ease: 'steps(2)' })
    .to(el, { x: 0, y: 0, duration: 0.14, ease: 'power4.out' })

  return tl
}

export interface SlamOptions {
  isMobile: boolean
  seed?: number
  stagger?: number
  duration?: number
  delay?: number
  hardCutOpacity?: boolean
  onComplete?: () => void
}

/**
 * Reusable BRUTAL "slam" entrance:
 * elements fly in from varied directions (y 140%, x ±300px, rotate ±12°)
 * with overshoot (back.out(2.2)) and scale punch (1.08 → 1).
 */
export function slamIn(
  targets: gsap.TweenTarget,
  opts: SlamOptions
): gsap.core.Timeline {
  const {
    isMobile,
    seed = 7,
    stagger = 0.04,
    duration = 0.62,
    delay = 0,
    hardCutOpacity = false,
    onComplete,
  } = opts

  const all = gsap.utils.toArray<HTMLElement>(targets).slice(0, MAX_CONCURRENT_ELS)
  const scale = getBrutalScale(isMobile)
  const maxX = (isMobile ? 90 : 300) * scale
  const maxRot = (isMobile ? 4 : 12) * scale

  const tl = gsap.timeline({
    delay,
    onComplete: () => {
      clearWillChange(all)
      onComplete?.()
    },
  })

  if (!all.length) return tl

  setWillChange(all, 'transform, opacity')

  all.forEach((el, i) => {
    const ux = seededUnit(i, seed)
    const ur = seededUnit(i, seed + 13)
    const fromX = Math.round(ux * maxX)
    const fromY = Math.round((isMobile ? 64 : 140) * scale)
    const fromRot = Number((ur * maxRot).toFixed(2))
    const startAt = i * stagger

    gsap.killTweensOf(el)

    tl.fromTo(
      el,
      {
        x: fromX,
        yPercent: fromY,
        rotate: fromRot,
        scale: 1 + 0.08 * scale,
        opacity: 0,
      },
      {
        x: 0,
        y: 0,
        yPercent: 0,
        rotate: 0,
        scale: 1,
        duration,
        ease: i % 3 === 0 ? 'power4.out' : 'back.out(2.2)',
      },
      startAt
    )

    tl.to(
      el,
      {
        opacity: 1,
        duration: hardCutOpacity ? 0.14 : 0.22,
        ease: hardCutOpacity ? 'steps(3)' : 'power2.out',
      },
      startAt
    )
  })

  return tl
}

export interface FlyOutOptions {
  isMobile: boolean
  seed?: number
  direction?: 1 | -1
  duration?: number
  stagger?: number
}

/** Scatters elements outward on page leave, ready to replay on next enter. */
export function flyOut(
  targets: gsap.TweenTarget,
  opts: FlyOutOptions
): gsap.core.Timeline {
  const { isMobile, seed = 23, direction = 1, duration = 0.42, stagger = 0.02 } = opts
  const all = gsap.utils.toArray<HTMLElement>(targets).slice(0, MAX_CONCURRENT_ELS)
  const scale = getBrutalScale(isMobile)
  const distX = (isMobile ? 90 : 280) * scale
  const distY = (isMobile ? 55 : 160) * scale
  const maxRot = (isMobile ? 5 : 18) * scale

  const tl = gsap.timeline({
    onComplete: () => clearWillChange(all),
  })

  if (!all.length) return tl
  setWillChange(all, 'transform, opacity')

  all.forEach((el, i) => {
    const ux = seededUnit(i, seed)
    const ur = seededUnit(i, seed + 17)
    gsap.killTweensOf(el)
    tl.to(
      el,
      {
        x: Math.round(ux * distX),
        y: Math.round(-direction * (distY * (0.65 + Math.abs(ur) * 0.45))),
        rotate: Number((ur * maxRot).toFixed(2)),
        opacity: 0,
        duration,
        ease: i % 4 === 0 ? 'steps(3)' : 'power3.in',
      },
      i * stagger
    )
  })

  return tl
}

/* -------------------------------------------------------------------------- */
/* Velocity Skew + Threshold RGB-Split / Motion Blur Controller               */
/* -------------------------------------------------------------------------- */

export interface VelocityFxController {
  update: (velocity: number) => void
  destroy: () => void
}

export function createVelocityFxController(isMobile: boolean): VelocityFxController {
  const scale = getBrutalScale(isMobile)
  const maxSkew = (isMobile ? 4.5 : 12) * scale
  const threshold = isMobile ? VEL_RGB_THRESHOLD_MOBILE : VEL_RGB_THRESHOLD_DESKTOP

  const skewEls = Array.from(
    document.querySelectorAll<HTMLElement>(
      '#tentang .v2-about-content, #penutup .v2-contact-inner, .v4-counter'
    )
  )
  const rgbEls = Array.from(
    document.querySelectorAll<HTMLElement>(
      '#tentang .v2-about-text, #penutup .v2-email-link, #hero [data-slot="wordmark"]'
    )
  )

  const skewSetters = skewEls.map((el) =>
    gsap.quickTo(el, 'skewX', { duration: 0.24, ease: 'power3.out' })
  )

  let settleTimer: number | null = null
  let rgbActive = false
  let rgbClearTimer: number | null = null

  const clearRgb = () => {
    if (!rgbActive) return
    rgbActive = false
    for (const el of rgbEls) {
      el.classList.remove('v4-rgb-burst')
      el.style.removeProperty('--v4-rgb-shift')
      el.style.removeProperty('--v4-vel-blur')
    }
  }

  const update = (velocity: number) => {
    const absVel = Math.abs(velocity)
    const targetSkew = gsap.utils.clamp(-maxSkew, maxSkew, velocity * 0.28 * scale)

    for (let i = 0; i < skewSetters.length; i++) {
      skewSetters[i](targetSkew)
    }

    if (absVel >= threshold) {
      const intensity = gsap.utils.clamp(0.25, 1, (absVel - threshold) / (threshold * 2.2))
      const shiftPx = (intensity * (isMobile ? 3 : 7) * scale).toFixed(2)
      const blurPx = (intensity * (isMobile ? 0.6 : 1.6) * scale).toFixed(2)

      rgbActive = true
      for (const el of rgbEls) {
        el.classList.add('v4-rgb-burst')
        el.style.setProperty('--v4-rgb-shift', `${shiftPx}px`)
        el.style.setProperty('--v4-vel-blur', `${blurPx}px`)
      }

      if (rgbClearTimer !== null) window.clearTimeout(rgbClearTimer)
      rgbClearTimer = window.setTimeout(clearRgb, 130)
    }

    if (settleTimer !== null) window.clearTimeout(settleTimer)
    settleTimer = window.setTimeout(() => {
      for (let i = 0; i < skewSetters.length; i++) {
        skewSetters[i](0)
      }
      clearRgb()
    }, 115)
  }

  const destroy = () => {
    if (settleTimer !== null) window.clearTimeout(settleTimer)
    if (rgbClearTimer !== null) window.clearTimeout(rgbClearTimer)
    for (const el of skewEls) {
      gsap.killTweensOf(el, 'skewX')
      gsap.set(el, { skewX: 0 })
    }
    clearRgb()
  }

  return { update, destroy }
}

/* -------------------------------------------------------------------------- */
/* Multi-Style Scroll Choreography (never repeats same style consecutively)   */
/* -------------------------------------------------------------------------- */

export type ScrollStyle =
  | 'noise-dissolve'
  | 'slide-snappy'
  | 'horizontal-curtain'
  | 'iris-zoom'
  | 'diagonal-blade'

export interface ScrollStyleConfig {
  id: ScrollStyle
  label: string
  duration: number
  cooldownMs: number
  easing: (t: number) => number
}

const easePower3InOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

// Crisp fast acceleration & taut razor landing (horizontal curtain whip)
const easeExpoWhip = (t: number): number =>
  t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2

// Silky deep cinematic glide (iris portal zoom-through)
const easeCinematicGlide = (t: number): number =>
  1 - Math.pow(1 - t, 3.6)

// Punchy sharp quint snap (diagonal blade slash)
const easeSharpBlade = (t: number): number =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2

export const SCROLL_STYLES: Record<ScrollStyle, ScrollStyleConfig> = {
  'noise-dissolve': {
    id: 'noise-dissolve',
    label: 'NOISE TEAR',
    duration: 0.78,
    cooldownMs: 140,
    easing: easePower3InOut,
  },
  'slide-snappy': {
    id: 'slide-snappy',
    label: 'SNAP SLIDE',
    duration: 0.72,
    cooldownMs: 140,
    easing: easePower3InOut,
  },
  'horizontal-curtain': {
    id: 'horizontal-curtain',
    label: 'CURTAIN WIPE',
    duration: 0.62,
    cooldownMs: 130,
    easing: easeExpoWhip,
  },
  'iris-zoom': {
    id: 'iris-zoom',
    label: 'IRIS ZOOM',
    duration: 0.86,
    cooldownMs: 150,
    easing: easeCinematicGlide,
  },
  'diagonal-blade': {
    id: 'diagonal-blade',
    label: 'BLADE SLASH',
    duration: 0.56,
    cooldownMs: 120,
    easing: easeSharpBlade,
  },
}

const STYLE_CYCLE: ScrollStyle[] = [
  'slide-snappy',
  'horizontal-curtain',
  'iris-zoom',
  'diagonal-blade',
]

// Distinct signature style per forward transition; Home <-> Portofolio uses monochrome noise dissolve
const PAIR_STYLE_MAP: Record<string, ScrollStyle> = {
  'hero->portfolio': 'noise-dissolve',
  'portfolio->tentang': 'horizontal-curtain',
  'tentang->penutup': 'iris-zoom',
  'penutup->tentang': 'diagonal-blade',
  'tentang->portfolio': 'iris-zoom',
  'portfolio->hero': 'noise-dissolve',
}

export function pickNextScrollStyle(
  fromId: string | null,
  toId: string,
  lastStyle: ScrollStyle | null
): ScrollStyle {
  const pairKey = fromId ? `${fromId}->${toId}` : ''
  let candidate = PAIR_STYLE_MAP[pairKey]
  if (!candidate) {
    const prevIdx = lastStyle ? STYLE_CYCLE.indexOf(lastStyle) : -1
    candidate = STYLE_CYCLE[(prevIdx + 1) % STYLE_CYCLE.length]
  }
  // Never repeat the exact same scroll style consecutively (except hero<->portfolio signature tear)
  if (candidate !== 'noise-dissolve' && candidate === lastStyle) {
    const idx = STYLE_CYCLE.indexOf(candidate)
    candidate = STYLE_CYCLE[(idx + 1) % STYLE_CYCLE.length]
  }
  return candidate
}

/**
 * Applies the matching shell entrance animation (clip-path + transform + veil)
 * for any of the 4 scroll styles. Always clears transform/clipPath on completion
 * so settled pages rest pixel-exact.
 */
export function applySectionEnterVisual(
  tl: gsap.core.Timeline,
  visualTarget: HTMLElement,
  veil: HTMLElement,
  style: ScrollStyle,
  direction: 1 | -1,
  scale: number,
  isMobile: boolean
): void {
  const fullInset = 'inset(0% 0% 0% 0% round 0px)'
  const fullPoly = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'

  if (style === 'noise-dissolve') {
    // WebGL noise overlay carries the tear; give the incoming stage only a subtle depth settle
    tl.fromTo(
      visualTarget,
      { scale: 1 + 0.025 * scale },
      { scale: 1, duration: isMobile ? 0.52 : 0.68, ease: 'power3.out' },
      0.12
    ).set(veil, { opacity: 0 }, 0)
    return
  }

  if (style === 'horizontal-curtain') {
    const startClip =
      direction > 0
        ? 'inset(0% 96% 0% 0% round 0px)'
        : 'inset(0% 0% 0% 96% round 0px)'
    tl.fromTo(
      visualTarget,
      {
        clipPath: startClip,
        xPercent: direction * (isMobile ? 4 : 6),
        skewX: -direction * (isMobile ? 1.5 : 3.2) * scale,
      },
      {
        clipPath: fullInset,
        xPercent: 0,
        skewX: 0,
        duration: isMobile ? 0.5 : 0.66,
        ease: 'expo.out',
      },
      0
    ).fromTo(
      veil,
      { opacity: 0.36 },
      { opacity: 0, duration: 0.42, ease: 'power3.out' },
      0.06
    )
    return
  }

  if (style === 'iris-zoom') {
    const startClip = isMobile
      ? 'inset(12% 9% 12% 9% round 22px)'
      : 'inset(15% 11% 15% 11% round 30px)'
    tl.fromTo(
      visualTarget,
      {
        clipPath: startClip,
        scale: 1 - 0.08 * scale,
      },
      {
        clipPath: fullInset,
        scale: 1,
        duration: isMobile ? 0.62 : 0.86,
        ease: 'power4.out',
      },
      0
    ).fromTo(
      veil,
      { opacity: 0.5 },
      { opacity: 0, duration: 0.64, ease: 'power2.out' },
      0.08
    )
    return
  }

  if (style === 'diagonal-blade') {
    const startClip =
      direction > 0
        ? 'polygon(0% 100%, 100% 68%, 100% 100%, 0% 100%)'
        : 'polygon(0% 0%, 100% 0%, 100% 32%, 0% 0%)'
    tl.fromTo(
      visualTarget,
      {
        clipPath: startClip,
        scale: 1 + 0.055 * scale,
      },
      {
        clipPath: fullPoly,
        scale: 1,
        duration: isMobile ? 0.46 : 0.6,
        ease: 'power4.out',
      },
      0
    ).fromTo(
      veil,
      { opacity: 0.44 },
      { opacity: 0, duration: 0.38, ease: 'steps(4)' },
      0.04
    )
    return
  }

  // Default: 'slide-snappy' (crisp vertical curtain lift/drop)
  const startClip =
    direction > 0
      ? 'inset(22% 0% 0% 0% round 0px)'
      : 'inset(0% 0% 22% 0% round 0px)'
  tl.fromTo(
    visualTarget,
    {
      clipPath: startClip,
      yPercent: direction * (isMobile ? 4 : 6),
      scale: 1 - 0.025 * scale,
    },
    {
      clipPath: fullInset,
      yPercent: 0,
      scale: 1,
      duration: isMobile ? 0.5 : 0.68,
      ease: 'power3.out',
    },
    0
  ).fromTo(
    veil,
    { opacity: 0.38 },
    { opacity: 0, duration: 0.48, ease: 'power3.out' },
    0.04
  )
}

/** Applies the contrasting outgoing motion matching the active ScrollStyle. */
export function applySectionLeaveVisual(
  tl: gsap.core.Timeline,
  visualTarget: HTMLElement,
  veil: HTMLElement,
  style: ScrollStyle,
  direction: 1 | -1,
  scale: number,
  isMobile: boolean
): void {
  if (style === 'noise-dissolve') {
    tl.to(
      visualTarget,
      { scale: 1 - 0.02 * scale, duration: 0.36, ease: 'power2.in' },
      0
    ).set(veil, { opacity: 0 }, 0)
    return
  }

  if (style === 'horizontal-curtain') {
    tl.to(
      visualTarget,
      {
        xPercent: -direction * (isMobile ? 4 : 8),
        skewX: direction * (isMobile ? 1 : 2.2) * scale,
        scale: 1 - 0.03 * scale,
        duration: 0.46,
        ease: 'power3.inOut',
      },
      0
    ).to(veil, { opacity: 0.46, duration: 0.4, ease: 'power2.out' }, 0)
    return
  }

  if (style === 'iris-zoom') {
    tl.to(
      visualTarget,
      {
        scale: 1 + 0.1 * scale,
        duration: 0.56,
        ease: 'power2.inOut',
      },
      0
    ).to(veil, { opacity: 0.55, duration: 0.48, ease: 'power2.out' }, 0)
    return
  }

  if (style === 'diagonal-blade') {
    tl.to(
      visualTarget,
      {
        scale: 1 - 0.09 * scale,
        rotate: -direction * (isMobile ? 0.6 : 1.2) * scale,
        duration: 0.4,
        ease: 'power3.in',
      },
      0
    ).to(veil, { opacity: 0.52, duration: 0.34, ease: 'power2.out' }, 0)
    return
  }

  // 'slide-snappy'
  tl.to(
    visualTarget,
    {
      yPercent: -direction * (isMobile ? 3 : 4.5),
      scale: 1 - 0.045 * scale,
      duration: 0.48,
      ease: 'power3.inOut',
    },
    0
  ).to(veil, { opacity: 0.44, duration: 0.42, ease: 'power2.out' }, 0)
}

/* -------------------------------------------------------------------------- */
/* Page Transition Engine (onEnter / onLeave, multi-style choreography)       */
/* -------------------------------------------------------------------------- */

export interface PageTransitionCallbacks {
  onEnter?: (
    el: HTMLElement,
    direction: 1 | -1,
    isMobile: boolean,
    style: ScrollStyle
  ) => void
  onLeave?: (
    el: HTMLElement,
    direction: 1 | -1,
    isMobile: boolean,
    style: ScrollStyle
  ) => void
}

export interface PageTransitionEngine {
  transition: (
    fromId: string | null,
    toId: string,
    direction: 1 | -1,
    style?: ScrollStyle
  ) => ScrollStyle
  getLastStyle: () => ScrollStyle | null
  destroy: () => void
}

function ensureDimVeil(section: HTMLElement): HTMLElement {
  let veil = section.querySelector<HTMLElement>(':scope > .v4-dim-veil')
  if (!veil) {
    veil = document.createElement('div')
    veil.className = 'v4-dim-veil'
    veil.setAttribute('aria-hidden', 'true')
    section.appendChild(veil)
  }
  return veil
}

/**
 * For #portfolio (HelixRibbonHero), target inner .hrh-stage so the outer
 * section's position: sticky stacking context is never shifted or clipped.
 */
function resolveVisualTarget(section: HTMLElement, id: string): HTMLElement {
  if (id === 'portfolio') {
    return section.querySelector<HTMLElement>('.hrh-stage') ?? section
  }
  return section
}

export function createPageTransitionEngine(
  isMobile: boolean,
  customCallbacks: Record<string, PageTransitionCallbacks> = {}
): PageTransitionEngine {
  const scale = getBrutalScale(isMobile)
  const activeTimelines: gsap.core.Timeline[] = []
  let lastStyle: ScrollStyle | null = null
  let noiseDissolve: NoiseDissolveController | null = null

  const track = (tl: gsap.core.Timeline) => {
    activeTimelines.push(tl)
    if (activeTimelines.length > 12) {
      activeTimelines.shift()
    }
    return tl
  }

  const getSection = (id: string | null): HTMLElement | null => {
    if (!id) return null
    return document.getElementById(id)
  }

  const defaultEnter = (
    el: HTMLElement,
    direction: 1 | -1,
    id: string,
    style: ScrollStyle
  ) => {
    const veil = ensureDimVeil(el)
    const visualTarget = resolveVisualTarget(el, id)
    gsap.killTweensOf([el, visualTarget, veil])

    setWillChange([visualTarget, veil], 'transform, clip-path, opacity')
    const tl = track(
      gsap.timeline({
        onComplete: () => {
          gsap.set(visualTarget, { clearProps: 'transform,clipPath' })
          gsap.set(el, { clearProps: 'transform,clipPath' })
          clearWillChange([visualTarget, veil])
        },
      })
    )

    applySectionEnterVisual(tl, visualTarget, veil, style, direction, scale, isMobile)

    // For #hero and #portfolio, keep internal choreography untouched
    if (id === 'hero' || id === 'portfolio') return

    const primaryTargets =
      id === 'tentang'
        ? el.querySelectorAll('.v2-label, .v2-about-copy, .v2-skill-frame')
        : el.querySelectorAll('.v2-label, .v2-contact-lead, .v2-email-link, .v2-contact-links')

    if (primaryTargets.length) {
      track(
        slamIn(primaryTargets, {
          isMobile,
          seed: id === 'tentang' ? 11 : 29,
          stagger: isMobile ? 0.045 : 0.06,
          duration: isMobile ? 0.48 : 0.62,
          delay: 0.14,
          hardCutOpacity: true,
          onComplete: () => {
            if (!isMobile) {
              const shakeTarget =
                el.querySelector<HTMLElement>(
                  id === 'tentang' ? '.v2-about-content' : '.v2-contact-inner'
                ) ?? null
              const shake = triggerCameraShake(shakeTarget, isMobile)
              if (shake) track(shake)
            }
          },
        })
      )
    }
  }

  const defaultLeave = (
    el: HTMLElement,
    direction: 1 | -1,
    id: string,
    style: ScrollStyle
  ) => {
    const veil = ensureDimVeil(el)
    const visualTarget = resolveVisualTarget(el, id)
    gsap.killTweensOf([el, visualTarget, veil])
    setWillChange([visualTarget, veil], 'transform, opacity')

    const tl = track(
      gsap.timeline({
        onComplete: () => {
          gsap.set(visualTarget, { clearProps: 'transform,clipPath' })
          gsap.set(el, { clearProps: 'transform,clipPath' })
          gsap.set(veil, { opacity: 0 })
          clearWillChange([visualTarget, veil])
        },
      })
    )

    applySectionLeaveVisual(tl, visualTarget, veil, style, direction, scale, isMobile)

    if (id === 'tentang' || id === 'penutup') {
      const leaveTargets =
        id === 'tentang'
          ? el.querySelectorAll('.v2-label, .v2-about-copy, .v2-skill-frame')
          : el.querySelectorAll('.v2-label, .v2-contact-lead, .v2-email-link, .v2-contact-links')
      if (leaveTargets.length) {
        track(
          flyOut(leaveTargets, {
            isMobile,
            direction,
            seed: id === 'tentang' ? 31 : 47,
            duration: 0.36,
            stagger: 0.015,
          })
        )
      }
    }
  }

  const transition = (
    fromId: string | null,
    toId: string,
    direction: 1 | -1,
    forcedStyle?: ScrollStyle
  ): ScrollStyle => {
    const style = forcedStyle ?? pickNextScrollStyle(fromId, toId, lastStyle)
    lastStyle = style

    if (style === 'noise-dissolve' && fromId && fromId !== toId) {
      if (!noiseDissolve) {
        noiseDissolve = createNoiseDissolveController({ isMobile })
      }
      noiseDissolve.play(direction)
    }

    if (fromId && fromId !== toId) {
      const fromEl = getSection(fromId)
      if (fromEl) {
        const cb = customCallbacks[fromId]?.onLeave
        if (cb) cb(fromEl, direction, isMobile, style)
        else defaultLeave(fromEl, direction, fromId, style)
      }
    }

    const toEl = getSection(toId)
    if (toEl) {
      const cb = customCallbacks[toId]?.onEnter
      if (cb) cb(toEl, direction, isMobile, style)
      else defaultEnter(toEl, direction, toId, style)
    }

    return style
  }

  const destroy = () => {
    for (const tl of activeTimelines) tl.kill()
    activeTimelines.length = 0
    noiseDissolve?.destroy()
    noiseDissolve = null
    document.querySelectorAll<HTMLElement>('.v4-dim-veil').forEach((v) => v.remove())
    document
      .querySelectorAll<HTMLElement>('#hero, #portfolio, #portfolio .hrh-stage, #tentang, #penutup')
      .forEach((el) => {
        gsap.set(el, { clearProps: 'transform,clipPath,willChange' })
      })
  }

  return { transition, getLastStyle: () => lastStyle, destroy }
}

