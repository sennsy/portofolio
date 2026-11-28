'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'motion/react'
import {
  Cursor,
  CursorBody,
  CursorMessage,
  CursorName,
  CursorPointer,
} from '@/components/ui/cursor'

interface CollaboratorTrack {
  id: string
  name: string
  pointerClass: string
  bodyClass: string
  mobileHidden?: boolean
  messages: [string, string, string]
  desktopWaypoints: Array<{ left: string; top: string }>
  mobileWaypoints: Array<{ left: string; top: string }>
}

const COLLABORATORS: CollaboratorTrack[] = [
  {
    id: 'immszkyy',
    name: '@immszkyy',
    pointerClass: 'text-emerald-400 drop-shadow-[0_2px_8px_rgba(16,185,129,0.55)]',
    bodyClass:
      'bg-emerald-950/95 text-emerald-200 border border-emerald-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.48)]',
    messages: [
      'Set header IMMSZKYY...',
      'Atur posisi hero & portrait',
      'Sip, website siap dibuka!',
    ],
    desktopWaypoints: [
      { left: '18%', top: '17%' },
      { left: '46%', top: '23%' },
      { left: '53%', top: '42%' },
      { left: '49%', top: '31%' },
    ],
    mobileWaypoints: [
      { left: '14%', top: '16%' },
      { left: '42%', top: '24%' },
      { left: '34%', top: '40%' },
      { left: '38%', top: '28%' },
    ],
  },
  {
    id: 'nadia',
    name: '@nadia.ui',
    pointerClass: 'text-sky-400 drop-shadow-[0_2px_8px_rgba(56,189,248,0.55)]',
    bodyClass:
      'bg-sky-950/95 text-sky-200 border border-sky-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.48)]',
    messages: [
      'Rapihin navbar & grid...',
      'Sinkronkan kartu layanan',
      'Layout sudah rapi!',
    ],
    desktopWaypoints: [
      { left: '72%', top: '11%' },
      { left: '22%', top: '56%' },
      { left: '16%', top: '72%' },
      { left: '24%', top: '64%' },
    ],
    mobileWaypoints: [
      { left: '54%', top: '11%' },
      { left: '18%', top: '63%' },
      { left: '16%', top: '71%' },
      { left: '22%', top: '66%' },
    ],
  },
  {
    id: 'klien',
    name: '@klien.id',
    pointerClass: 'text-rose-400 drop-shadow-[0_2px_8px_rgba(251,113,133,0.55)]',
    bodyClass:
      'bg-rose-950/95 text-rose-200 border border-rose-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.48)]',
    messages: [
      'Cek warna dark mode-nya?',
      'Kontrasnya pas banget!',
      'Gas launch sekarang!',
    ],
    desktopWaypoints: [
      { left: '78%', top: '54%' },
      { left: '68%', top: '66%' },
      { left: '73%', top: '76%' },
      { left: '70%', top: '68%' },
    ],
    mobileWaypoints: [
      { left: '46%', top: '50%' },
      { left: '44%', top: '76%' },
      { left: '42%', top: '80%' },
      { left: '44%', top: '75%' },
    ],
  },
  {
    id: 'rafa',
    name: '@rafa.art',
    pointerClass: 'text-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.55)]',
    bodyClass:
      'bg-amber-950/95 text-amber-200 border border-amber-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.48)]',
    mobileHidden: true,
    messages: [
      'Tambahin efek visual...',
      'Portofolio & mata siap',
      'Live preview aktif!',
    ],
    desktopWaypoints: [
      { left: '34%', top: '76%' },
      { left: '56%', top: '56%' },
      { left: '61%', top: '34%' },
      { left: '58%', top: '44%' },
    ],
    mobileWaypoints: [
      { left: '20%', top: '78%' },
      { left: '50%', top: '54%' },
      { left: '44%', top: '38%' },
      { left: '46%', top: '46%' },
    ],
  },
]

const EASE_STUDIO: [number, number, number, number] = [0.22, 1, 0.36, 1]

function FrameHandles({ color }: { color: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 -left-1 h-2 w-2 border bg-[#111113]"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 -right-1 h-2 w-2 border bg-[#111113]"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 -left-1 h-2 w-2 border bg-[#111113]"
        style={{ borderColor: color }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 -right-1 h-2 w-2 border bg-[#111113]"
        style={{ borderColor: color }}
      />
    </>
  )
}

export interface LiveCursorBuilderIntroProps {
  onComplete?: () => void
}

export function LiveCursorBuilderIntro({ onComplete }: LiveCursorBuilderIntroProps) {
  const prefersReduced = useReducedMotion()
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0)
  const [exiting, setExiting] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const finishedRef = useRef(false)

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    ;(window as Window & { __introFinished?: boolean }).__introFinished = true
    document.body.classList.remove('intro-active')
    window.dispatchEvent(new Event('immszkyy:intro-done'))
    setExiting(true)

    const exitDelay = prefersReduced ? 120 : 480
    window.setTimeout(() => {
      onComplete?.()
      setDismissed(true)
    }, exitDelay)
  }, [onComplete, prefersReduced])

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    document.body.classList.add('intro-active')

    if (prefersReduced) {
      const t = window.setTimeout(finishIntro, 420)
      return () => window.clearTimeout(t)
    }

    const t1 = window.setTimeout(() => setPhase(1), 750)
    const t2 = window.setTimeout(() => setPhase(2), 1800)
    const t3 = window.setTimeout(() => setPhase(3), 2850)
    const tDone = window.setTimeout(finishIntro, 3700)

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(tDone)
    }
  }, [finishIntro, prefersReduced])

  if (dismissed) return null

  const activeCollaborators = isMobile
    ? COLLABORATORS.filter((c) => !c.mobileHidden)
    : COLLABORATORS

  const msgIdx = phase >= 3 ? 2 : phase >= 2 ? 1 : 0
  const progressPct = phase === 0 ? 24 : phase === 1 ? 56 : phase === 2 ? 84 : 100

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {!dismissed && (
          <m.div
            id="live-cursor-intro"
            role="dialog"
            aria-label="Membangun tampilan website Immszkyy"
            initial={{ opacity: 1 }}
            animate={
              exiting
                ? { opacity: 0, scale: 1.015 }
                : { opacity: 1, scale: 1 }
            }
            transition={{ duration: prefersReduced ? 0.14 : 0.46, ease: EASE_STUDIO }}
            className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-[#0e0e10] text-white select-none"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          >
            {/* Subtle vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.05)_0%,rgba(10,10,12,0.72)_74%,#08080a_100%)]"
            />

            {/* Assembling Blueprint Canvas matching the real Hero layout */}
            <div className="relative z-10 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-4 pt-7 pb-6 sm:px-[5%] sm:pt-8 sm:pb-8">
              {/* 1. Floating Pill Navbar Blueprint */}
              <m.div
                initial={{ opacity: 0, y: -16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.52, ease: EASE_STUDIO }}
                className="relative mx-auto flex h-[56px] w-full max-w-[1440px] items-center justify-between rounded-full border border-sky-400/45 bg-white/[0.04] px-5 backdrop-blur-md sm:h-[62px] sm:px-8"
              >
                <FrameHandles color="#38bdf8" />
                <span className="pointer-events-none absolute -top-5 left-4 font-mono text-[10px] tracking-[0.06em] text-sky-300/90">
                  Navbar · Pill
                </span>
                <div className="flex items-center gap-2.5">
                  <img
                    src="./assets/Logo-navbar.webp"
                    alt=""
                    width={26}
                    height={26}
                    className="h-6 w-6 rounded-[5px] object-contain opacity-90"
                  />
                  <span className="text-[13px] font-bold tracking-[-0.02em] text-white/90">
                    IMMSZKYY
                  </span>
                </div>
                <div className="hidden items-center gap-7 text-[12px] text-white/45 md:flex">
                  <span className="text-white/90">Home</span>
                  <span>Portofolio</span>
                  <span>Prices</span>
                  <span>Order</span>
                </div>
                <span className="rounded-full bg-white/90 px-4 py-1.5 text-[11px] font-semibold text-[#111111]">
                  Order Now ↗
                </span>
              </m.div>

              {/* 2. Giant IMMS (solid white) + ZKYY (hollow outline) Blueprint */}
              <m.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={
                  phase >= 1
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0.22, y: 12, scale: 0.98 }
                }
                transition={{ duration: 0.58, ease: EASE_STUDIO }}
                className="relative mx-auto mt-3 w-full max-w-[1120px] rounded-xl border border-dashed border-emerald-400/50 bg-emerald-500/[0.03] px-3 py-3 sm:mt-4 sm:py-5"
              >
                <FrameHandles color="#34d399" />
                <span className="pointer-events-none absolute -top-5 left-3 font-mono text-[10px] tracking-[0.06em] text-emerald-300/90">
                  Hero Display · IMMSZKYY
                </span>
                <div
                  className="flex flex-wrap items-baseline justify-center gap-x-[0.04em] text-center font-extrabold tracking-[-0.05em] leading-[0.86]"
                  style={{
                    fontFamily: "'Poppins', 'Inter', sans-serif",
                    fontSize: 'clamp(3.3rem, 13.5vw, 11.4rem)',
                  }}
                >
                  <span className="text-white">IMMS</span>
                  <span
                    style={{
                      color: 'rgba(255,255,255,0.05)',
                      WebkitTextStroke: '1.8px rgba(255,255,255,0.78)',
                    }}
                  >
                    ZKYY
                  </span>
                </div>
              </m.div>

              {/* 3. Lower 3-Column Studio Blueprint (Folio + Portrait + Brief) */}
              <div className="relative mt-auto grid w-full grid-cols-1 items-end gap-4 pt-4 md:grid-cols-[minmax(220px,300px)_1fr_minmax(220px,300px)] md:gap-6">
                {/* Left Service Card Wireframe */}
                <m.div
                  initial={{ opacity: 0, x: -24 }}
                  animate={
                    phase >= 1
                      ? { opacity: 1, x: 0 }
                      : { opacity: 0, x: -24 }
                  }
                  transition={{ duration: 0.55, ease: EASE_STUDIO }}
                  className="relative hidden rounded-[20px] border border-sky-400/35 bg-white/[0.03] p-4 backdrop-blur-sm md:block"
                >
                  <FrameHandles color="#38bdf8" />
                  <p className="font-mono text-[10px] tracking-[0.08em] text-white/45 uppercase">
                    Layanan · 01/04
                  </p>
                  <p className="mt-1.5 text-[15px] font-bold text-white/90">
                    Desain visual modern &amp; kreatif.
                  </p>
                  <div className="mt-3 h-[92px] overflow-hidden rounded-[12px] border border-white/10 bg-black/40">
                    <img
                      src="./assets/poster-produk1.webp"
                      alt=""
                      width={240}
                      height={92}
                      className="h-full w-full object-cover opacity-80"
                    />
                  </div>
                </m.div>

                {/* Center Subject Portrait Frame */}
                <m.div
                  initial={{ opacity: 0, y: 34, scale: 0.94 }}
                  animate={
                    phase >= 2
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0.14, y: 20, scale: 0.96 }
                  }
                  transition={{ duration: 0.62, ease: EASE_STUDIO }}
                  className="relative mx-auto flex h-[250px] w-[200px] items-end justify-center overflow-hidden rounded-[22px] border border-amber-400/45 bg-gradient-to-b from-white/[0.04] to-transparent sm:h-[310px] sm:w-[250px] md:h-[340px] md:w-[270px]"
                >
                  <FrameHandles color="#fbbf24" />
                  <span className="pointer-events-none absolute top-2.5 left-3 font-mono text-[10px] text-amber-300/90">
                    Subject · Eyes Active
                  </span>
                  <img
                    src="./assets/hero-portrait.webp"
                    alt=""
                    width={270}
                    height={340}
                    className="h-[92%] w-auto object-contain object-bottom opacity-90"
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%)',
                      maskImage:
                        'linear-gradient(to bottom, #000 0%, #000 84%, transparent 100%)',
                    }}
                  />
                </m.div>

                {/* Right Studio Brief Frame */}
                <m.div
                  initial={{ opacity: 0, x: 24 }}
                  animate={
                    phase >= 2
                      ? { opacity: 1, x: 0 }
                      : { opacity: 0, x: 24 }
                  }
                  transition={{ duration: 0.55, ease: EASE_STUDIO }}
                  className="relative hidden rounded-[20px] border border-rose-400/40 bg-white/[0.03] p-4 backdrop-blur-sm md:block"
                >
                  <FrameHandles color="#fb7185" />
                  <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
                    <span>CATATAN STUDIO</span>
                    <span className="border border-white/25 px-1.5 py-0.5 text-[9px] text-white/85">
                      OPEN ORDER
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                    Menyiapkan portofolio, paket harga, dan studio brief untuk Anda...
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <m.div
                      className="h-full rounded-full bg-white"
                      initial={{ width: '12%' }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.5, ease: EASE_STUDIO }}
                    />
                  </div>
                </m.div>
              </div>

              {/* Bottom Progress Strip + Clean Skip Action */}
              <div className="relative z-20 mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-3">
                <div className="flex items-center gap-3 font-mono text-[11px] text-white/65 tabular-nums">
                  <span>Membangun halaman</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-white">{progressPct}%</span>
                </div>
                <button
                  type="button"
                  onClick={finishIntro}
                  className="cursor-pointer rounded-full border border-white/20 bg-white/[0.06] px-4 py-1.5 text-[12px] font-medium text-white/90 transition-colors hover:bg-white hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Lewati
                </button>
              </div>
            </div>

            {/* Animated Fake Live Collaborator Cursors Layer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
            >
              {activeCollaborators.map((collab) => {
                const points = isMobile
                  ? collab.mobileWaypoints
                  : collab.desktopWaypoints
                const target = points[Math.min(phase, points.length - 1)]

                return (
                  <m.div
                    key={collab.id}
                    className="absolute"
                    initial={{
                      left: points[0].left,
                      top: points[0].top,
                      opacity: 0,
                      scale: 0.9,
                    }}
                    animate={{
                      left: target.left,
                      top: target.top,
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{
                      duration: prefersReduced ? 0.15 : 0.85,
                      ease: EASE_STUDIO,
                    }}
                  >
                    <Cursor>
                      <CursorPointer className={collab.pointerClass} />
                      <CursorBody className={collab.bodyClass}>
                        <CursorName className="font-semibold tracking-[-0.01em]">
                          {collab.name}
                        </CursorName>
                        <CursorMessage>{collab.messages[msgIdx]}</CursorMessage>
                      </CursorBody>
                    </Cursor>
                  </m.div>
                )
              })}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  )
}

export default LiveCursorBuilderIntro
