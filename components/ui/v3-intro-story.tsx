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
let memorySeenThisLoad = false

/** All story durations centralized here (seconds). */
export const INTRO_TIMING = {
  desktop: {
    scene1: 1.6,
    scene2: 1.6,
    sceneA: 1.8,
    scene3: 1.7,
    sceneB: 1.6,
    scene4: 1.4,
    sceneC: 1.5,
    sceneD: 1.7,
    scene5: 1.6,
    scene6: 1.2,
    scene7: 1.2,
    scene7Glitch: 0.42,
    scene8Round2: 1.0,
    scene8Glitch2: 0.3,
    scene8Round3: 1.0,
    scene8Glitch3: 0.34,
    scene8Fail: 1.0,
    scene9Reveal: 0.8,
    scene9: 2.4,
    sceneExit: 0.9,
  },
  mobile: {
    scene1: 1.2,
    sceneA: 1.3,
    scene3: 1.25,
    scene5: 1.15,
    scene7: 1.2,
    scene7Glitch: 0.4,
    scene8Fail: 1.0,
    scene9Reveal: 0.8,
    scene9: 2.25,
    sceneExit: 0.9,
  },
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
    src: './assets/poster-produk1.webp',
    width: 760,
    height: 991,
    variant: 'card',
    fromX: 250,
    fromY: -200,
    toXMobile: 112,
    toYMobile: -112,
    rot: 7,
  },
  {
    src: './assets/Feed-1.webp',
    width: 760,
    height: 991,
    variant: 'card',
    fromX: -270,
    fromY: 20,
    toXMobile: -118,
    toYMobile: 108,
    rot: -10,
  },
  {
    src: './assets/thumbnail1.webp',
    width: 1280,
    height: 720,
    variant: 'wide',
    fromX: 260,
    fromY: 80,
    toXMobile: 106,
    toYMobile: 114,
    rot: 5,
  },
  {
    src: './assets/clothing1.webp',
    width: 760,
    height: 991,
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
  if (hasSeenV3Intro()) return false
  return true
}

function CrownSvg() {
  return (
    <svg
      viewBox="0 0 120 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M14 62L6 20L36 40L60 10L84 40L114 20L106 62H14Z"
        fill="#FFFFFF"
        stroke="#e11d2e"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <rect
        x="14"
        y="62"
        width="92"
        height="11"
        rx="2"
        fill="#FFFFFF"
        stroke="#e11d2e"
        strokeWidth="4"
      />
      <circle cx="6" cy="18" r="5" fill="#e11d2e" />
      <circle cx="60" cy="8" r="5.5" fill="#e11d2e" />
      <circle cx="114" cy="18" r="5" fill="#e11d2e" />
      <circle cx="60" cy="48" r="4.5" fill="#e11d2e" />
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

function DoorSvg() {
  return (
    <svg
      className="v3-door-svg"
      viewBox="0 0 260 390"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Ambient floor spill */}
      <polygon points="36,374 224,374 252,388 8,388" fill="#e11d2e" opacity="0.22" />
      {/* Outer door frame */}
      <rect
        x="26"
        y="16"
        width="208"
        height="358"
        rx="4"
        fill="#05070f"
        stroke="rgba(248,250,252,0.34)"
        strokeWidth="2.5"
      />
      {/* Red light sliver along closed edge */}
      <rect x="218" y="24" width="6" height="346" fill="#e11d2e" opacity="0.72" />
      <rect x="34" y="368" width="190" height="4" fill="#e11d2e" opacity="0.6" />
      {/* Door leaf */}
      <rect
        x="38"
        y="28"
        width="180"
        height="340"
        rx="2"
        fill="#0c1224"
        stroke="rgba(248,250,252,0.22)"
        strokeWidth="1.5"
      />
      {/* Upper & lower recessed panels */}
      <rect
        x="62"
        y="56"
        width="132"
        height="136"
        rx="2"
        fill="#080d1a"
        stroke="rgba(248,250,252,0.14)"
        strokeWidth="1.5"
      />
      <rect
        x="62"
        y="218"
        width="132"
        height="122"
        rx="2"
        fill="#080d1a"
        stroke="rgba(248,250,252,0.14)"
        strokeWidth="1.5"
      />
      {/* Door knob */}
      <circle cx="192" cy="204" r="7" fill="#e11d2e" />
      <circle cx="192" cy="204" r="3" fill="#ffffff" />
      {/* Threshold line */}
      <line x1="10" y1="374" x2="250" y2="374" stroke="rgba(248,250,252,0.3)" strokeWidth="2" />
    </svg>
  )
}

function DoubleCheckSvg() {
  return (
    <svg
      className="v3-chat-checks"
      viewBox="0 0 20 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M1.5 7.5L5.2 11.2L12.5 2.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 7.5L10.7 11.2L18 2.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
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
 * v3 IntroStory — Cutout Pierrot roaming fullscreen + Scenes A–D + circular photo reveal ending.
 * - Desktop (~22.3s story + 0.9s curtain): 1 → 2 → A → 3 → B → 4 → C → D → 5 → 6 → 7 (1/3) → 8 (2/3, 3/3, gagal) → 9 (reveal + wordmark + icons) → exit.
 * - Mobile (~10.25s total): 1 → A → 3 → 5 → 7 (1/3) → gagal → 9 (reveal + wordmark + icons) → exit.
 * - Crown icon remains active whenever /assets/putri-silhouette.webp is not provided.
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
  const [subtitle, setSubtitle] = useState<string>('')
  const [attemptLabel, setAttemptLabel] = useState<string>('')

  const overlayRef = useRef<HTMLDivElement>(null)
  const skipBtnRef = useRef<HTMLButtonElement>(null)
  const progressFillRef = useRef<HTMLDivElement>(null)
  const subtitleElRef = useRef<HTMLSpanElement>(null)
  const counterElRef = useRef<HTMLSpanElement>(null)

  const actorRef = useRef<HTMLDivElement>(null)
  const actorGradeRef = useRef<HTMLDivElement>(null)
  const actorAuraRef = useRef<HTMLDivElement>(null)
  const cutoutLayerRef = useRef<HTMLDivElement>(null)
  const glitchRedRef = useRef<HTMLImageElement>(null)
  const glitchCyanRef = useRef<HTMLImageElement>(null)
  const cutoutScanlinesRef = useRef<HTMLDivElement>(null)
  const revealLayerRef = useRef<HTMLDivElement>(null)
  const revealBorderRef = useRef<HTMLDivElement>(null)
  const revealRingRef = useRef<HTMLDivElement>(null)

  const stageScanlinesRef = useRef<HTMLDivElement>(null)
  const rewindFlashRef = useRef<HTMLDivElement>(null)
  const crownRef = useRef<HTMLDivElement>(null)
  const doorRef = useRef<HTMLDivElement>(null)
  const roseRef = useRef<HTMLDivElement>(null)
  const typingRef = useRef<HTMLDivElement>(null)
  const typingDotRefs = useRef<(HTMLSpanElement | null)[]>([])
  const typingLineRefs = useRef<(HTMLSpanElement | null)[]>([])
  const typingClearedRef = useRef<HTMLSpanElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const onlineBadgeRef = useRef<HTMLDivElement>(null)
  const bdayRef = useRef<HTMLDivElement>(null)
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

  // Conditionally preload both cutout and full-photo WebP assets only when the intro plays.
  useEffect(() => {
    if (!shouldMount) return
    const appended: HTMLLinkElement[] = []
    ;[BADUT_CUTOUT_SRC, BADUT_PHOTO_SRC].forEach((href) => {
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
      const fillEl = progressFillRef.current
      const subtitleEl = subtitleElRef.current
      const counterEl = counterElRef.current
      const actorEl = actorRef.current
      const actorGradeEl = actorGradeRef.current
      const actorAuraEl = actorAuraRef.current
      const cutoutLayerEl = cutoutLayerRef.current
      const glitchRed = glitchRedRef.current
      const glitchCyan = glitchCyanRef.current
      const cutoutScanlines = cutoutScanlinesRef.current
      const revealLayerEl = revealLayerRef.current
      const revealBorderEl = revealBorderRef.current
      const revealRingEl = revealRingRef.current
      const stageScanlines = stageScanlinesRef.current
      const rewindFlash = rewindFlashRef.current
      const crownEl = crownRef.current
      const doorEl = doorRef.current
      const roseEl = roseRef.current
      const typingEl = typingRef.current
      const typingDots = typingDotRefs.current.filter(
        (el): el is HTMLSpanElement => el !== null
      )
      const typingLines = typingLineRefs.current.filter(
        (el): el is HTMLSpanElement => el !== null
      )
      const typingClearedEl = typingClearedRef.current
      const chatEl = chatRef.current
      const onlineBadgeEl = onlineBadgeRef.current
      const bdayEl = bdayRef.current
      const failBadge = failBadgeRef.current
      const finaleWordmark = finaleWordmarkRef.current
      const orbitEls = orbitRefs.current.filter(
        (el): el is HTMLDivElement => el !== null
      )

      if (
        !overlay ||
        !fillEl ||
        !subtitleEl ||
        !counterEl ||
        !actorEl ||
        !actorGradeEl ||
        !actorAuraEl ||
        !cutoutLayerEl ||
        !glitchRed ||
        !glitchCyan ||
        !cutoutScanlines ||
        !revealLayerEl ||
        !revealBorderEl ||
        !revealRingEl ||
        !stageScanlines ||
        !rewindFlash ||
        !crownEl ||
        !doorEl ||
        !roseEl ||
        !typingEl ||
        !typingClearedEl ||
        !chatEl ||
        !onlineBadgeEl ||
        !bdayEl ||
        !failBadge ||
        !finaleWordmark
      ) {
        return
      }

      const isMobile = window.matchMedia('(max-width: 768px)').matches
      const vw = window.innerWidth
      const vh = window.innerHeight

      const crownStartX = isMobile ? 190 : Math.min(vw * 0.44, 620)
      const crownEndX = isMobile ? -190 : -Math.min(vw * 0.46, 640)
      const crownMidX = isMobile ? -16 : -Math.min(vw * 0.14, 190)
      const crownY = isMobile ? -135 : -Math.min(vh * 0.24, 190)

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

      // Helper: stepped RGB glitch + scanlines on cutout silhouette
      const addGlitchBurst = (
        atTime: number,
        duration: number,
        shiftPx: number,
        intensity: number,
        baseX = 0
      ) => {
        const steps = 4
        const stepDur = duration / steps
        const pattern = [1, -1, 0.75, -0.4]

        tl.set(
          [glitchRed, glitchCyan, cutoutScanlines, stageScanlines, rewindFlash],
          { opacity: 0 },
          atTime
        )
        tl.to(cutoutScanlines, { opacity: Math.min(0.95, 0.6 * intensity), duration: 0.05 }, atTime)
        tl.to(stageScanlines, { opacity: Math.min(0.85, 0.42 * intensity), duration: 0.05 }, atTime)
        tl.to(
          rewindFlash,
          { opacity: Math.min(0.95, 0.45 * intensity), duration: stepDur * 1.4, ease: 'power1.out' },
          atTime
        )

        pattern.forEach((dir, idx) => {
          const t = atTime + idx * stepDur
          const offset = dir * shiftPx
          tl.set(
            glitchRed,
            { x: offset, y: (idx % 2 === 0 ? -1 : 1) * intensity * 1.5, opacity: Math.min(0.92, 0.62 * intensity) },
            t
          )
          tl.set(
            glitchCyan,
            { x: -offset, y: (idx % 2 === 0 ? 1 : -1) * intensity * 1.5, opacity: Math.min(0.88, 0.56 * intensity) },
            t
          )
          tl.set(
            actorEl,
            { x: baseX + dir * (shiftPx * 0.44), rotation: dir * 1.6 * intensity },
            t
          )
        })

        const endT = atTime + duration
        tl.set([glitchRed, glitchCyan, cutoutScanlines, stageScanlines], { x: 0, y: 0, opacity: 0 }, endT)
        tl.set(rewindFlash, { opacity: 0 }, endT)
        tl.set(actorEl, { x: baseX, rotation: 0 }, endT)
      }

      // Helper: typing dots bounce + draft typed then wiped
      const addTypingSequence = (atTime: number, dur: number) => {
        tl.set(typingLines, { scaleX: 0, opacity: 1 }, atTime)
        tl.set(typingClearedEl, { opacity: 0, y: 4 }, atTime)
        tl.set(typingDots, { y: 0, opacity: 0.45 }, atTime)

        // Bounce dots across the typing phase
        typingDots.forEach((dot, i) => {
          const dotStart = atTime + 0.08 + i * 0.09
          tl.to(
            dot,
            { y: -4, opacity: 1, duration: 0.16, ease: 'sine.inOut', repeat: 3, yoyo: true },
            dotStart
          )
        })

        // Draft lines appear ("ngetik panjang")
        typingLines.forEach((line, i) => {
          tl.to(
            line,
            { scaleX: 1, duration: dur * 0.22, ease: 'power2.out' },
            atTime + 0.12 + i * 0.14
          )
        })

        // Draft lines erase ("dihapus lagi")
        const eraseAt = atTime + dur * 0.62
        tl.to(
          typingLines,
          { scaleX: 0, opacity: 0.25, duration: dur * 0.18, ease: 'power2.in', stagger: 0.04 },
          eraseAt
        )
        tl.to(
          typingClearedEl,
          { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' },
          eraseAt + dur * 0.14
        )
      }

      // Helper: ending circle reveal (cutout -> full red-background badut.webp)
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

      // Explicit initial states
      setAttemptLabel('')
      gsap.set(actorEl, {
        x: isMobile ? -vw * 0.9 : -vw * 0.55,
        xPercent: 0,
        y: 0,
        scale: 0.9,
        rotation: -5,
        opacity: 0,
      })
      gsap.set(actorGradeEl, { filter: 'grayscale(0)' })
      gsap.set(actorAuraEl, { opacity: 0.9, scale: 1 })
      gsap.set(cutoutLayerEl, { opacity: 1 })
      gsap.set([glitchRed, glitchCyan], { x: 0, y: 0, opacity: 0 })
      gsap.set([cutoutScanlines, stageScanlines, rewindFlash], { opacity: 0 })
      gsap.set(revealLayerEl, { clipPath: 'circle(0% at 50% 48%)' })
      gsap.set(revealBorderEl, { opacity: 0 })
      gsap.set(revealRingEl, { opacity: 0, scale: 0.18 })
      gsap.set(crownEl, { x: crownStartX, y: crownY, scale: 0.92, rotation: 8, opacity: 0 })
      gsap.set(doorEl, { x: isMobile ? 0 : vw * 0.11, y: vh * 0.02, scale: 0.92, opacity: 0 })
      gsap.set(roseEl, {
        x: isMobile ? -vw * 0.26 : -vw * 0.21,
        y: isMobile ? vh * 0.16 : vh * 0.19,
        scale: 0.6,
        rotation: -18,
        opacity: 0,
      })
      gsap.set(typingEl, {
        x: isMobile ? 26 : vw * 0.16,
        y: isMobile ? -112 : -vh * 0.04,
        scale: 0.78,
        opacity: 0,
      })
      gsap.set(typingLines, { scaleX: 0, opacity: 1 })
      gsap.set(typingClearedEl, { opacity: 0, y: 4 })
      gsap.set(chatEl, {
        x: isMobile ? 34 : vw * 0.16,
        y: isMobile ? -116 : -vh * 0.08,
        scale: 0.76,
        rotation: 2,
        opacity: 0,
      })
      gsap.set(onlineBadgeEl, { opacity: 0, y: 4, scale: 0.92 })
      gsap.set(bdayEl, {
        x: isMobile ? 24 : vw * 0.15,
        y: isMobile ? -90 : -vh * 0.03,
        scale: 0.78,
        opacity: 0,
      })
      gsap.set(failBadge, { scale: 1.25, rotation: -6, opacity: 0 })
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
        // Mobile sequence (~10.25s total): 1 → A → 3 → 5 → 7 (1/3) → gagal → 9 (with circle reveal) → exit
        const tm = INTRO_TIMING.mobile
        let t = 0

        // Scene 1
        tl.addLabel('scene1', t)
          .call(() => setSub('Ini aku. Orangnya baik.'), undefined, t)
          .to(actorEl, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.82, ease: 'power3.out' }, t)
          .to(fillEl, { scaleX: 0.18, duration: tm.scene1, ease: 'none' }, t)
        t += tm.scene1

        // Scene A (typing then deleted)
        tl.addLabel('sceneA', t)
          .call(() => setSub('Ngetik panjang. Dihapus lagi.'), undefined, t)
          .to(actorEl, { x: -18, scale: 0.94, duration: 0.45, ease: 'power2.inOut' }, t)
          .to(typingEl, { x: 24, y: -112, scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(1.6)' }, t)
          .to(fillEl, { scaleX: 0.38, duration: tm.sceneA, ease: 'none' }, t)
        addTypingSequence(t + 0.08, tm.sceneA - 0.12)
        t += tm.sceneA

        // Scene 3
        tl.addLabel('scene3', t)
          .call(() => setSub('Dibaca. Tidak dibalas.'), undefined, t)
          .to(typingEl, { opacity: 0, y: -124, scale: 0.9, duration: 0.25, ease: 'power2.in' }, t)
          .fromTo(
            crownEl,
            { x: 190, y: -135, scale: 0.78, rotation: 8, opacity: 0 },
            { x: -190, y: -115, scale: 0.74, rotation: -8, opacity: 0.84, duration: tm.scene3, ease: 'power1.inOut' },
            t
          )
          .to(chatEl, { x: 32, y: -112, scale: 1, rotation: 0, opacity: 1, duration: 0.38, ease: 'back.out(1.6)' }, t + 0.08)
          .to(fillEl, { scaleX: 0.58, duration: tm.scene3, ease: 'none' }, t)
        t += tm.scene3

        // Scene 5
        tl.addLabel('scene5', t)
          .call(() => setSub('Aku baik-baik saja.'), undefined, t)
          .to(crownEl, { opacity: 0, duration: 0.24 }, t)
          .to(chatEl, { opacity: 0, y: -126, scale: 0.9, duration: 0.28 }, t)
          .to(actorEl, { x: 0, scale: 1, duration: 0.42, ease: 'power2.out' }, t)
          .to(actorEl, { y: -8, duration: 0.24, ease: 'sine.inOut' }, t + 0.32)
          .to(actorEl, { y: 4, duration: 0.24, ease: 'sine.inOut' }, t + 0.56)
          .to(actorEl, { y: 0, duration: 0.22, ease: 'sine.out' }, t + 0.8)
          .to(fillEl, { scaleX: 0.82, duration: tm.scene5, ease: 'none' }, t)
        t += tm.scene5

        // Scene 7 (1/3 + glitch/rewind)
        tl.addLabel('scene7', t)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 1/3')
          }, undefined, t)
          .fromTo(
            crownEl,
            { x: 185, y: -135, scale: 0.82, rotation: 6, opacity: 0 },
            { x: -16, y: -130, scale: 0.9, rotation: -5, opacity: 0.95, duration: 0.54, ease: 'power2.out' },
            t
          )
          .to(actorEl, { rotation: 3.5, x: 6, duration: 0.14, ease: 'power2.out' }, t + 0.16)
          .to(actorEl, { rotation: -2.5, x: -5, duration: 0.14, ease: 'power2.out' }, t + 0.3)
          .to(actorEl, { rotation: 0, x: 0, duration: 0.12, ease: 'power2.out' }, t + 0.44)
          .to(fillEl, { scaleX: 1, duration: tm.scene7 - tm.scene7Glitch, ease: 'none' }, t)

        const mobileGlitchAt = t + tm.scene7 - tm.scene7Glitch
        addGlitchBurst(mobileGlitchAt, tm.scene7Glitch, 7, 1.15, 0)
        tl.to(crownEl, { x: -220, opacity: 0, duration: tm.scene7Glitch * 0.85, ease: 'power2.in' }, mobileGlitchAt)
          .to(fillEl, { scaleX: 0.25, duration: tm.scene7Glitch * 0.85, ease: 'power2.in' }, mobileGlitchAt)
        t += tm.scene7

        // Scene 8 fail ("Move on: gagal.")
        tl.addLabel('scene8', t)
          .call(() => setSub('Move on: gagal.'), undefined, t)
          .to(failBadge, { opacity: 1, scale: 1, rotation: -5, duration: 0.26, ease: 'back.out(1.8)' }, t)
          .to(actorGradeEl, { filter: 'grayscale(0.55)', duration: 0.45 }, t)
          .to(actorEl, { scale: 0.94, duration: 0.45 }, t)
          .to(fillEl, { scaleX: 0.44, duration: tm.scene8Fail, ease: 'none' }, t)
        t += tm.scene8Fail

        // Scene 9 (reveal ending 0.8s + wordmark + icons)
        tl.addLabel('scene9', t)
          .call(() => {
            setSub('Ya sudah. Desainnya jalan terus.')
            setCounter('')
          }, undefined, t)
          .to(failBadge, { opacity: 0, scale: 0.8, y: -14, duration: 0.26, ease: 'power2.in' }, t)
          .to(actorGradeEl, { filter: 'grayscale(0)', duration: 0.35 }, t)
          .to(actorEl, { x: 0, y: 0, scale: 0.96, rotation: 0, duration: 0.35, ease: 'power2.out' }, t)
          .to(fillEl, { scaleX: 1, duration: tm.scene9, ease: 'power2.inOut' }, t)

        addCircleReveal(t + 0.08, tm.scene9Reveal)

        const tuckAt = t + tm.scene9Reveal * 0.92
        tl.to(
          actorEl,
          { x: -Math.min(vw * 0.3, 118), y: 156, scale: 0.36, rotation: -8, opacity: 0.94, duration: 0.72, ease: 'power3.inOut' },
          tuckAt
        ).to(
          finaleWordmark,
          { opacity: 1, y: -14, scale: 1, duration: 0.65, ease: 'expo.out' },
          tuckAt + 0.14
        )

        orbitEls.forEach((el, idx) => {
          const meta = FINALE_ORBIT_ASSETS[idx]
          if (!meta) return
          tl.to(
            el,
            { x: meta.toXMobile, y: meta.toYMobile, scale: 1, rotation: meta.rot, opacity: 1, duration: 0.76, ease: 'power3.out' },
            tuckAt + 0.12 + idx * 0.06
          )
        })
        t += tm.scene9

        // Curtain exit
        tl.addLabel('sceneExit', t)
          .call(triggerRevealStart, undefined, t)
          .to(overlay, { clipPath: 'inset(0% 0% 100% 0%)', duration: tm.sceneExit, ease: 'expo.inOut' }, t)
      } else {
        // Desktop sequence (~22.3s story + 0.9s curtain exit, all durations from INTRO_TIMING.desktop)
        const td = INTRO_TIMING.desktop
        let t = 0

        // Scene 1: "Ini aku. Orangnya baik." (1.6s)
        tl.addLabel('scene1', t)
          .call(() => setSub('Ini aku. Orangnya baik.'), undefined, t)
          .to(actorEl, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.95, ease: 'power3.out' }, t)
          .to(fillEl, { scaleX: 0.08, duration: td.scene1, ease: 'none' }, t)
        t += td.scene1

        // Scene 2: "Selalu ada buat dia." (1.6s)
        tl.addLabel('scene2', t)
          .call(() => setSub('Selalu ada buat dia.'), undefined, t)
          .to(actorEl, { x: -vw * 0.08, y: vh * 0.01, scale: 0.96, rotation: -1.5, duration: 0.72, ease: 'power2.inOut' }, t)
          .to(crownEl, { x: crownMidX + 40, y: crownY, scale: 1, rotation: -6, opacity: 0.96, duration: td.scene2, ease: 'power2.inOut' }, t)
          .to(roseEl, { x: -vw * 0.21, y: vh * 0.17, scale: 1, rotation: -6, opacity: 1, duration: 0.56, ease: 'back.out(1.6)' }, t + 0.2)
          .to(fillEl, { scaleX: 0.16, duration: td.scene2, ease: 'none' }, t)
        t += td.scene2

        // Scene A: "Ngetik panjang. Dihapus lagi." (1.8s)
        tl.addLabel('sceneA', t)
          .call(() => setSub('Ngetik panjang. Dihapus lagi.'), undefined, t)
          .to(actorEl, { x: -vw * 0.14, y: 0, scale: 0.94, rotation: 0, duration: 0.6, ease: 'power2.inOut' }, t)
          .to(roseEl, { opacity: 0.25, y: vh * 0.21, duration: 0.45, ease: 'power2.out' }, t)
          .to(typingEl, { x: vw * 0.15, y: -vh * 0.04, scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(1.6)' }, t + 0.08)
          .to(fillEl, { scaleX: 0.25, duration: td.sceneA, ease: 'none' }, t)
        addTypingSequence(t + 0.12, td.sceneA - 0.16)
        t += td.sceneA

        // Scene 3: "Dibaca. Tidak dibalas." (1.7s)
        tl.addLabel('scene3', t)
          .call(() => setSub('Dibaca. Tidak dibalas.'), undefined, t)
          .to(typingEl, { opacity: 0, x: vw * 0.18, y: -vh * 0.08, scale: 0.9, duration: 0.3, ease: 'power2.in' }, t)
          .to(actorEl, { x: -vw * 0.12, scale: 0.95, duration: 0.55, ease: 'power2.inOut' }, t)
          .to(chatEl, { x: vw * 0.16, y: -vh * 0.07, scale: 1, rotation: 0, opacity: 1, duration: 0.44, ease: 'back.out(1.6)' }, t + 0.1)
          .to(crownEl, { x: crownMidX - 150, y: crownY - 12, rotation: -9, duration: td.scene3, ease: 'sine.inOut' }, t)
          .to(fillEl, { scaleX: 0.34, duration: td.scene3, ease: 'none' }, t)
        t += td.scene3

        // Scene B: "Online. Tapi bukan buat aku." (1.6s)
        tl.addLabel('sceneB', t)
          .call(() => setSub('Online. Tapi bukan buat aku.'), undefined, t)
          .to(actorEl, { x: -vw * 0.16, y: vh * 0.03, scale: 0.91, rotation: -2, duration: 0.65, ease: 'power2.inOut' }, t)
          .to(onlineBadgeEl, { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: 'back.out(1.8)' }, t + 0.16)
          .to(chatEl, { x: vw * 0.14, scale: 1.04, duration: 0.45, ease: 'power2.out' }, t + 0.12)
          .to(crownEl, { x: crownMidX - 240, y: crownY - 22, rotation: -12, duration: td.sceneB, ease: 'sine.inOut' }, t)
          .to(fillEl, { scaleX: 0.42, duration: td.sceneB, ease: 'none' }, t)
        t += td.sceneB

        // Scene 4: "Ditinggal. Lagi." (1.4s)
        tl.addLabel('scene4', t)
          .call(() => setSub('Ditinggal. Lagi.'), undefined, t)
          .to(crownEl, { x: crownEndX, y: crownY - 40, scale: 0.72, rotation: -18, opacity: 0, duration: 0.9, ease: 'power2.in' }, t)
          .to(actorEl, { x: -vw * 0.22, y: vh * 0.05, scale: 0.8, rotation: -4, duration: 0.85, ease: 'power3.inOut' }, t)
          .to(roseEl, { opacity: 0, y: vh * 0.26, rotation: -30, duration: 0.65, ease: 'power2.in' }, t)
          .to(chatEl, { opacity: 0, y: -vh * 0.02, scale: 0.88, duration: 0.6, ease: 'power2.in' }, t + 0.12)
          .to(fillEl, { scaleX: 0.5, duration: td.scene4, ease: 'none' }, t)
        t += td.scene4

        // Scene C: "Nunggu di depan pintu." (1.5s)
        tl.addLabel('sceneC', t)
          .call(() => setSub('Nunggu di depan pintu.'), undefined, t)
          .to(doorEl, { x: vw * 0.1, y: vh * 0.02, scale: 1, opacity: 1, duration: 0.65, ease: 'power3.out' }, t)
          .to(actorEl, { x: -vw * 0.05, y: vh * 0.04, scale: 0.84, rotation: 0, duration: 0.75, ease: 'power3.inOut' }, t)
          .to(fillEl, { scaleX: 0.58, duration: td.sceneC, ease: 'none' }, t)
        t += td.sceneC

        // Scene D: "Orang pertama yang ngucapin. Tidak dibalas." (1.7s)
        tl.addLabel('sceneD', t)
          .call(() => setSub('Orang pertama yang ngucapin. Tidak dibalas.'), undefined, t)
          .to(doorEl, { opacity: 0.36, scale: 0.96, duration: 0.5, ease: 'power2.out' }, t)
          .to(actorEl, { x: -vw * 0.16, y: vh * 0.03, scale: 0.88, rotation: -1.5, duration: 0.65, ease: 'power2.inOut' }, t)
          .to(bdayEl, { x: vw * 0.14, y: -vh * 0.04, scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.6)' }, t + 0.12)
          .to(fillEl, { scaleX: 0.66, duration: td.sceneD, ease: 'none' }, t)
        t += td.sceneD

        // Scene 5: "Aku baik-baik saja." (1.6s)
        tl.addLabel('scene5', t)
          .call(() => setSub('Aku baik-baik saja.'), undefined, t)
          .to(doorEl, { opacity: 0, scale: 0.92, duration: 0.35, ease: 'power2.in' }, t)
          .to(bdayEl, { opacity: 0, y: -vh * 0.09, scale: 0.88, duration: 0.32, ease: 'power2.in' }, t)
          .to(actorEl, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.68, ease: 'power3.out' }, t)
          .to(actorEl, { y: -12, duration: 0.32, ease: 'sine.inOut' }, t + 0.66)
          .to(actorEl, { y: 6, duration: 0.28, ease: 'sine.inOut' }, t + 0.98)
          .to(actorEl, { y: 0, duration: 0.26, ease: 'sine.out' }, t + 1.26)
          .to(fillEl, { scaleX: 0.78, duration: td.scene5, ease: 'none' }, t)
        t += td.scene5

        // Scene 6: "Oke. Saatnya move on." (1.2s)
        tl.addLabel('scene6', t)
          .call(() => setSub('Oke. Saatnya move on.'), undefined, t)
          .to(actorEl, { x: vw * 0.06, scale: 1.03, rotation: 1.5, duration: 0.56, ease: 'sine.out' }, t)
          .to(actorEl, { x: 0, scale: 1, rotation: 0, duration: 0.54, ease: 'sine.inOut' }, t + 0.56)
          .to(fillEl, { scaleX: 1, duration: td.scene6, ease: 'power2.inOut' }, t)
        t += td.scene6

        // Scene 7: "…Hai." + glitch 1/3 (1.2s)
        tl.addLabel('scene7', t)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 1/3')
          }, undefined, t)
          .fromTo(
            crownEl,
            { x: crownStartX, y: crownY, scale: 0.9, rotation: 8, opacity: 0 },
            { x: crownMidX + 80, y: crownY, scale: 1, rotation: -5, opacity: 0.96, duration: 0.56, ease: 'power2.out' },
            t
          )
          .to(actorEl, { rotation: 3.2, x: 8, duration: 0.14, ease: 'power2.out' }, t + 0.18)
          .to(actorEl, { rotation: -2.4, x: -7, duration: 0.14, ease: 'power2.out' }, t + 0.32)
          .to(actorEl, { rotation: 0, x: 0, duration: 0.14, ease: 'power2.out' }, t + 0.46)

        const g1At = t + td.scene7 - td.scene7Glitch
        tl.addLabel('scene7glitch', g1At)
        addGlitchBurst(g1At, td.scene7Glitch, 7, 1.05, 0)
        tl.to(crownEl, { x: crownEndX, opacity: 0, duration: td.scene7Glitch * 0.85, ease: 'power2.in' }, g1At)
          .to(fillEl, { scaleX: 0.28, duration: td.scene7Glitch * 0.9, ease: 'power2.in' }, g1At)
        t += td.scene7

        // Scene 8 — Fast Loop 2/3 (1.0s)
        tl.addLabel('scene8', t)
          .call(() => {
            setSub('Dibaca. Tidak dibalas.')
            setCounter('Percobaan move on: 2/3')
          }, undefined, t)
          .fromTo(
            crownEl,
            { x: crownStartX, y: crownY - 12, scale: 0.95, opacity: 0 },
            { x: crownEndX, y: crownY, scale: 0.85, opacity: 0.95, duration: 0.62, ease: 'power2.inOut' },
            t
          )
          .fromTo(
            chatEl,
            { x: vw * 0.18, y: -vh * 0.05, scale: 0.8, opacity: 0 },
            { x: vw * 0.15, y: -vh * 0.07, scale: 1, opacity: 1, duration: 0.26, ease: 'back.out(2)' },
            t + 0.1
          )
          .to(chatEl, { opacity: 0, duration: 0.18 }, t + 0.5)
          .fromTo(fillEl, { scaleX: 0.28 }, { scaleX: 0.88, duration: 0.66, ease: 'none' }, t)

        const g2At = t + td.scene8Round2 - td.scene8Glitch2
        addGlitchBurst(g2At, td.scene8Glitch2, 11, 1.35, 0)
        tl.to(fillEl, { scaleX: 0.22, duration: td.scene8Glitch2 * 0.9, ease: 'power2.in' }, g2At)
        t += td.scene8Round2

        // Scene 8 — Fast Loop 3/3 (1.0s)
        tl.addLabel('scene8round3', t)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 3/3')
          }, undefined, t)
          .fromTo(
            crownEl,
            { x: crownStartX + 40, y: crownY + 20, scale: 1.05, rotation: 10, opacity: 0 },
            { x: crownEndX - 40, y: crownY - 18, scale: 0.8, rotation: -12, opacity: 1, duration: 0.56, ease: 'power3.inOut' },
            t
          )
          .fromTo(
            roseEl,
            { x: -vw * 0.2, y: vh * 0.2, scale: 0.72, opacity: 0 },
            { x: -vw * 0.17, y: vh * 0.16, scale: 1, opacity: 0.95, duration: 0.24 },
            t + 0.06
          )
          .to(roseEl, { opacity: 0, y: vh * 0.22, duration: 0.2 }, t + 0.42)
          .fromTo(fillEl, { scaleX: 0.22 }, { scaleX: 1, duration: 0.62, ease: 'none' }, t)

        const g3At = t + td.scene8Round3 - td.scene8Glitch3
        addGlitchBurst(g3At, td.scene8Glitch3, 15, 1.6, 0)
        tl.to(fillEl, { scaleX: 0.16, duration: td.scene8Glitch3 * 0.9, ease: 'power2.in' }, g3At)
        t += td.scene8Round3

        // Scene 8 — "Move on: gagal." (1.0s)
        tl.addLabel('scene8fail', t)
          .call(() => setSub('Move on: gagal.'), undefined, t)
          .to(failBadge, { opacity: 1, scale: 1, rotation: -5, duration: 0.28, ease: 'back.out(1.9)' }, t)
          .to(actorGradeEl, { filter: 'grayscale(0.58)', duration: 0.42 }, t)
          .to(actorEl, { scale: 0.93, duration: 0.42 }, t)
          .to(fillEl, { scaleX: 0.38, duration: td.scene8Fail, ease: 'none' }, t)
        t += td.scene8Fail

        // Scene 9 — Circular reveal (cutout -> full red badut.webp) + giant immszkyy + orbit icons (2.4s)
        tl.addLabel('scene9', t)
          .call(() => {
            setSub('Ya sudah. Desainnya jalan terus.')
            setCounter('')
          }, undefined, t)
          .to(failBadge, { opacity: 0, scale: 0.82, y: -14, duration: 0.26, ease: 'power2.in' }, t)
          .to(actorGradeEl, { filter: 'grayscale(0)', duration: 0.35 }, t)
          .to(actorEl, { x: 0, y: 0, scale: 0.94, rotation: 0, duration: 0.36, ease: 'power2.out' }, t)
          .to(fillEl, { scaleX: 1, duration: td.scene9, ease: 'power2.inOut' }, t)

        addCircleReveal(t + 0.08, td.scene9Reveal)

        const tuckAt = t + td.scene9Reveal * 0.96
        tl.to(
          actorEl,
          {
            x: -Math.min(vw * 0.35, 435),
            y: Math.min(vh * 0.22, 175),
            scale: 0.34,
            rotation: -7,
            opacity: 0.95,
            duration: 0.82,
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
              duration: 0.82,
              ease: 'power3.out',
            },
            tuckAt + 0.14 + idx * 0.06
          )
        })
        t += td.scene9

        // Curtain exit transition (0.9s, expo.inOut)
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
      <div className="v3-intro-frame">
        <span className="v3-intro-corner v3-intro-corner--tl" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--tr" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--bl" aria-hidden="true" />
        <span className="v3-intro-corner v3-intro-corner--br" aria-hidden="true" />

        <div ref={rewindFlashRef} className="v3-rewind-flash" aria-hidden="true" />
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
          {/* Passing crown icon (kept because /assets/putri-silhouette.webp is not supplied) */}
          <div ref={crownRef} className="v3-crown" aria-hidden="true">
            <CrownSvg />
          </div>

          {/* Scene C: Large silhouette door */}
          <div ref={doorRef} className="v3-door" aria-hidden="true">
            <DoorSvg />
          </div>

          {/* Main Pierrot actor: cutout during story, circular reveal to red-bg photo in ending */}
          <div ref={actorRef} className="v3-actor">
            <div ref={revealRingRef} className="v3-reveal-ring" aria-hidden="true" />
            <div ref={actorAuraRef} className="v3-actor-aura" aria-hidden="true" />

            <div ref={actorGradeRef} className="v3-actor-grade">
              {/* Story cutout layer (white sticker outline + dim red glow + alpha-masked halftone) */}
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
                <img
                  ref={glitchRedRef}
                  src={BADUT_CUTOUT_SRC}
                  alt=""
                  aria-hidden="true"
                  width="900"
                  height="1350"
                  decoding="async"
                  className="v3-glitch-img v3-glitch-img--red"
                />
                <img
                  ref={glitchCyanRef}
                  src={BADUT_CUTOUT_SRC}
                  alt=""
                  aria-hidden="true"
                  width="900"
                  height="1350"
                  decoding="async"
                  className="v3-glitch-img v3-glitch-img--cyan"
                />
                <div className="v3-cutout-halftone" aria-hidden="true" />
                <div
                  ref={cutoutScanlinesRef}
                  className="v3-cutout-scanlines"
                  aria-hidden="true"
                />
              </div>

              {/* Ending reveal layer (exact same 900x1350 canvas, expands via clip-path circle) */}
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

          {/* Rose prop */}
          <div ref={roseRef} className="v3-rose" aria-hidden="true">
            <RoseSvg />
          </div>

          {/* Scene A: Typing bubble (3 dots + drafted lines cleared) */}
          <div ref={typingRef} className="v3-chat-card" aria-hidden="true">
            <div className="v3-typing-header">
              <span>Mengetik</span>
              <span className="v3-typing-dots">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      typingDotRefs.current[i] = el
                    }}
                    className="v3-typing-dot"
                  />
                ))}
              </span>
            </div>
            <div className="v3-typing-draft">
              <span
                ref={(el) => {
                  typingLineRefs.current[0] = el
                }}
                className="v3-typing-line"
              />
              <span
                ref={(el) => {
                  typingLineRefs.current[1] = el
                }}
                className="v3-typing-line v3-typing-line--med"
              />
              <span
                ref={(el) => {
                  typingLineRefs.current[2] = el
                }}
                className="v3-typing-line v3-typing-line--short"
              />
            </div>
            <span ref={typingClearedRef} className="v3-typing-cleared">
              Dihapus.
            </span>
          </div>

          {/* Scene 3 & B: Read bubble with "Online" badge revealed in Scene B */}
          <div ref={chatRef} className="v3-chat-card" aria-hidden="true">
            <div ref={onlineBadgeRef} className="v3-chat-online">
              <span className="v3-online-dot" />
              <span>Online</span>
            </div>
            <div className="v3-chat-lines">
              <span className="v3-chat-line" />
              <span className="v3-chat-line v3-chat-line--short" />
            </div>
            <div className="v3-chat-status">
              <span>Dibaca 23.59</span>
              <DoubleCheckSvg />
            </div>
          </div>

          {/* Scene D: Birthday wish bubble at 00.00 without reply */}
          <div ref={bdayRef} className="v3-chat-card v3-bday-bubble" aria-hidden="true">
            <span className="v3-bday-clock">00.00</span>
            <p className="v3-bday-text">Selamat ulang tahun ya.</p>
            <div className="v3-bday-meta">
              <span>Belum dibalas</span>
              <span className="v3-bday-meta-right">
                <span>00.00</span>
                <DoubleCheckSvg />
              </span>
            </div>
          </div>

          {/* Scene 8 stamp */}
          <div ref={failBadgeRef} className="v3-fail-badge" aria-hidden="true">
            <span className="v3-fail-badge-label">Status</span>
            <span className="v3-fail-badge-title">Move on: gagal.</span>
          </div>

          {/* Scene 9 finale wordmark + gathering halftone asset icons */}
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
