import gsap from 'gsap'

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
/* Page Transition Engine (onEnter / onLeave, diagonal clip-path wipe + veil) */
/* -------------------------------------------------------------------------- */

export interface PageTransitionCallbacks {
  onEnter?: (el: HTMLElement, direction: 1 | -1, isMobile: boolean) => void
  onLeave?: (el: HTMLElement, direction: 1 | -1, isMobile: boolean) => void
}

export interface PageTransitionEngine {
  transition: (fromId: string | null, toId: string, direction: 1 | -1) => void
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

export function createPageTransitionEngine(
  isMobile: boolean,
  customCallbacks: Record<string, PageTransitionCallbacks> = {}
): PageTransitionEngine {
  const scale = getBrutalScale(isMobile)
  const leaveScale = Number((1 - 0.08 * scale).toFixed(3))
  const activeTimelines: gsap.core.Timeline[] = []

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

  const defaultEnter = (el: HTMLElement, direction: 1 | -1, id: string) => {
    const veil = ensureDimVeil(el)
    gsap.killTweensOf([el, veil])

    // Keep #hero and #portfolio clean (carousel/helix preserve their own choreography)
    if (id === 'hero' || id === 'portfolio') {
      const tl = track(
        gsap.timeline({
          onComplete: () => {
            gsap.set(el, { clearProps: 'transform,clipPath' })
            clearWillChange([el, veil])
          },
        })
      )
      setWillChange([el, veil], 'transform, opacity')
      tl.fromTo(
        veil,
        { opacity: 0.45 },
        { opacity: 0, duration: 0.55, ease: 'power3.out' },
        0
      ).fromTo(
        el,
        { scale: 1 - 0.03 * scale },
        { scale: 1, duration: 0.72, ease: 'power4.out' },
        0
      )
      return
    }

    // Dramatic diagonal clip-path wipe for #tentang and #penutup (#kontak)
    const startClip =
      direction > 0
        ? 'polygon(0% 100%, 100% 82%, 100% 100%, 0% 100%)'
        : 'polygon(0% 0%, 100% 0%, 100% 18%, 0% 0%)'
    const fullClip = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'

    setWillChange([el, veil], 'transform, clip-path, opacity')
    const tl = track(
      gsap.timeline({
        onComplete: () => {
          gsap.set(el, { clearProps: 'transform,clipPath' })
          clearWillChange([el, veil])
        },
      })
    )

    tl.fromTo(
      el,
      { clipPath: startClip, scale: 1 + 0.035 * scale },
      {
        clipPath: fullClip,
        scale: 1,
        duration: isMobile ? 0.58 : 0.78,
        ease: 'power4.out',
      },
      0
    ).fromTo(
      veil,
      { opacity: 0.42 },
      { opacity: 0, duration: 0.55, ease: 'power3.out' },
      0.08
    )

    // Brief signature slam entrance for primary page content (full page choreography expands in Tahap 3 & 4)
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

  const defaultLeave = (el: HTMLElement, direction: 1 | -1, id: string) => {
    const veil = ensureDimVeil(el)
    gsap.killTweensOf([el, veil])
    setWillChange([el, veil], 'transform, opacity')

    const tl = track(
      gsap.timeline({
        onComplete: () => {
          // Reset transform & veil smoothly once offscreen so revisiting starts clean
          gsap.set(el, { clearProps: 'transform,clipPath' })
          gsap.set(veil, { opacity: 0 })
          clearWillChange([el, veil])
        },
      })
    )

    tl.to(el, { scale: leaveScale, duration: 0.52, ease: 'power3.inOut' }, 0).to(
      veil,
      { opacity: 0.48, duration: 0.46, ease: 'power2.out' },
      0
    )

    // Scatter outgoing elements slightly outward on content pages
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

  const transition = (fromId: string | null, toId: string, direction: 1 | -1) => {
    if (fromId && fromId !== toId) {
      const fromEl = getSection(fromId)
      if (fromEl) {
        const cb = customCallbacks[fromId]?.onLeave
        if (cb) cb(fromEl, direction, isMobile)
        else defaultLeave(fromEl, direction, fromId)
      }
    }

    const toEl = getSection(toId)
    if (toEl) {
      const cb = customCallbacks[toId]?.onEnter
      if (cb) cb(toEl, direction, isMobile)
      else defaultEnter(toEl, direction, toId)
    }
  }

  const destroy = () => {
    for (const tl of activeTimelines) tl.kill()
    activeTimelines.length = 0
    document.querySelectorAll<HTMLElement>('.v4-dim-veil').forEach((v) => v.remove())
    document
      .querySelectorAll<HTMLElement>('#hero, #portfolio, #tentang, #penutup')
      .forEach((el) => {
        gsap.set(el, { clearProps: 'transform,clipPath,willChange' })
      })
  }

  return { transition, destroy }
}
