import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import '@/src/v3-intro.css'

gsap.registerPlugin(useGSAP)

/** Toggle to false to disable the story intro and restore the original flow verbatim. */
export const SHOW_INTRO = true

const STORAGE_KEY = 'v3_intro_seen'
const BADUT_POSTER_SRC = './assets/badut.webp'
let memorySeenThisLoad = false

interface OrbitAsset {
  src: string
  width: number
  height: number
  variant: 'logo' | 'card' | 'wide'
  fromX: number
  fromY: number
  toX: number
  toY: number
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
    toX: -148,
    toY: -124,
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
    toX: 146,
    toY: -120,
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
    toX: -164,
    toY: 62,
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
    toX: 148,
    toY: 96,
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
    toX: 0,
    toY: -178,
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
    toX: 112,
    toY: 196,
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
 * Tahap 3 — IntroStory lengkap (Adegan 1–9):
 * - Desktop (11.35s ≤ 12s): scene1 → scene2 → scene3 → scene4 → scene5 → scene6 → scene7 (1/3 + glitch/rewind) → scene8 (2/3 & 3/3 glitch dipercepat + "Move on: gagal.") → scene9 (nama besar immszkyy + ikon halftone aset berkumpul) → clip-path tirai naik.
 * - Mobile (7.10s ≤ 8s): scene1 → scene3 → scene5 → scene7 (1/3 + glitch/rewind) → "Move on: gagal." → scene9 → clip-path tirai naik.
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
  const posterRef = useRef<HTMLDivElement>(null)
  const glitchRedRef = useRef<HTMLImageElement>(null)
  const glitchCyanRef = useRef<HTMLImageElement>(null)
  const posterScanlinesRef = useRef<HTMLDivElement>(null)
  const stageScanlinesRef = useRef<HTMLDivElement>(null)
  const rewindFlashRef = useRef<HTMLDivElement>(null)
  const crownRef = useRef<HTMLDivElement>(null)
  const roseRef = useRef<HTMLDivElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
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
      duration: 0.45,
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

  // Conditionally preload badut.webp only when the intro will actually play.
  useEffect(() => {
    if (!shouldMount) return
    const existing = document.querySelector(
      `link[rel="preload"][href="${BADUT_POSTER_SRC}"]`
    )
    if (existing) return
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'image'
    link.type = 'image/webp'
    link.href = BADUT_POSTER_SRC
    document.head.appendChild(link)
    return () => {
      link.remove()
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
        // Keep keyboard focus inside the active dialog (single control: Skip intro).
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

  // Single labeled GSAP timeline (scene1 … scene9)
  useGSAP(
    () => {
      if (!shouldMount || !loadingDone || finishedRef.current) return
      const overlay = overlayRef.current
      const fillEl = progressFillRef.current
      const subtitleEl = subtitleElRef.current
      const counterEl = counterElRef.current
      const posterEl = posterRef.current
      const glitchRed = glitchRedRef.current
      const glitchCyan = glitchCyanRef.current
      const posterScanlines = posterScanlinesRef.current
      const stageScanlines = stageScanlinesRef.current
      const rewindFlash = rewindFlashRef.current
      const crownEl = crownRef.current
      const roseEl = roseRef.current
      const chatEl = chatRef.current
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
        !posterEl ||
        !glitchRed ||
        !glitchCyan ||
        !posterScanlines ||
        !stageScanlines ||
        !rewindFlash ||
        !crownEl ||
        !roseEl ||
        !chatEl ||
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
      const crownY = isMobile ? -135 : -Math.min(vh * 0.22, 175)
      const desktopOrbitCoords = [
        { x: -Math.min(vw * 0.22, 290), y: -Math.min(vh * 0.22, 170) },
        { x: Math.min(vw * 0.24, 320), y: -Math.min(vh * 0.2, 155) },
        { x: -Math.min(vw * 0.35, 450), y: -Math.min(vh * 0.04, 32) },
        { x: Math.min(vw * 0.33, 430), y: Math.min(vh * 0.08, 64) },
        { x: 0, y: -Math.min(vh * 0.28, 220) },
        { x: Math.min(vw * 0.2, 260), y: Math.min(vh * 0.24, 185) },
      ]

      const setSub = (text: string) => {
        setSubtitle(text)
        gsap.fromTo(
          subtitleEl,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', overwrite: true }
        )
      }

      const setCounter = (text: string) => {
        setAttemptLabel(text)
        if (!text) return
        gsap.fromTo(
          counterEl,
          { opacity: 0, y: 5, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.2, ease: 'power2.out', overwrite: true }
        )
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: finalizeIntro,
      })
      timelineRef.current = tl

      // Helper: stepped RGB glitch + scanlines + poster jitter (transform & opacity only)
      const addGlitchBurst = (
        atLabel: string,
        duration: number,
        shiftPx: number,
        intensity: number
      ) => {
        const steps = 4
        const stepDur = duration / steps
        const pattern = [1, -1, 0.75, -0.4]

        tl.set(
          [glitchRed, glitchCyan, posterScanlines, stageScanlines, rewindFlash],
          { opacity: 0 },
          atLabel
        )
        tl.to(posterScanlines, { opacity: Math.min(0.95, 0.55 * intensity), duration: 0.05 }, atLabel)
        tl.to(stageScanlines, { opacity: Math.min(0.85, 0.4 * intensity), duration: 0.05 }, atLabel)
        tl.to(rewindFlash, { opacity: Math.min(0.95, 0.45 * intensity), duration: stepDur * 1.4, ease: 'power1.out' }, atLabel)

        pattern.forEach((dir, idx) => {
          const t = `${atLabel}+=${(idx * stepDur).toFixed(3)}`
          const offset = dir * shiftPx
          tl.set(
            glitchRed,
            { x: offset, y: (idx % 2 === 0 ? -1 : 1) * intensity * 1.5, opacity: Math.min(0.9, 0.58 * intensity) },
            t
          )
          tl.set(
            glitchCyan,
            { x: -offset, y: (idx % 2 === 0 ? 1 : -1) * intensity * 1.5, opacity: Math.min(0.85, 0.52 * intensity) },
            t
          )
          tl.set(
            posterEl,
            { x: dir * (shiftPx * 0.42), rotation: dir * 1.6 * intensity },
            t
          )
        })

        const endT = `${atLabel}+=${duration.toFixed(3)}`
        tl.set([glitchRed, glitchCyan, posterScanlines, stageScanlines], { x: 0, y: 0, opacity: 0 }, endT)
        tl.set(rewindFlash, { opacity: 0 }, endT)
        tl.set(posterEl, { x: 0, rotation: 0 }, endT)
      }

      // Explicit starting states
      setAttemptLabel('')
      gsap.set(posterEl, { xPercent: -115, x: 0, y: 0, scale: 0.9, rotation: -6, opacity: 0 })
      gsap.set([glitchRed, glitchCyan], { x: 0, y: 0, opacity: 0 })
      gsap.set([posterScanlines, stageScanlines, rewindFlash], { opacity: 0 })
      gsap.set(crownEl, { x: crownStartX, y: crownY, scale: 0.92, rotation: 8, opacity: 0 })
      gsap.set(roseEl, { x: -10, y: 18, scale: 0.6, rotation: -18, opacity: 0 })
      gsap.set(chatEl, { x: 18, y: 12, scale: 0.72, rotation: 3, opacity: 0 })
      gsap.set(failBadge, { scale: 1.25, rotation: -6, opacity: 0 })
      gsap.set(finaleWordmark, { y: 22, scale: 0.88, opacity: 0 })
      orbitEls.forEach((el, idx) => {
        const meta = FINALE_ORBIT_ASSETS[idx]
        const scaleFrom = isMobile ? 1 : 1.75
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
        // Mobile sequence (7.10s total <= 8s):
        // 1 → 3 → 5 → 7 (1/3 + glitch/rewind) → "Move on: gagal." → 9 → curtain
        tl.addLabel('scene1', 0)
          .call(() => setSub('Ini aku. Orangnya baik.'), undefined, 'scene1')
          .to(
            posterEl,
            { xPercent: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.7, ease: 'power3.out' },
            'scene1'
          )
          .to(fillEl, { scaleX: 0.25, duration: 0.85, ease: 'none' }, 'scene1')

          .addLabel('scene3', 0.85)
          .call(() => setSub('Dibaca. Tidak dibalas.'), undefined, 'scene3')
          .fromTo(
            crownEl,
            { x: 190, y: -135, scale: 0.78, rotation: 8, opacity: 0 },
            { x: -190, y: -115, scale: 0.74, rotation: -8, opacity: 0.82, duration: 0.9, ease: 'power1.inOut' },
            'scene3'
          )
          .to(
            chatEl,
            { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.6)' },
            'scene3+=0.08'
          )
          .to(fillEl, { scaleX: 0.55, duration: 0.9, ease: 'none' }, 'scene3')

          .addLabel('scene5', 1.75)
          .call(() => setSub('Aku baik-baik saja.'), undefined, 'scene5')
          .to(crownEl, { opacity: 0, duration: 0.22 }, 'scene5')
          .to(chatEl, { opacity: 0, y: -10, scale: 0.9, duration: 0.28 }, 'scene5')
          .to(posterEl, { y: -8, duration: 0.26, ease: 'sine.inOut' }, 'scene5+=0.08')
          .to(posterEl, { y: 4, duration: 0.26, ease: 'sine.inOut' }, 'scene5+=0.34')
          .to(posterEl, { y: 0, duration: 0.24, ease: 'sine.out' }, 'scene5+=0.6')
          .to(fillEl, { scaleX: 0.92, duration: 0.85, ease: 'none' }, 'scene5')

          .addLabel('scene7', 2.6)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 1/3')
          }, undefined, 'scene7')
          .fromTo(
            crownEl,
            { x: 185, y: -135, scale: 0.82, rotation: 6, opacity: 0 },
            { x: -16, y: -130, scale: 0.9, rotation: -5, opacity: 0.95, duration: 0.48, ease: 'power2.out' },
            'scene7'
          )
          .to(posterEl, { rotation: 3.5, x: 6, duration: 0.14, ease: 'power2.out' }, 'scene7+=0.14')
          .to(posterEl, { rotation: -2.5, x: -5, duration: 0.14, ease: 'power2.out' }, 'scene7+=0.28')
          .to(posterEl, { rotation: 0, x: 0, duration: 0.12, ease: 'power2.out' }, 'scene7+=0.42')
          .to(fillEl, { scaleX: 1, duration: 0.35, ease: 'none' }, 'scene7')

        // 0.4s glitch / rewind
        tl.addLabel('scene7glitch', 3.15)
        addGlitchBurst('scene7glitch', 0.4, 7, 1.1)
        tl.to(crownEl, { x: -220, opacity: 0, duration: 0.35, ease: 'power2.in' }, 'scene7glitch')
        tl.to(fillEl, { scaleX: 0.25, duration: 0.35, ease: 'power2.in' }, 'scene7glitch')

          .addLabel('scene8', 3.55)
          .call(() => setSub('Move on: gagal.'), undefined, 'scene8')
          .to(
            failBadge,
            { opacity: 1, scale: 1, rotation: -5, duration: 0.26, ease: 'back.out(1.8)' },
            'scene8'
          )
          .to(posterEl, { scale: 0.94, filter: 'grayscale(0.55)', duration: 0.45 }, 'scene8')
          .to(fillEl, { scaleX: 0.42, duration: 0.8, ease: 'none' }, 'scene8')

          .addLabel('scene9', 4.35)
          .call(() => {
            setSub('Ya sudah. Desainnya jalan terus.')
            setCounter('')
          }, undefined, 'scene9')
          .to(failBadge, { opacity: 0, scale: 0.8, y: -14, duration: 0.26, ease: 'power2.in' }, 'scene9')
          .to(
            posterEl,
            { xPercent: -34, y: 156, scale: 0.36, rotation: -8, filter: 'grayscale(0)', opacity: 0.9, duration: 0.72, ease: 'power3.inOut' },
            'scene9'
          )
          .to(
            finaleWordmark,
            { opacity: 1, y: -14, scale: 1, duration: 0.65, ease: 'expo.out' },
            'scene9+=0.18'
          )
          .to(fillEl, { scaleX: 1, duration: 1.85, ease: 'power2.inOut' }, 'scene9')

        orbitEls.forEach((el, idx) => {
          const meta = FINALE_ORBIT_ASSETS[idx]
          if (!meta) return
          tl.to(
            el,
            {
              x: meta.toXMobile,
              y: meta.toYMobile,
              scale: 1,
              rotation: meta.rot,
              opacity: 1,
              duration: 0.78,
              ease: 'power3.out',
            },
            `scene9+=${(0.14 + idx * 0.06).toFixed(2)}`
          )
        })

        tl.addLabel('sceneExit', 6.2)
          .call(triggerRevealStart, undefined, 'sceneExit')
          .to(
            overlay,
            { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' },
            'sceneExit'
          )
      } else {
        // Desktop sequence (11.35s total <= 12s):
        // scene1 (1.0) → scene2 (1.1) → scene3 (1.0) → scene4 (0.8) → scene5 (1.0) → scene6 (0.75)
        // → scene7 (0.9: 1/3 + glitch/rewind) → scene8 (2/3 0.7 + 3/3 0.7 + gagal 0.7)
        // → scene9 (1.8) → curtain exit (0.9)
        tl.addLabel('scene1', 0)
          .call(() => setSub('Ini aku. Orangnya baik.'), undefined, 'scene1')
          .to(
            posterEl,
            { xPercent: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.85, ease: 'power3.out' },
            'scene1'
          )
          .to(fillEl, { scaleX: 0.16, duration: 1.0, ease: 'none' }, 'scene1')

          .addLabel('scene2', 1.0)
          .call(() => setSub('Selalu ada buat dia.'), undefined, 'scene2')
          .to(
            crownEl,
            { x: crownMidX, y: crownY, scale: 1, rotation: -6, opacity: 0.95, duration: 1.1, ease: 'power2.inOut' },
            'scene2'
          )
          .to(
            roseEl,
            { x: 0, y: 0, scale: 1, rotation: -5, opacity: 1, duration: 0.52, ease: 'back.out(1.6)' },
            'scene2+=0.18'
          )
          .to(fillEl, { scaleX: 0.34, duration: 1.1, ease: 'none' }, 'scene2')

          .addLabel('scene3', 2.1)
          .call(() => setSub('Dibaca. Tidak dibalas.'), undefined, 'scene3')
          .to(
            chatEl,
            { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.42, ease: 'back.out(1.6)' },
            'scene3+=0.05'
          )
          .to(
            crownEl,
            { x: crownMidX - 140, y: crownY - 12, rotation: -9, duration: 1.0, ease: 'sine.inOut' },
            'scene3'
          )
          .to(fillEl, { scaleX: 0.52, duration: 1.0, ease: 'none' }, 'scene3')

          .addLabel('scene4', 3.1)
          .call(() => setSub('Ditinggal. Lagi.'), undefined, 'scene4')
          .to(
            crownEl,
            { x: crownEndX, y: crownY - 38, scale: 0.72, rotation: -18, opacity: 0, duration: 0.72, ease: 'power2.in' },
            'scene4'
          )
          .to(
            posterEl,
            { xPercent: -72, y: 48, scale: 0.62, rotation: -4, duration: 0.68, ease: 'power3.inOut' },
            'scene4'
          )
          .to(
            roseEl,
            { y: 12, rotation: -32, opacity: 0.35, duration: 0.6, ease: 'power2.out' },
            'scene4+=0.06'
          )
          .to(
            chatEl,
            { y: 10, scale: 0.9, opacity: 0.55, duration: 0.6, ease: 'power2.out' },
            'scene4+=0.06'
          )
          .to(fillEl, { scaleX: 0.68, duration: 0.8, ease: 'none' }, 'scene4')

          .addLabel('scene5', 3.9)
          .call(() => setSub('Aku baik-baik saja.'), undefined, 'scene5')
          .to(chatEl, { opacity: 0, y: -12, scale: 0.84, duration: 0.28, ease: 'power2.in' }, 'scene5')
          .to(roseEl, { opacity: 0, y: 20, scale: 0.7, duration: 0.28, ease: 'power2.in' }, 'scene5')
          .to(
            posterEl,
            { xPercent: 0, y: 0, scale: 1, rotation: 0, duration: 0.48, ease: 'power3.out' },
            'scene5'
          )
          .to(posterEl, { y: -10, duration: 0.22, ease: 'sine.inOut' }, 'scene5+=0.48')
          .to(posterEl, { y: 5, duration: 0.18, ease: 'sine.inOut' }, 'scene5+=0.7')
          .to(posterEl, { y: 0, duration: 0.12, ease: 'sine.out' }, 'scene5+=0.88')
          .to(fillEl, { scaleX: 0.84, duration: 1.0, ease: 'none' }, 'scene5')

          .addLabel('scene6', 4.9)
          .call(() => setSub('Oke. Saatnya move on.'), undefined, 'scene6')
          .to(fillEl, { scaleX: 1, duration: 0.75, ease: 'power2.inOut' }, 'scene6')
          .to(posterEl, { scale: 1.02, duration: 0.36, ease: 'sine.out' }, 'scene6')
          .to(posterEl, { scale: 1, duration: 0.36, ease: 'sine.in' }, 'scene6+=0.36')

          // Scene 7 (0.9s): Crown passes again, clown jolts, "…Hai." + glitch/rewind + counter 1/3
          .addLabel('scene7', 5.65)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 1/3')
          }, undefined, 'scene7')
          .fromTo(
            crownEl,
            { x: crownStartX, y: crownY, scale: 0.9, rotation: 8, opacity: 0 },
            { x: crownMidX + 80, y: crownY, scale: 1, rotation: -5, opacity: 0.96, duration: 0.46, ease: 'power2.out' },
            'scene7'
          )
          .to(posterEl, { rotation: 3.2, x: 7, duration: 0.12, ease: 'power2.out' }, 'scene7+=0.14')
          .to(posterEl, { rotation: -2.4, x: -6, duration: 0.12, ease: 'power2.out' }, 'scene7+=0.26')
          .to(posterEl, { rotation: 0, x: 0, duration: 0.12, ease: 'power2.out' }, 'scene7+=0.38')

        tl.addLabel('scene7glitch', 6.15)
        addGlitchBurst('scene7glitch', 0.4, 6, 1.0)
        tl.to(crownEl, { x: crownEndX, opacity: 0, duration: 0.35, ease: 'power2.in' }, 'scene7glitch')
        tl.to(fillEl, { scaleX: 0.28, duration: 0.38, ease: 'power2.in' }, 'scene7glitch')

        // Scene 8 — Fast Loop 2/3 (0.7s): quicker, stronger glitch
        tl.addLabel('scene8', 6.55)
          .call(() => {
            setSub('Dibaca. Tidak dibalas.')
            setCounter('Percobaan move on: 2/3')
          }, undefined, 'scene8')
          .fromTo(
            crownEl,
            { x: crownStartX, y: crownY - 12, scale: 0.95, opacity: 0 },
            { x: crownEndX, y: crownY, scale: 0.85, opacity: 0.95, duration: 0.42, ease: 'power2.inOut' },
            'scene8'
          )
          .fromTo(
            chatEl,
            { x: 22, y: 8, scale: 0.8, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.2, ease: 'back.out(2)' },
            'scene8+=0.08'
          )
          .to(chatEl, { opacity: 0, duration: 0.16 }, 'scene8+=0.36')
          .fromTo(
            fillEl,
            { scaleX: 0.28 },
            { scaleX: 0.88, duration: 0.4, ease: 'none' },
            'scene8'
          )

        tl.addLabel('scene8glitch2', 6.95)
        addGlitchBurst('scene8glitch2', 0.3, 10, 1.35)
        tl.to(fillEl, { scaleX: 0.22, duration: 0.28, ease: 'power2.in' }, 'scene8glitch2')

        // Scene 8 — Fast Loop 3/3 (0.7s): fastest, strongest glitch
        tl.addLabel('scene8round3', 7.25)
          .call(() => {
            setSub('…Hai.')
            setCounter('Percobaan move on: 3/3')
          }, undefined, 'scene8round3')
          .fromTo(
            crownEl,
            { x: crownStartX + 40, y: crownY + 20, scale: 1.05, rotation: 10, opacity: 0 },
            { x: crownEndX - 40, y: crownY - 18, scale: 0.8, rotation: -12, opacity: 1, duration: 0.36, ease: 'power3.inOut' },
            'scene8round3'
          )
          .fromTo(
            roseEl,
            { x: -16, y: 12, scale: 0.7, opacity: 0 },
            { x: 0, y: 0, scale: 1, opacity: 0.95, duration: 0.18 },
            'scene8round3+=0.04'
          )
          .to(roseEl, { opacity: 0, y: 18, duration: 0.16 }, 'scene8round3+=0.26')
          .fromTo(
            fillEl,
            { scaleX: 0.22 },
            { scaleX: 1, duration: 0.36, ease: 'none' },
            'scene8round3'
          )

        tl.addLabel('scene8glitch3', 7.61)
        addGlitchBurst('scene8glitch3', 0.34, 14, 1.6)
        tl.to(fillEl, { scaleX: 0.15, duration: 0.32, ease: 'power2.in' }, 'scene8glitch3')

        // Scene 8 — "Move on: gagal." (0.7s)
        tl.addLabel('scene8fail', 7.95)
          .call(() => setSub('Move on: gagal.'), undefined, 'scene8fail')
          .to(
            failBadge,
            { opacity: 1, scale: 1, rotation: -5, duration: 0.24, ease: 'back.out(1.9)' },
            'scene8fail'
          )
          .to(posterEl, { scale: 0.94, filter: 'grayscale(0.55)', duration: 0.38 }, 'scene8fail')
          .to(fillEl, { scaleX: 0.38, duration: 0.7, ease: 'none' }, 'scene8fail')

        // Scene 9 — Clown gives up, giant immszkyy + halftone icons gather across full 16:9 canvas (1.8s)
        tl.addLabel('scene9', 8.65)
          .call(() => {
            setSub('Ya sudah. Desainnya jalan terus.')
            setCounter('')
          }, undefined, 'scene9')
          .to(
            failBadge,
            { opacity: 0, scale: 0.82, y: -14, duration: 0.25, ease: 'power2.in' },
            'scene9'
          )
          .to(
            posterEl,
            {
              x: -Math.min(vw * 0.34, 430),
              y: Math.min(vh * 0.24, 185),
              xPercent: 0,
              scale: 0.34,
              rotation: -7,
              filter: 'grayscale(0)',
              opacity: 0.92,
              duration: 0.78,
              ease: 'power3.inOut',
            },
            'scene9'
          )
          .to(
            finaleWordmark,
            { opacity: 1, y: -8, scale: 1, duration: 0.68, ease: 'expo.out' },
            'scene9+=0.18'
          )
          .to(fillEl, { scaleX: 1, duration: 1.8, ease: 'power2.inOut' }, 'scene9')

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
              duration: 0.8,
              ease: 'power3.out',
            },
            `scene9+=${(0.14 + idx * 0.06).toFixed(2)}`
          )
        })

        // Curtain exit transition (0.9s, expo.inOut)
        tl.addLabel('sceneExit', 10.45)
          .call(triggerRevealStart, undefined, 'sceneExit')
          .to(
            overlay,
            { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' },
            'sceneExit'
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
          <div ref={crownRef} className="v3-crown" aria-hidden="true">
            <CrownSvg />
          </div>

          <div className="v3-poster-anchor">
            <div ref={posterRef} className="v3-poster">
              <img
                src={BADUT_POSTER_SRC}
                alt="Potret badut Pierrot hitam-putih berlatar merah"
                width="900"
                height="1350"
                decoding="async"
                fetchPriority="high"
                className="v3-poster-img"
              />
              <img
                ref={glitchRedRef}
                src={BADUT_POSTER_SRC}
                alt=""
                aria-hidden="true"
                width="900"
                height="1350"
                decoding="async"
                className="v3-poster-glitch v3-poster-glitch--red"
              />
              <img
                ref={glitchCyanRef}
                src={BADUT_POSTER_SRC}
                alt=""
                aria-hidden="true"
                width="900"
                height="1350"
                decoding="async"
                className="v3-poster-glitch v3-poster-glitch--cyan"
              />
              <div className="v3-poster-halftone" aria-hidden="true" />
              <div
                ref={posterScanlinesRef}
                className="v3-poster-scanlines"
                aria-hidden="true"
              />
            </div>

            <div ref={roseRef} className="v3-rose" aria-hidden="true">
              <RoseSvg />
            </div>

            <div ref={chatRef} className="v3-chat-bubble" aria-hidden="true">
              <div className="v3-chat-lines">
                <span className="v3-chat-line" />
                <span className="v3-chat-line v3-chat-line--short" />
              </div>
              <div className="v3-chat-status">
                <span>Dibaca 23.59</span>
                <DoubleCheckSvg />
              </div>
            </div>
          </div>

          <div ref={failBadgeRef} className="v3-fail-badge" aria-hidden="true">
            <span className="v3-fail-badge-label">Status</span>
            <span className="v3-fail-badge-title">Move on: gagal.</span>
          </div>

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
