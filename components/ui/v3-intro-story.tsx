import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import '@/src/v3-intro.css'

gsap.registerPlugin(useGSAP)

/** Toggle to false to disable the story intro and restore the original flow verbatim. */
export const SHOW_INTRO = true

const STORAGE_KEY = 'v3_intro_seen'
const BADUT_CUTOUT_SRC = './assets/badut-cutout.webp'
const BADUT_PHOTO_SRC = './assets/badut.webp'
const WANITA_CUTOUT_SRC = './assets/wanita-cutout.webp'
const CONFESS_PHRASE = 'Aku suka kamu…'
let memorySeenThisLoad = false

const SHARED_SCENE_TIMING = {
  scene1: 1.6,
  scene2: 1.8,
  scene3: 1.8,
  scene4: 1.6,
  scene5: 1.3,
  scene6: 1.3,
  scene7: 1.2,
  scene8: 2.2,
  scene9: 1.6,
  scene10: 2.4,
  scene11Reveal: 0.8,
  scene11: 2.6,
  sceneExit: 0.9,
} as const

/** All story durations centralized here (seconds) — identical across desktop and mobile. */
export const INTRO_TIMING = {
  ...SHARED_SCENE_TIMING,
  desktop: SHARED_SCENE_TIMING,
  mobile: SHARED_SCENE_TIMING,
  skipCurtain: 0.45,
} as const

interface OrbitAsset {
  src: string
  width: number
  height: number
  variant: 'logo' | 'card' | 'wide'
  fromX: number
  fromY: number
  toXMobile: number
  toYMobile: number
  rot: number
}

const FINALE_ORBIT_ASSETS: OrbitAsset[] = [
  {
    src: './assets/Logo-navbar.webp',
    width: 128,
    height: 128,
    variant: 'logo',
    fromX: -240,
    fromY: -220,
    toXMobile: -112,
    toYMobile: -116,
    rot: -8,
  },
  {
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    width: 896,
    height: 1600,
    variant: 'card',
    fromX: 250,
    fromY: -200,
    toXMobile: 112,
    toYMobile: -112,
    rot: 7,
  },
  {
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    width: 1200,
    height: 1600,
    variant: 'card',
    fromX: -270,
    fromY: 20,
    toXMobile: -118,
    toYMobile: 108,
    rot: -10,
  },
  {
    src: './assets/agustusan-thumb.jpg',
    width: 1920,
    height: 1080,
    variant: 'wide',
    fromX: 260,
    fromY: 80,
    toXMobile: 106,
    toYMobile: 114,
    rot: 5,
  },
  {
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    width: 900,
    height: 1600,
    variant: 'card',
    fromX: -120,
    fromY: -280,
    toXMobile: 0,
    toYMobile: -168,
    rot: -3,
  },
  {
    src: './assets/logo.webp',
    width: 128,
    height: 128,
    variant: 'logo',
    fromX: 220,
    fromY: 240,
    toXMobile: 96,
    toYMobile: 186,
    rot: 9,
  },
]

interface LenisLike {
  stop?: () => void
  start?: () => void
}

declare global {
  interface Window {
    __introFinished?: boolean
    __shouldPlayIntro?: boolean
    __v3IntroPending?: boolean
    __v3IntroActive?: boolean
    __v2Lenis?: LenisLike | null
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function hasSeenV3Intro(): boolean {
  if (memorySeenThisLoad) return true
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return memorySeenThisLoad
  }
}

export function markV3IntroSeen(): void {
  memorySeenThisLoad = true
  try {
    window.sessionStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Fallback already handled via memorySeenThisLoad (once per page load).
  }
}

export function shouldPlayV3Intro(): boolean {
  if (!SHOW_INTRO) return false
  if (typeof window === 'undefined') return false
  if (prefersReducedMotion()) return false
  const forcePreview = (() => {
    try {
      return new URLSearchParams(window.location.search).get('intro') === '1'
    } catch {
      return false
    }
  })()
  if (forcePreview) return true
  if (window.__shouldPlayIntro === false) return false
  if (window.__shouldPlayIntro === true) return true
  if (hasSeenV3Intro()) return false
  return true
}

function HeartSvg() {
  return (
    <svg
      viewBox="0 0 64 58"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M32 54C32 54 6 37.8 6 19.6C6 10.7 13.1 4 21.4 4C26.7 4 30.2 6.8 32 10.3C33.8 6.8 37.3 4 42.6 4C50.9 4 58 10.7 58 19.6C58 37.8 32 54 32 54Z"
        fill="#e11d2e"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function RoseSvg() {
  return (
    <svg
      viewBox="0 0 80 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M40 48C40 68 38 86 42 104"
        stroke="#F8FAFC"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M39 74C28 73 20 66 19 56C29 56 36 63 39 74Z"
        fill="#F8FAFC"
        stroke="#0B1020"
        strokeWidth="2"
      />
      <path
        d="M41 82C52 80 60 72 60 63C50 64 43 71 41 82Z"
        fill="#F8FAFC"
        stroke="#0B1020"
        strokeWidth="2"
      />
      <path
        d="M40 48C26 48 18 37 21 25C25 14 35 10 40 16C45 10 55 14 59 25C62 37 54 48 40 48Z"
        fill="#F8FAFC"
        stroke="#0B1020"
        strokeWidth="2.5"
      />
      <path
        d="M40 18C32 18 28 24 31 32C34 39 46 39 49 32C52 24 48 18 40 18Z"
        fill="#e11d2e"
      />
      <path
        d="M35 28C37 24 43 24 45 28C43 32 37 32 35 28Z"
        stroke="#F8FAFC"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Fallback placeholder SVG silhouette of a woman in a long dress (halftone style).
 * Used automatically only if /assets/wanita-cutout.webp fails to load.
 */
function WomanSilhouetteFallbackSvg() {
  return (
    <svg
      className="v3-woman-svg-fallback"
      viewBox="0 0 260 390"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="v3-dress-halftone"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.15" fill="rgba(255,255,255,0.22)" />
        </pattern>
      </defs>
      {/* Head / facing away with soft hair */}
      <ellipse cx="132" cy="64" rx="22" ry="26" fill="#0f172a" />
      <path
        d="M110 56C106 84 102 106 94 128C108 118 124 114 134 118C146 112 162 118 176 130C168 104 162 78 154 56C146 36 118 36 110 56Z"
        fill="#0f172a"
        stroke="rgba(248,250,252,0.55)"
        strokeWidth="1.5"
      />
      {/* Long dress silhouette */}
      <path
        d="M114 104C116 96 146 96 148 104L158 164L198 368C164 382 96 382 64 368L104 164L114 104Z"
        fill="#1e293b"
        stroke="rgba(248,250,252,0.58)"
        strokeWidth="1.8"
      />
      <path
        d="M114 104C116 96 146 96 148 104L158 164L198 368C164 382 96 382 64 368L104 164L114 104Z"
        fill="url(#v3-dress-halftone)"
      />
    </svg>
  )
}

export interface IntroStoryProps {
  /** Called right as the exit curtain lifts so the hero beneath is ready. */
  onRevealStart?: () => void
  /** Called once the intro is fully done and unmounted from the DOM. */
  onComplete?: () => void
}

/**
 * v3 IntroStory — Shy Pierrot & unspoken love (Scenes 1–11).
 * - Identical duration on desktop & mobile (19.4s story + 0.9s curtain exit = 20.3s total):
 *   1 → 2 → 3 → 4 (1/3) → 5 (2/3 blush) → 6 (3/3 hide) → 7 (red flash) → 8 (line) → 9 (fade) → 10 (3× RGB glitch) → 11 (circle reveal + wordmark + icons).
 */
export function IntroStory({ onRevealStart, onComplete }: IntroStoryProps) {
  const [shouldMount, setShouldMount] = useState<boolean>(() => {
    const play = shouldPlayV3Intro()
    if (typeof window !== 'undefined') {
      window.__v3IntroPending = play
    }
    return play
  })
  const [loadingDone, setLoadingDone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__introFinished) : false
  )
  const [womanLoadFailed, setWomanLoadFailed] = useState(false)
  const [subtitle, setSubtitle] = useState<string>('')
  const [attemptLabel, setAttemptLabel] = useState<string>('')

  const overlayRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const skipBtnRef = useRef<HTMLButtonElement>(null)
  const progressFillRef = useRef<HTMLDivElement>(null)
  const subtitleElRef = useRef<HTMLSpanElement>(null)
  const counterElRef = useRef<HTMLSpanElement>(null)

  const redFlashRef = useRef<HTMLDivElement>(null)
  const stageScanlinesRef = useRef<HTMLDivElement>(null)

  const actorRef = useRef<HTMLDivElement>(null)
  const actorGradeRef = useRef<HTMLDivElement>(null)
  const actorAuraRef = useRef<HTMLDivElement>(null)
  const actorBlushRef = useRef<HTMLDivElement>(null)
  const cutoutLayerRef = useRef<HTMLDivElement>(null)
  const revealLayerRef = useRef<HTMLDivElement>(null)
  const revealBorderRef = useRef<HTMLDivElement>(null)
  const revealRingRef = useRef<HTMLDivElement>(null)

  const womanRef = useRef<HTMLDivElement>(null)
  const womanGlitchRedRef = useRef<HTMLImageElement>(null)
  const womanGlitchCyanRef = useRef<HTMLImageElement>(null)

  const linkLineDesktopRef = useRef<SVGSVGElement>(null)
  const linkLineDesktopLeftRef = useRef<SVGLineElement>(null)
  const linkLineDesktopRightRef = useRef<SVGLineElement>(null)
  const linkLineMobileRef = useRef<SVGSVGElement>(null)
  const linkLineMobileTopRef = useRef<SVGLineElement>(null)
  const linkLineMobileBottomRef = useRef<SVGLineElement>(null)

  const heartRef = useRef<HTMLDivElement>(null)
  const roseRef = useRef<HTMLDivElement>(null)
  const confessRef = useRef<HTMLDivElement>(null)
  const confessTextRef = useRef<HTMLSpanElement>(null)
  const failBadgeRef = useRef<HTMLDivElement>(null)
  const finaleWordmarkRef = useRef<HTMLDivElement>(null)
  const orbitRefs = useRef<(HTMLDivElement | null)[]>([])

  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const finishedRef = useRef(false)
  const revealCalledRef = useRef(false)

  const lockScroll = useCallback(() => {
    document.documentElement.classList.add('v3-scroll-locked')
    document.body.classList.add('v3-scroll-locked')
    window.__v2Lenis?.stop?.()
  }, [])

  const unlockScroll = useCallback(() => {
    document.documentElement.classList.remove('v3-scroll-locked')
    document.body.classList.remove('v3-scroll-locked')
    window.__v2Lenis?.start?.()
  }, [])

  const triggerRevealStart = useCallback(() => {
    if (revealCalledRef.current) return
    revealCalledRef.current = true
    window.dispatchEvent(new Event('v3:intro-reveal'))
    onRevealStart?.()
  }, [onRevealStart])

  const finalizeIntro = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true

    if (timelineRef.current) {
      timelineRef.current.kill()
      timelineRef.current = null
    }

    markV3IntroSeen()
    window.__v3IntroPending = false
    window.__v3IntroActive = false
    triggerRevealStart()
    unlockScroll()
    window.dispatchEvent(new Event('v3:intro-done'))

    const prev = previousFocusRef.current
    setShouldMount(false)
    onComplete?.()

    window.requestAnimationFrame(() => {
      if (prev && document.contains(prev) && typeof prev.focus === 'function') {
        prev.focus({ preventScroll: true })
      } else {
        document.body.setAttribute('tabindex', '-1')
        document.body.focus({ preventScroll: true })
        document.body.removeAttribute('tabindex')
      }
    })
  }, [onComplete, triggerRevealStart, unlockScroll])

  const handleSkip = useCallback(() => {
    if (finishedRef.current) return
    const overlay = overlayRef.current
    timelineRef.current?.kill()
    timelineRef.current = null

    if (!overlay || prefersReducedMotion()) {
      finalizeIntro()
      return
    }

    triggerRevealStart()
    gsap.to(overlay, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: INTRO_TIMING.skipCurtain,
      ease: 'expo.inOut',
      onComplete: finalizeIntro,
    })
  }, [finalizeIntro, triggerRevealStart])

  // Notify immediately when skipped via SHOW_INTRO, reduced motion, or sessionStorage.
  useEffect(() => {
    if (!shouldMount) {
      window.__v3IntroPending = false
      window.__v3IntroActive = false
      triggerRevealStart()
      onComplete?.()
      window.dispatchEvent(new Event('v3:intro-done'))
    }
  }, [shouldMount, onComplete, triggerRevealStart])

  // Wait for the existing #intro loading sequence to complete untouched.
  useEffect(() => {
    if (!shouldMount) return
    if (window.__introFinished) {
      setLoadingDone(true)
      return
    }

    const onLegacyIntroDone = () => {
      setLoadingDone(true)
    }
    window.addEventListener('immszkyy:intro-done', onLegacyIntroDone, {
      once: true,
    })

    const safety = window.setTimeout(() => {
      if (window.__introFinished || !document.getElementById('intro')) {
        setLoadingDone(true)
      }
    }, 4500)

    return () => {
      window.removeEventListener('immszkyy:intro-done', onLegacyIntroDone)
      window.clearTimeout(safety)
    }
  }, [shouldMount])

  // Conditionally preload cutout + woman + reveal photo only when intro plays.
  useEffect(() => {
    if (!shouldMount) return
    const appended: HTMLLinkElement[] = []
    ;[BADUT_CUTOUT_SRC, WANITA_CUTOUT_SRC, BADUT_PHOTO_SRC].forEach((href) => {
      if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = 'image'
      link.type = 'image/webp'
      link.href = href
      document.head.appendChild(link)
      appended.push(link)
    })
    return () => {
      appended.forEach((l) => l.remove())
    }
  }, [shouldMount])

  // Lock scroll, capture/move focus to Skip, trap Tab, and listen for Esc once active.
  useEffect(() => {
    if (!shouldMount || !loadingDone) return

    window.__v3IntroPending = false
    window.__v3IntroActive = true
    previousFocusRef.current = document.activeElement as HTMLElement | null
    lockScroll()

    const focusTimer = window.requestAnimationFrame(() => {
      skipBtnRef.current?.focus({ preventScroll: true })
    })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleSkip()
      } else if (e.key === 'Tab') {
        e.preventDefault()
        skipBtnRef.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.cancelAnimationFrame(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      if (!finishedRef.current) {
        unlockScroll()
      }
    }
  }, [shouldMount, loadingDone, lockScroll, unlockScroll, handleSkip])

  // Single labeled GSAP timeline using INTRO_TIMING
  useGSAP(
    () => {
      if (!shouldMount || !loadingDone || finishedRef.current) return
      const overlay = overlayRef.current
      const frameEl = frameRef.current
      const fillEl = progressFillRef.current
      const subtitleEl = subtitleElRef.current
      const counterEl = counterElRef.current
      const redFlashEl = redFlashRef.current
      const stageScanlines = stageScanlinesRef.current
      const actorEl = actorRef.current
      const actorGradeEl = actorGradeRef.current
      const actorAuraEl = actorAuraRef.current
      const actorBlushEl = actorBlushRef.current
      const cutoutLayerEl = cutoutLayerRef.current
      const revealLayerEl = revealLayerRef.current
      const revealBorderEl = revealBorderRef.current
      const revealRingEl = revealRingRef.current
      const womanEl = womanRef.current
      const wGlitchRed = womanGlitchRedRef.current
      const wGlitchCyan = womanGlitchCyanRef.current
      const lineDesktopSvg = linkLineDesktopRef.current
      const lineDesktopL = linkLineDesktopLeftRef.current
      const lineDesktopR = linkLineDesktopRightRef.current
      const lineMobileSvg = linkLineMobileRef.current
      const lineMobileT = linkLineMobileTopRef.current
      const lineMobileB = linkLineMobileBottomRef.current
      const heartEl = heartRef.current
      const roseEl = roseRef.current
      const confessEl = confessRef.current
      const confessTextEl = confessTextRef.current
      const failBadge = failBadgeRef.current
      const finaleWordmark = finaleWordmarkRef.current
      const orbitEls = orbitRefs.current.filter(
        (el): el is HTMLDivElement => el !== null
      )

      if (
        !overlay ||
        !frameEl ||
        !fillEl ||
        !subtitleEl ||
        !counterEl ||
        !redFlashEl ||
        !stageScanlines ||
        !actorEl ||
        !actorGradeEl ||
        !actorAuraEl ||
        !actorBlushEl ||
        !cutoutLayerEl ||
        !revealLayerEl ||
        !revealBorderEl ||
        !revealRingEl ||
        !womanEl ||
        !lineDesktopSvg ||
        !lineDesktopL ||
        !lineDesktopR ||
        !lineMobileSvg ||
        !lineMobileT ||
        !lineMobileB ||
        !heartEl ||
        !roseEl ||
        !confessEl ||
        !confessTextEl ||
        !failBadge ||
        !finaleWordmark
      ) {
        return
      }

      const isMobile = window.matchMedia('(max-width: 768px)').matches
      const vw = window.innerWidth
      const vh = window.innerHeight

      const desktopOrbitCoords = [
        { x: -Math.min(vw * 0.22, 290), y: -Math.min(vh * 0.22, 170) },
        { x: Math.min(vw * 0.24, 320), y: -Math.min(vh * 0.2, 155) },
        { x: -Math.min(vw * 0.36, 460), y: -Math.min(vh * 0.06, 44) },
        { x: Math.min(vw * 0.33, 430), y: Math.min(vh * 0.08, 64) },
        { x: 0, y: -Math.min(vh * 0.29, 225) },
        { x: Math.min(vw * 0.2, 260), y: Math.min(vh * 0.24, 185) },
      ]

      const setSub = (text: string) => {
        setSubtitle(text)
        gsap.fromTo(
          subtitleEl,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.26, ease: 'power2.out', overwrite: true }
        )
      }

      const setCounter = (text: string) => {
        setAttemptLabel(text)
        if (!text) return
        gsap.fromTo(
          counterEl,
          { opacity: 0, y: 5, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power2.out', overwrite: true }
        )
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: finalizeIntro,
      })
      timelineRef.current = tl

      // Helper: letter-by-letter typing then deleting on "Aku suka kamu…"
      const addConfessTyping = (atTime: number, totalDur: number) => {
        const proxy = { count: 0 }
        confessTextEl.textContent = ''
        tl.to(
          proxy,
          {
            count: CONFESS_PHRASE.length,
            duration: totalDur * 0.44,
            ease: 'none',
            onUpdate: () => {
              confessTextEl.textContent = CONFESS_PHRASE.slice(
                0,
                Math.round(proxy.count)
              )
            },
          },
          atTime + 0.08
        )
        tl.to(
          proxy,
          {
            count: 0,
            duration: totalDur * 0.3,
            ease: 'none',
            onUpdate: () => {
              confessTextEl.textContent = CONFESS_PHRASE.slice(
                0,
                Math.round(proxy.count)
              )
            },
          },
          atTime + totalDur * 0.64
        )
      }

      // Helper: RGB-split glitch pulse on woman silhouette (Scene 10)
      const addWomanGlitch = (
        atTime: number,
        duration: number,
        shiftPx: number,
        intensity: number,
        baseX: number,
        baseY: number,
        baseScale: number
      ) => {
        const steps = 4
        const stepDur = duration / steps
        const pattern = [1, -1, 0.7, -0.35]

        tl.set(womanEl, { x: baseX, y: baseY, scale: baseScale, opacity: 0.85 }, atTime)
        tl.to(stageScanlines, { opacity: Math.min(0.85, 0.45 * intensity), duration: 0.05 }, atTime)

        pattern.forEach((dir, idx) => {
          const t = atTime + idx * stepDur
          if (wGlitchRed && wGlitchCyan) {
            tl.set(
              wGlitchRed,
              { x: dir * shiftPx, y: (idx % 2 === 0 ? -1 : 1) * intensity * 1.4, opacity: Math.min(0.9, 0.64 * intensity) },
              t
            )
            tl.set(
              wGlitchCyan,
              { x: -dir * shiftPx, y: (idx % 2 === 0 ? 1 : -1) * intensity * 1.4, opacity: Math.min(0.85, 0.58 * intensity) },
              t
            )
          }
          tl.set(
            womanEl,
            { x: baseX + dir * shiftPx * 0.35, opacity: idx % 2 === 0 ? 0.92 : 0.72 },
            t
          )
        })

        const endT = atTime + duration
        if (wGlitchRed && wGlitchCyan) {
          tl.set([wGlitchRed, wGlitchCyan], { x: 0, y: 0, opacity: 0 }, endT)
        }
        tl.set(stageScanlines, { opacity: 0 }, endT)
        tl.set(womanEl, { x: baseX, opacity: 0.84 }, endT)
      }

      // Helper: thin red flash + small frame shake (Scene 7)
      const addRedFlashAndShake = (atTime: number) => {
        tl.to(redFlashEl, { opacity: 0.25, duration: 0.06, ease: 'power1.out' }, atTime)
          .to(redFlashEl, { opacity: 0, duration: 0.14, ease: 'power2.in' }, atTime + 0.06)
          .to(frameEl, { x: -7, duration: 0.04, ease: 'power1.inOut' }, atTime)
          .to(frameEl, { x: 7, duration: 0.04, ease: 'power1.inOut' }, atTime + 0.04)
          .to(frameEl, { x: -4, duration: 0.04, ease: 'power1.inOut' }, atTime + 0.08)
          .to(frameEl, { x: 0, duration: 0.05, ease: 'power2.out' }, atTime + 0.12)
      }

      // Helper: Scene 11 circular reveal (cutout -> full red-background badut.webp)
      const addCircleReveal = (atTime: number, revealDur: number) => {
        tl.to(
          revealRingEl,
          { opacity: 0.9, scale: 1.25, duration: revealDur * 0.72, ease: 'power2.out' },
          atTime
        )
          .to(
            revealRingEl,
            { opacity: 0, duration: revealDur * 0.35, ease: 'power1.in' },
            atTime + revealDur * 0.55
          )
          .to(
            revealLayerEl,
            { clipPath: 'circle(125% at 50% 48%)', duration: revealDur, ease: 'power3.inOut' },
            atTime
          )
          .to(
            revealBorderEl,
            { opacity: 1, duration: revealDur * 0.45, ease: 'power2.out' },
            atTime + revealDur * 0.52
          )
          .to(
            cutoutLayerEl,
            { opacity: 0, duration: 0.25, ease: 'power1.out' },
            atTime + revealDur * 0.72
          )
          .to(
            actorAuraEl,
            { opacity: 0.28, duration: 0.35, ease: 'power1.out' },
            atTime + revealDur * 0.6
          )
      }

      // Prepare SVG line lengths for stroke-dashoffset draw (stops short of meeting!)
      const setupLineDash = (el: SVGLineElement, len: number) => {
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len })
      }
      setupLineDash(lineDesktopL, 418)
      setupLineDash(lineDesktopR, 418)
      setupLineDash(lineMobileT, 238)
      setupLineDash(lineMobileB, 238)

      // Explicit initial states
      setAttemptLabel('')
      confessTextEl.textContent = ''
      gsap.set(frameEl, { x: 0 })
      gsap.set([redFlashEl, stageScanlines], { opacity: 0 })
      gsap.set(actorGradeEl, { filter: 'grayscale(0)', rotation: 0 })
      gsap.set(actorAuraEl, { opacity: 0.9, scale: 1 })
      gsap.set(actorBlushEl, { opacity: 0 })
      gsap.set(cutoutLayerEl, { opacity: 1 })
      gsap.set(revealLayerEl, { clipPath: 'circle(0% at 50% 48%)' })
      gsap.set(revealBorderEl, { opacity: 0 })
      gsap.set(revealRingEl, { opacity: 0, scale: 0.18 })
      gsap.set([lineDesktopSvg, lineMobileSvg], { opacity: 0 })
      if (wGlitchRed && wGlitchCyan) {
        gsap.set([wGlitchRed, wGlitchCyan], { x: 0, y: 0, opacity: 0 })
      }
      gsap.set(heartEl, { scale: 0.4, opacity: 0 })
      gsap.set(roseEl, { scale: 0.6, rotation: -16, opacity: 0 })
      gsap.set(confessEl, { scale: 0.8, opacity: 0 })
      gsap.set(failBadge, { scale: 1.24, rotation: -5, opacity: 0 })
      gsap.set(finaleWordmark, { y: 22, scale: 0.88, opacity: 0 })
      orbitEls.forEach((el, idx) => {
        const meta = FINALE_ORBIT_ASSETS[idx]
        const scaleFrom = isMobile ? 1 : 1.85
        gsap.set(el, {
          x: meta ? meta.fromX * scaleFrom : 0,
          y: meta ? meta.fromY * scaleFrom : 0,
          scale: 0.6,
          rotation: meta ? meta.rot * 2 : 0,
          opacity: 0,
        })
      })
      gsap.set(fillEl, { scaleX: 0 })

      if (isMobile) {
        // Mobile layout: woman in UPPER half, clown in LOWER half so they never overlap.
        // Same 11 scenes and exact same durations as desktop (19.4s story + 0.9s exit).
        const tm = INTRO_TIMING
        const topY = -Math.min(vh * 0.16, 138)
        const botY = Math.min(vh * 0.16, 132)
        let t = 0

        gsap.set(actorEl, { x: -vw * 0.72, y: botY, scale: 1, opacity: 0 })
        gsap.set(womanEl, { x: 20, y: topY, scale: 0.94, opacity: 0 })
        gsap.set(heartEl, { x: -58, y: botY - 88 })
        gsap.set(roseEl, { x: 54, y: botY - 26 })
        gsap.set(confessEl, { x: 20, y: botY - 122 })

        // 1: "Ada seseorang yang kusuka." (1.6s)
        tl.addLabel('scene1', t)
          .call(() => setSub('Ada seseorang yang kusuka.'), undefined, t)
          .to(actorEl, { x: -16, y: botY, opacity: 1, duration: 0.95, ease: 'power3.out' }, t)
          .to(womanEl, { x: 24, y: topY, opacity: 0.82, duration: 1.05, ease: 'power2.out' }, t + 0.2)
          .to(fillEl, { scaleX: 0.08, duration: tm.scene1, ease: 'none' }, t)
        t += tm.scene1

        // 2: "Tiap lihat dia, jantungku berisik." (1.8s)
        tl.addLabel('scene2', t)
          .call(() => setSub('Tiap lihat dia, jantungku berisik.'), undefined, t)
          .to(actorGradeEl, { rotation: 6.5, duration: 0.52, ease: 'power2.out' }, t)
          .to(heartEl, { opacity: 1, scale: 1, duration: 0.26, ease: 'back.out(2)' }, t + 0.1)
          .to(heartEl, { scale: 1.24, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 4 }, t + 0.36)
          .to(womanEl, { x: 10, duration: tm.scene2, ease: 'sine.inOut' }, t)
          .to(fillEl, { scaleX: 0.16, duration: tm.scene2, ease: 'none' }, t)
        t += tm.scene2

        // 3: "Kata-katanya sudah kusiapkan." (1.8s)
        tl.addLabel('scene3', t)
          .call(() => setSub('Kata-katanya sudah kusiapkan.'), undefined, t)
          .to(heartEl, { opacity: 0, scale: 0.5, duration: 0.24 }, t)
          .to(actorGradeEl, { rotation: 0, duration: 0.4 }, t)
          .to(confessEl, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)' }, t + 0.05)
          .to(fillEl, { scaleX: 0.25, duration: tm.scene3, ease: 'none' }, t)
        addConfessTyping(t, tm.scene3)
        t += tm.scene3

        // 4: "Hari ini… ah, besok saja." — 1/3 (1.6s)
        tl.addLabel('scene4', t)
          .call(() => {
            setSub('Hari ini… ah, besok saja.')
            setCounter('Percobaan ngomong: 1/3')
          }, undefined, t)
          .to(confessEl, { opacity: 0, scale: 0.85, duration: 0.22 }, t)
          .to(roseEl, { opacity: 1, scale: 1, rotation: -6, duration: 0.28, ease: 'back.out(1.6)' }, t + 0.05)
          .to(actorEl, { x: 0, y: botY - 40, scale: 0.96, duration: 0.68, ease: 'power2.out' }, t)
          .to(roseEl, { x: 64, y: botY - 68, duration: 0.68, ease: 'power2.out' }, t)
          .to(actorEl, { x: -24, y: botY + 12, scale: 0.92, duration: 0.68, ease: 'power2.inOut' }, t + 0.82)
          .to(roseEl, { x: 40, y: botY - 12, duration: 0.68, ease: 'power2.inOut' }, t + 0.82)
          .to(fillEl, { scaleX: 0.34, duration: tm.scene4, ease: 'none' }, t)
        t += tm.scene4

        // 5: "Mulutku kaku." — 2/3 + blushing cheeks (1.3s)
        tl.addLabel('scene5', t)
          .call(() => {
            setSub('Mulutku kaku.')
            setCounter('Percobaan ngomong: 2/3')
          }, undefined, t)
          .to(actorBlushEl, { opacity: 0.92, duration: 0.36, ease: 'power2.out' }, t + 0.08)
          .to(actorEl, { x: 6, y: botY - 48, scale: 0.97, duration: 0.52, ease: 'power2.out' }, t)
          .to(roseEl, { x: 70, y: botY - 78, rotation: -12, duration: 0.52, ease: 'power2.out' }, t)
          .to(actorEl, { x: -30, y: botY + 16, scale: 0.9, duration: 0.56, ease: 'power2.inOut' }, t + 0.62)
          .to(roseEl, { x: 34, y: botY - 8, duration: 0.56, ease: 'power2.inOut' }, t + 0.62)
          .to(fillEl, { scaleX: 0.42, duration: tm.scene5, ease: 'none' }, t)
        t += tm.scene5

        // 6: "Dia lewat. Aku sembunyi." — 3/3 (1.3s)
        tl.addLabel('scene6', t)
          .call(() => {
            setSub('Dia lewat. Aku sembunyi.')
            setCounter('Percobaan ngomong: 3/3')
          }, undefined, t)
          .to(womanEl, { x: -42, opacity: 0.9, duration: tm.scene6, ease: 'power1.inOut' }, t)
          .to(roseEl, { opacity: 0, y: botY + 24, duration: 0.3 }, t)
          .to(actorEl, { x: -vw * 0.42, scale: 0.84, rotation: -6, duration: 0.64, ease: 'power3.in' }, t + 0.08)
          .to(actorBlushEl, { opacity: 0.45, duration: 0.5 }, t + 0.4)
          .to(fillEl, { scaleX: 0.5, duration: tm.scene6, ease: 'none' }, t)
        t += tm.scene6

        // 7: "Ungkapin: gagal." + thin red flash & small shake (1.2s)
        tl.addLabel('scene7', t)
          .call(() => setSub('Ungkapin: gagal.'), undefined, t)
          .to(actorBlushEl, { opacity: 0, duration: 0.3 }, t)
          .to(failBadge, { opacity: 1, scale: 1, rotation: -5, duration: 0.26, ease: 'back.out(1.9)' }, t + 0.06)
          .to(fillEl, { scaleX: 0.57, duration: tm.scene7, ease: 'none' }, t)
        addRedFlashAndShake(t)
        t += tm.scene7

        // 8: "Ya sudah. Kucintai dalam diam." (2.2s) — VERTICAL red line stops short!
        tl.addLabel('scene8', t)
          .call(() => {
            setSub('Ya sudah. Kucintai dalam diam.')
            setCounter('')
          }, undefined, t)
          .to(failBadge, { opacity: 0, scale: 0.82, duration: 0.26 }, t)
          .to(womanEl, { x: 0, y: topY - 10, scale: 0.86, opacity: 0.8, duration: 0.72, ease: 'power3.inOut' }, t)
          .to(actorEl, { x: 0, y: botY + 10, scale: 0.86, rotation: 0, duration: 0.72, ease: 'power3.inOut' }, t)
          .to(lineMobileSvg, { opacity: 1, duration: 0.25 }, t + 0.28)
          .to(lineMobileT, { strokeDashoffset: 56, duration: 1.35, ease: 'power2.inOut' }, t + 0.32)
          .to(lineMobileB, { strokeDashoffset: 56, duration: 1.35, ease: 'power2.inOut' }, t + 0.32)
          .to(fillEl, { scaleX: 0.69, duration: tm.scene8, ease: 'none' }, t)
        t += tm.scene8

        // 9: "Aku berusaha melupakan." (1.6s) — progress fills, woman fades out
        tl.addLabel('scene9', t)
          .call(() => setSub('Aku berusaha melupakan.'), undefined, t)
          .to(lineMobileSvg, { opacity: 0, duration: 0.55, ease: 'power2.in' }, t)
          .to(womanEl, { opacity: 0, y: topY - 34, duration: 1.1, ease: 'power2.in' }, t + 0.08)
          .to(actorEl, { x: 0, y: botY, scale: 0.92, duration: 0.9, ease: 'power2.inOut' }, t + 0.2)
          .to(fillEl, { scaleX: 1, duration: tm.scene9, ease: 'power2.inOut' }, t)
        t += tm.scene9

        // 10: "Melupakan: gagal." (2.4s) — 3× accelerating RGB-split glitch!
        tl.addLabel('scene10', t)
          .call(() => {
            setSub('Melupakan: gagal.')
            setCounter('Percobaan lupa: 1/3')
          }, undefined, t)
          .to(fillEl, { scaleX: 0.48, duration: 0.45, ease: 'power2.in' }, t)

        addWomanGlitch(t + 0.14, 0.54, 8, 1.1, 0, topY - 10, 0.86)
        tl.call(() => setCounter('Percobaan lupa: 2/3'), undefined, t + 0.88)
        tl.to(womanEl, { opacity: 0.18, duration: 0.14 }, t + 0.72)
        addWomanGlitch(t + 0.88, 0.42, 12, 1.38, 0, topY - 14, 0.9)
        tl.call(() => setCounter('Percobaan lupa: 3/3'), undefined, t + 1.52)
        tl.to(womanEl, { opacity: 0.15, duration: 0.12 }, t + 1.36)
        addWomanGlitch(t + 1.52, 0.34, 16, 1.65, 0, topY - 18, 0.94)
        tl.to(fillEl, { scaleX: 0.32, duration: 0.38, ease: 'power2.in' }, t + 1.52)
        t += tm.scene10

        // 11: "Yang tak terucap, kujadikan karya." (2.6s) + reveal + wordmark + icons
        tl.addLabel('scene11', t)
          .call(() => {
            setSub('Yang tak terucap, kujadikan karya.')
            setCounter('')
          }, undefined, t)
          .to(womanEl, { opacity: 0, y: topY - 28, duration: 0.42, ease: 'power2.in' }, t)
          .to(actorEl, { x: 0, y: 0, scale: 1.06, rotation: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, t)
          .to(fillEl, { scaleX: 1, duration: tm.scene11, ease: 'power2.inOut' }, t)

        addCircleReveal(t + 0.1, tm.scene11Reveal)

        const tuckAt = t + tm.scene11Reveal * 1.02
        tl.to(
          actorEl,
          { x: -Math.min(vw * 0.3, 118), y: 156, scale: 0.44, rotation: -8, opacity: 0.94, duration: 0.85, ease: 'power3.inOut' },
          tuckAt
        ).to(
          finaleWordmark,
          { opacity: 1, y: -14, scale: 1, duration: 0.72, ease: 'expo.out' },
          tuckAt + 0.16
        )
        orbitEls.forEach((el, idx) => {
          const meta = FINALE_ORBIT_ASSETS[idx]
          if (!meta) return
          tl.to(
            el,
            { x: meta.toXMobile, y: meta.toYMobile, scale: 1, rotation: meta.rot, opacity: 1, duration: 0.84, ease: 'power3.out' },
            tuckAt + 0.14 + idx * 0.06
          )
        })
        t += tm.scene11

        tl.addLabel('sceneExit', t)
          .call(triggerRevealStart, undefined, t)
          .to(overlay, { clipPath: 'inset(0% 0% 100% 0%)', duration: tm.sceneExit, ease: 'expo.inOut' }, t)
      } else {
        // Desktop fullscreen sequence (~19.4s story + 0.9s curtain exit, all durations in INTRO_TIMING.desktop)
        const td = INTRO_TIMING.desktop
        const actorLeftX = -Math.min(vw * 0.25, 340)
        const womanRightX = Math.min(vw * 0.26, 360)
        let t = 0

        gsap.set(actorEl, { x: -vw * 0.62, y: 16, scale: 0.98, opacity: 0 })
        gsap.set(womanEl, { x: womanRightX + 90, y: 20, scale: 0.94, opacity: 0 })
        gsap.set(heartEl, { x: actorLeftX + 108, y: -vh * 0.16 })
        gsap.set(roseEl, { x: actorLeftX + 128, y: vh * 0.08 })
        gsap.set(confessEl, { x: actorLeftX + 175, y: -vh * 0.12 })

        // 1: "Ada seseorang yang kusuka." (1.6s)
        tl.addLabel('scene1', t)
          .call(() => setSub('Ada seseorang yang kusuka.'), undefined, t)
          .to(actorEl, { x: actorLeftX, y: 14, scale: 1, opacity: 1, duration: 0.95, ease: 'power3.out' }, t)
          .to(womanEl, { x: womanRightX, y: 20, scale: 0.96, opacity: 0.82, duration: 1.05, ease: 'power2.out' }, t + 0.2)
          .to(fillEl, { scaleX: 0.08, duration: td.scene1, ease: 'none' }, t)
        t += td.scene1

        // 2: "Tiap lihat dia, jantungku berisik." (1.8s)
        tl.addLabel('scene2', t)
          .call(() => setSub('Tiap lihat dia, jantungku berisik.'), undefined, t)
          .to(actorGradeEl, { rotation: 6.5, duration: 0.52, ease: 'power2.out' }, t)
          .to(heartEl, { opacity: 1, scale: 1, duration: 0.26, ease: 'back.out(2)' }, t + 0.1)
          .to(heartEl, { scale: 1.24, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 4 }, t + 0.36)
          .to(womanEl, { x: womanRightX - 18, duration: td.scene2, ease: 'sine.inOut' }, t)
          .to(fillEl, { scaleX: 0.16, duration: td.scene2, ease: 'none' }, t)
        t += td.scene2

        // 3: "Kata-katanya sudah kusiapkan." (1.8s)
        tl.addLabel('scene3', t)
          .call(() => setSub('Kata-katanya sudah kusiapkan.'), undefined, t)
          .to(heartEl, { opacity: 0, scale: 0.5, duration: 0.24 }, t)
          .to(actorGradeEl, { rotation: 0, duration: 0.4 }, t)
          .to(confessEl, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)' }, t + 0.05)
          .to(fillEl, { scaleX: 0.25, duration: td.scene3, ease: 'none' }, t)
        addConfessTyping(t, td.scene3)
        t += td.scene3

        // 4: "Hari ini… ah, besok saja." — 1/3 (1.6s)
        tl.addLabel('scene4', t)
          .call(() => {
            setSub('Hari ini… ah, besok saja.')
            setCounter('Percobaan ngomong: 1/3')
          }, undefined, t)
          .to(confessEl, { opacity: 0, scale: 0.85, duration: 0.22 }, t)
          .to(roseEl, { opacity: 1, scale: 1, rotation: -6, duration: 0.28, ease: 'back.out(1.6)' }, t + 0.05)
          .to(actorEl, { x: -34, scale: 1.01, duration: 0.68, ease: 'power2.out' }, t)
          .to(roseEl, { x: 96, y: vh * 0.06, duration: 0.68, ease: 'power2.out' }, t)
          .to(actorEl, { x: actorLeftX - 10, scale: 0.96, duration: 0.68, ease: 'power2.inOut' }, t + 0.82)
          .to(roseEl, { x: actorLeftX + 118, y: vh * 0.09, duration: 0.68, ease: 'power2.inOut' }, t + 0.82)
          .to(fillEl, { scaleX: 0.34, duration: td.scene4, ease: 'none' }, t)
        t += td.scene4

        // 5: "Mulutku kaku." — 2/3 + blushing cheeks (1.3s)
        tl.addLabel('scene5', t)
          .call(() => {
            setSub('Mulutku kaku.')
            setCounter('Percobaan ngomong: 2/3')
          }, undefined, t)
          .to(actorBlushEl, { opacity: 0.92, duration: 0.36, ease: 'power2.out' }, t + 0.08)
          .to(actorEl, { x: 8, scale: 1.02, duration: 0.52, ease: 'power2.out' }, t)
          .to(roseEl, { x: 138, y: vh * 0.06, rotation: -12, duration: 0.52, ease: 'power2.out' }, t)
          .to(actorEl, { x: actorLeftX - 24, scale: 0.94, duration: 0.56, ease: 'power2.inOut' }, t + 0.62)
          .to(roseEl, { x: actorLeftX + 104, y: vh * 0.1, duration: 0.56, ease: 'power2.inOut' }, t + 0.62)
          .to(fillEl, { scaleX: 0.42, duration: td.scene5, ease: 'none' }, t)
        t += td.scene5

        // 6: "Dia lewat. Aku sembunyi." — 3/3 (1.3s)
        tl.addLabel('scene6', t)
          .call(() => {
            setSub('Dia lewat. Aku sembunyi.')
            setCounter('Percobaan ngomong: 3/3')
          }, undefined, t)
          .to(womanEl, { x: -vw * 0.08, opacity: 0.9, duration: td.scene6, ease: 'power1.inOut' }, t)
          .to(roseEl, { opacity: 0, y: vh * 0.18, duration: 0.3 }, t)
          .to(actorEl, { x: -vw * 0.44, scale: 0.88, rotation: -6, duration: 0.64, ease: 'power3.in' }, t + 0.08)
          .to(actorBlushEl, { opacity: 0.45, duration: 0.5 }, t + 0.4)
          .to(fillEl, { scaleX: 0.5, duration: td.scene6, ease: 'none' }, t)
        t += td.scene6

        // 7: "Ungkapin: gagal." — thin red flash + small shake (1.2s)
        tl.addLabel('scene7', t)
          .call(() => setSub('Ungkapin: gagal.'), undefined, t)
          .to(actorBlushEl, { opacity: 0, duration: 0.3 }, t)
          .to(failBadge, { opacity: 1, scale: 1, rotation: -5, duration: 0.26, ease: 'back.out(1.9)' }, t + 0.06)
          .to(fillEl, { scaleX: 0.57, duration: td.scene7, ease: 'none' }, t)
        addRedFlashAndShake(t)
        t += td.scene7

        // 8: "Ya sudah. Kucintai dalam diam." (2.2s) — horizontal red line stops before meeting!
        tl.addLabel('scene8', t)
          .call(() => {
            setSub('Ya sudah. Kucintai dalam diam.')
            setCounter('')
          }, undefined, t)
          .to(failBadge, { opacity: 0, scale: 0.82, duration: 0.26 }, t)
          .to(actorEl, { x: -Math.min(vw * 0.32, 410), y: 20, scale: 0.88, rotation: 0, duration: 0.72, ease: 'power3.inOut' }, t)
          .to(womanEl, { x: Math.min(vw * 0.32, 410), y: 22, scale: 0.88, opacity: 0.8, duration: 0.72, ease: 'power3.inOut' }, t)
          .to(lineDesktopSvg, { opacity: 1, duration: 0.25 }, t + 0.28)
          .to(lineDesktopL, { strokeDashoffset: 58, duration: 1.35, ease: 'power2.inOut' }, t + 0.32)
          .to(lineDesktopR, { strokeDashoffset: 58, duration: 1.35, ease: 'power2.inOut' }, t + 0.32)
          .to(fillEl, { scaleX: 0.69, duration: td.scene8, ease: 'none' }, t)
        t += td.scene8

        // 9: "Aku berusaha melupakan." (1.6s) — progress fills, woman fades out
        tl.addLabel('scene9', t)
          .call(() => setSub('Aku berusaha melupakan.'), undefined, t)
          .to(lineDesktopSvg, { opacity: 0, duration: 0.55, ease: 'power2.in' }, t)
          .to(womanEl, { opacity: 0, x: Math.min(vw * 0.36, 460), duration: 1.1, ease: 'power2.in' }, t + 0.08)
          .to(actorEl, { x: -Math.min(vw * 0.16, 220), scale: 0.94, duration: 0.9, ease: 'power2.inOut' }, t + 0.2)
          .to(fillEl, { scaleX: 1, duration: td.scene9, ease: 'power2.inOut' }, t)
        t += td.scene9

        // 10: "Melupakan: gagal." (2.4s) — woman reappears with 3× accelerating RGB-split glitch!
        tl.addLabel('scene10', t)
          .call(() => {
            setSub('Melupakan: gagal.')
            setCounter('Percobaan lupa: 1/3')
          }, undefined, t)
          .to(fillEl, { scaleX: 0.48, duration: 0.45, ease: 'power2.in' }, t)

        addWomanGlitch(t + 0.14, 0.54, 9, 1.1, womanRightX - 30, 20, 0.9)
        tl.call(() => setCounter('Percobaan lupa: 2/3'), undefined, t + 0.88)
        tl.to(womanEl, { opacity: 0.18, duration: 0.14 }, t + 0.72)
        addWomanGlitch(t + 0.88, 0.42, 14, 1.38, womanRightX - 42, 16, 0.94)
        tl.call(() => setCounter('Percobaan lupa: 3/3'), undefined, t + 1.52)
        tl.to(womanEl, { opacity: 0.15, duration: 0.12 }, t + 1.36)
        addWomanGlitch(t + 1.52, 0.34, 20, 1.65, womanRightX - 54, 12, 0.97)
        tl.to(fillEl, { scaleX: 0.32, duration: 0.38, ease: 'power2.in' }, t + 1.52)
        t += td.scene10

        // 11: "Yang tak terucap, kujadikan karya." (2.6s) — reveal + wordmark + icons
        tl.addLabel('scene11', t)
          .call(() => {
            setSub('Yang tak terucap, kujadikan karya.')
            setCounter('')
          }, undefined, t)
          .to(womanEl, { opacity: 0, x: womanRightX + 40, duration: 0.42, ease: 'power2.in' }, t)
          .to(actorEl, { x: 0, y: 0, scale: 0.95, rotation: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, t)
          .to(fillEl, { scaleX: 1, duration: td.scene11, ease: 'power2.inOut' }, t)

        addCircleReveal(t + 0.1, td.scene11Reveal)

        const tuckAt = t + td.scene11Reveal * 1.02
        tl.to(
          actorEl,
          {
            x: -Math.min(vw * 0.35, 435),
            y: Math.min(vh * 0.22, 175),
            scale: 0.34,
            rotation: -7,
            opacity: 0.95,
            duration: 0.85,
            ease: 'power3.inOut',
          },
          tuckAt
        ).to(
          finaleWordmark,
          { opacity: 1, y: -8, scale: 1, duration: 0.72, ease: 'expo.out' },
          tuckAt + 0.16
        )

        orbitEls.forEach((el, idx) => {
          const meta = FINALE_ORBIT_ASSETS[idx]
          const target = desktopOrbitCoords[idx]
          if (!meta || !target) return
          tl.to(
            el,
            {
              x: target.x,
              y: target.y,
              scale: 1,
              rotation: meta.rot,
              opacity: 1,
              duration: 0.84,
              ease: 'power3.out',
            },
            tuckAt + 0.14 + idx * 0.06
          )
        })
        t += td.scene11

        // Curtain exit transition (0.9s)
        tl.addLabel('sceneExit', t)
          .call(triggerRevealStart, undefined, t)
          .to(
            overlay,
            { clipPath: 'inset(0% 0% 100% 0%)', duration: td.sceneExit, ease: 'expo.inOut' },
            t
          )
      }

      return () => {
        tl.kill()
        timelineRef.current = null
      }
    },
    { scope: overlayRef, dependencies: [shouldMount, loadingDone] }
  )

  if (!shouldMount) return null

  return (
    <div
      ref={overlayRef}
      className={`v3-intro-overlay${loadingDone ? '' : ' v3-is-hidden'}`}
      role="dialog"
      aria-modal="true"
      aria-label="Intro"
      aria-hidden={!loadingDone}
      data-lenis-prevent=""
    >
      <div ref={frameRef} className="v3-intro-frame">
        <span className="v3-intro-corner v3-intro-corner--tl" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--tr" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--bl" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--br" aria-hidden="true" />

        <div ref={redFlashRef} className="v3-red-flash" aria-hidden="true" />
        <div ref={stageScanlinesRef} className="v3-stage-scanlines" aria-hidden="true" />

        <header className="v3-intro-header">
          <span className="v3-intro-brand" aria-hidden="true">
            immszkyy
          </span>
          <button
            ref={skipBtnRef}
            type="button"
            className="v3-intro-skip"
            onClick={handleSkip}
            aria-label="Skip intro"
          >
            Skip intro
          </button>
        </header>

        <div className="v3-intro-stage">
          {/* Scene 8: Desktop horizontal red line (drawn from both sides, stopping short of meeting) */}
          <svg
            ref={linkLineDesktopRef}
            className="v3-link-line v3-link-line--desktop"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              ref={linkLineDesktopLeftRef}
              x1="60"
              y1="50"
              x2="478"
              y2="50"
              stroke="#e11d2e"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              ref={linkLineDesktopRightRef}
              x1="940"
              y1="50"
              x2="522"
              y2="50"
              stroke="#e11d2e"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Scene 8: Mobile vertical red line (drawn from top & bottom, stopping short of meeting) */}
          <svg
            ref={linkLineMobileRef}
            className="v3-link-line v3-link-line--mobile"
            viewBox="0 0 100 800"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              ref={linkLineMobileTopRef}
              x1="50"
              y1="140"
              x2="50"
              y2="378"
              stroke="#e11d2e"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              ref={linkLineMobileBottomRef}
              x1="50"
              y1="660"
              x2="50"
              y2="422"
              stroke="#e11d2e"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Woman character — real cutout asset (/assets/wanita-cutout.webp) with SVG dress silhouette fallback */}
          <div ref={womanRef} className="v3-woman" aria-hidden="true">
            <div className="v3-woman-layer">
              {womanLoadFailed ? (
                <WomanSilhouetteFallbackSvg />
              ) : (
                <>
                  <img
                    src={WANITA_CUTOUT_SRC}
                    alt=""
                    width="900"
                    height="1350"
                    decoding="async"
                    className="v3-woman-img"
                    onError={() => setWomanLoadFailed(true)}
                  />
                  <img
                    ref={womanGlitchRedRef}
                    src={WANITA_CUTOUT_SRC}
                    alt=""
                    width="900"
                    height="1350"
                    decoding="async"
                    className="v3-woman-glitch v3-woman-glitch--red"
                  />
                  <img
                    ref={womanGlitchCyanRef}
                    src={WANITA_CUTOUT_SRC}
                    alt=""
                    width="900"
                    height="1350"
                    decoding="async"
                    className="v3-woman-glitch v3-woman-glitch--cyan"
                  />
                  <div className="v3-woman-halftone" aria-hidden="true" />
                </>
              )}
            </div>
          </div>

          {/* Main Pierrot actor: cutout during story, circular reveal to red-bg badut.webp in Scene 11 */}
          <div ref={actorRef} className="v3-actor">
            <div ref={revealRingRef} className="v3-reveal-ring" aria-hidden="true" />
            <div ref={actorAuraRef} className="v3-actor-aura" aria-hidden="true" />

            <div ref={actorGradeRef} className="v3-actor-grade">
              <div ref={cutoutLayerRef} className="v3-cutout-layer">
                <img
                  src={BADUT_CUTOUT_SRC}
                  alt="Potret cutout badut Pierrot hitam-putih"
                  width="900"
                  height="1350"
                  decoding="async"
                  fetchPriority="high"
                  className="v3-cutout-img"
                />
                <div className="v3-cutout-halftone" aria-hidden="true" />
                <div ref={actorBlushRef} className="v3-actor-blush" aria-hidden="true" />
              </div>

              <div ref={revealLayerRef} className="v3-reveal-layer" aria-hidden="true">
                <img
                  src={BADUT_PHOTO_SRC}
                  alt=""
                  width="900"
                  height="1350"
                  decoding="async"
                  className="v3-reveal-img"
                />
                <div className="v3-reveal-halftone" aria-hidden="true" />
              </div>
              <div ref={revealBorderRef} className="v3-reveal-border" aria-hidden="true" />
            </div>
          </div>

          {/* Scene 2: Small pulsing red heart */}
          <div ref={heartRef} className="v3-heart" aria-hidden="true">
            <HeartSvg />
          </div>

          {/* Scenes 4–6: Rose carried by the clown */}
          <div ref={roseRef} className="v3-rose" aria-hidden="true">
            <RoseSvg />
          </div>

          {/* Scene 3: Letter-by-letter typing & deleting confession bubble */}
          <div ref={confessRef} className="v3-confess-bubble" aria-hidden="true">
            <div className="v3-confess-meta">
              <span>Draf</span>
              <span>Belum terkirim</span>
            </div>
            <div className="v3-confess-body">
              <span ref={confessTextRef} />
              <span className="v3-confess-caret" />
            </div>
          </div>

          {/* Scene 7 stamp */}
          <div ref={failBadgeRef} className="v3-fail-badge" aria-hidden="true">
            <span className="v3-fail-badge-label">Status</span>
            <span className="v3-fail-badge-title">Ungkapin: gagal.</span>
          </div>

          {/* Scene 11 finale wordmark + gathering halftone asset icons */}
          <div className="v3-finale-layer" aria-hidden="true">
            {FINALE_ORBIT_ASSETS.map((asset, idx) => (
              <div
                key={asset.src}
                ref={(el) => {
                  orbitRefs.current[idx] = el
                }}
                className={`v3-orbit-icon v3-orbit-icon--${asset.variant}`}
              >
                <img
                  src={asset.src}
                  alt=""
                  width={asset.width}
                  height={asset.height}
                  loading="eager"
                  decoding="async"
                  className="v3-orbit-img"
                />
                <span className="v3-orbit-halftone" aria-hidden="true" />
              </div>
            ))}

            <div ref={finaleWordmarkRef} className="v3-finale-wordmark">
              <span className="v3-finale-eyebrow">Graphic Design Studio</span>
              <span className="v3-finale-name">
                immszkyy<span className="v3-finale-name-dot">.</span>
              </span>
            </div>
          </div>
        </div>

        <footer className="v3-intro-footer">
          <div className="v3-intro-hud-row">
            <span
              ref={counterElRef}
              className="v3-intro-counter"
              aria-live="polite"
              aria-atomic="true"
            >
              {attemptLabel}
            </span>
            <div
              className="v3-intro-subtitle-wrap"
              aria-live="polite"
              aria-atomic="true"
            >
              <span ref={subtitleElRef} className="v3-intro-subtitle">
                {subtitle}
              </span>
            </div>
          </div>

          <div className="v3-intro-progress-track" aria-hidden="true">
            <div ref={progressFillRef} className="v3-intro-progress-fill" />
          </div>
        </footer>
      </div>
    </div>
  )
}

export default IntroStory
