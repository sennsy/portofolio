import gsap from 'gsap'

/**
 * Deterministic pseudo-random helper in [-1, 1] so scattered flying words
 * always take the same balanced choreography across loads and refreshes.
 */
export function seededUnit(index: number, salt = 1): number {
  const x = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123
  return (x - Math.floor(x)) * 2 - 1
}

/**
 * Computes noticeable vertical parallax travel (px) from a data-speed attribute.
 * Maps 0.6 -> ~ -210px, 1.0 -> ~ +20px, 1.65 -> ~ +340px on desktop.
 * Cuts amplitude by 50% on mobile (<768px).
 */
export function getParallaxTravelY(speed: number, mobile: boolean): number {
  const normalized = (speed - 0.95) * 480
  const clamped = Math.max(-380, Math.min(380, Math.round(normalized)))
  return mobile ? Math.round(clamped * 0.5) : clamped
}

/**
 * Computes subtle rotational drift (deg) tied to scroll parallax.
 * Disabled (0deg) on mobile to respect the rule against large mobile rotations.
 */
export function getParallaxRotate(index: number, mobile: boolean): number {
  if (mobile) return 0
  const dir = index % 2 === 0 ? 1 : -1
  const mag = 8 + Math.round(Math.abs(seededUnit(index, 7)) * 16) // 8–24 deg
  return dir * mag
}

export interface FlyingWordsOptions {
  trigger: Element
  start?: string
  end?: string
  scrub?: number | boolean
  stagger?: number
  mobile?: boolean
  duration?: number
}

/**
 * Reusable helper: flies each word from scattered x/y/rotation into place.
 * Animates strictly transform & opacity (compositor-only).
 */
export function createFlyingWordsTween(
  words: NodeListOf<Element> | Element[],
  opts: FlyingWordsOptions
): gsap.core.Tween | null {
  const list = Array.from(words)
  if (!list.length) return null

  const mobile = Boolean(opts.mobile)
  const amp = mobile ? 0.5 : 1

  return gsap.fromTo(
    list,
    {
      x: (i: number) => Math.round(seededUnit(i, 3) * 200 * amp),
      y: (i: number) =>
        Math.round((110 + Math.abs(seededUnit(i, 5)) * 45) * amp),
      rotation: (i: number) =>
        mobile ? 0 : Math.round(seededUnit(i, 9) * 10),
      opacity: 0,
    },
    {
      x: 0,
      y: 0,
      rotation: 0,
      opacity: 1,
      duration: opts.duration ?? (mobile ? 0.85 : 1.15),
      stagger: opts.stagger ?? 0.06,
      ease: 'power3.out',
      clearProps: 'willChange',
      scrollTrigger: {
        trigger: opts.trigger,
        start: opts.start ?? 'top 82%',
        end: opts.end ?? 'bottom 58%',
        scrub: opts.scrub ?? 1,
        invalidateOnRefresh: true,
      },
    }
  )
}

/**
 * Initializes scroll-linked depth parallax (data-speed) + gentle idle sinus drift
 * inside a specific section container.
 * Uses y + rotation for scroll parallax and x for idle drift so axes never collide.
 */
export function initDepthParallax(
  container: Element,
  mobile: boolean
): gsap.core.Tween[] {
  const tweens: gsap.core.Tween[] = []
  const items = Array.from(
    container.querySelectorAll<HTMLElement>('[data-speed]')
  )

  items.forEach((el, idx) => {
    const style = window.getComputedStyle(el)
    if (style.display === 'none') return

    const speed = parseFloat(el.dataset.speed ?? '1')
    const drift = parseFloat(el.dataset.drift ?? '12')
    const targetY = getParallaxTravelY(speed, mobile)
    const targetRot = getParallaxRotate(idx, mobile)

    const parallaxTween = gsap.fromTo(
      el,
      { y: Math.round(-targetY * 0.45), rotation: Math.round(-targetRot * 0.35) },
      {
        y: Math.round(targetY * 0.55),
        rotation: Math.round(targetRot * 0.65),
        ease: 'none',
        scrollTrigger: {
          trigger: container,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1,
          invalidateOnRefresh: true,
        },
      }
    )
    tweens.push(parallaxTween)

    // Gentle idle horizontal sinus drift (6–10s cycle) — never conflicts with scroll y
    const driftAmp = (mobile ? drift * 0.5 : drift) * (idx % 2 === 0 ? 1 : -1)
    const driftDuration = 6 + (idx % 5) * 0.95 // 6.0s – 9.8s
    const driftTween = gsap.to(el, {
      x: driftAmp,
      duration: driftDuration,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    })
    tweens.push(driftTween)
  })

  return tweens
}
