'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useReducedMotion,
} from 'motion/react'
import {
  Cursor,
  CursorBody,
  CursorMessage,
  CursorName,
  CursorPointer,
} from '@/components/ui/cursor'

type SlotKey = 'nav' | 'wordmark' | 'portrait' | 'left-col' | 'right-col'

interface RectBox {
  left: number
  top: number
  width: number
  height: number
}

interface CursorPose {
  x: number
  y: number
  opacity: number
  scale: number
  message: string
  clicking: boolean
}

interface CollaboratorConfig {
  id: string
  name: string
  color: string
  pointerClass: string
  bodyClass: string
  mobileHidden?: boolean
}

const COLLABORATORS: CollaboratorConfig[] = [
  {
    id: 'immszkyy',
    name: '@immszkyy',
    color: '#34d399',
    pointerClass: 'text-emerald-400 drop-shadow-[0_2px_10px_rgba(52,211,153,0.55)]',
    bodyClass:
      'bg-[#0a1914]/92 text-emerald-200 border border-emerald-400/35 backdrop-blur-md shadow-[0_12px_30px_rgba(0,0,0,0.5)]',
  },
  {
    id: 'nadia',
    name: '@nadia.ui',
    color: '#38bdf8',
    pointerClass: 'text-sky-400 drop-shadow-[0_2px_10px_rgba(56,189,248,0.55)]',
    bodyClass:
      'bg-[#0a1520]/92 text-sky-200 border border-sky-400/35 backdrop-blur-md shadow-[0_12px_30px_rgba(0,0,0,0.5)]',
  },
  {
    id: 'rafa',
    name: '@rafa.art',
    color: '#fbbf24',
    pointerClass: 'text-amber-400 drop-shadow-[0_2px_10px_rgba(251,191,36,0.55)]',
    bodyClass:
      'bg-[#1c1508]/92 text-amber-200 border border-amber-400/35 backdrop-blur-md shadow-[0_12px_30px_rgba(0,0,0,0.5)]',
    mobileHidden: true,
  },
  {
    id: 'klien',
    name: '@klien.id',
    color: '#fb7185',
    pointerClass: 'text-rose-400 drop-shadow-[0_2px_10px_rgba(251,113,133,0.55)]',
    bodyClass:
      'bg-[#1e0c12]/92 text-rose-200 border border-rose-400/35 backdrop-blur-md shadow-[0_12px_30px_rgba(0,0,0,0.5)]',
  },
]

interface Segment {
  t0: number
  t1: number
  from: [number, number]
  ctrl: [number, number]
  to: [number, number]
  message: string
  clickAt?: number
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function quadBezier(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number]
): [number, number] {
  const u = 1 - t
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ]
}

function evalTrack(
  elapsed: number,
  segments: Segment[],
  exitStart: number,
  exitEnd: number
): CursorPose {
  if (!segments.length) {
    return { x: -120, y: -120, opacity: 0, scale: 0.9, message: '', clicking: false }
  }

  const first = segments[0]
  if (elapsed < first.t0) {
    return {
      x: first.from[0],
      y: first.from[1],
      opacity: 0,
      scale: 0.88,
      message: first.message,
      clicking: false,
    }
  }

  let activeSeg = segments[segments.length - 1]
  for (let i = 0; i < segments.length; i++) {
    if (elapsed <= segments[i].t1) {
      activeSeg = segments[i]
      break
    }
  }

  const rawT =
    activeSeg.t1 > activeSeg.t0
      ? Math.max(0, Math.min(1, (elapsed - activeSeg.t0) / (activeSeg.t1 - activeSeg.t0)))
      : 1
  const eased = easeInOutCubic(rawT)
  const [x, y] = quadBezier(eased, activeSeg.from, activeSeg.ctrl, activeSeg.to)

  // Smooth fade-in on entry & fade-out on exit
  const enterAlpha = Math.min(1, (elapsed - first.t0) / 220)
  const exitAlpha =
    elapsed > exitStart
      ? Math.max(0, 1 - (elapsed - exitStart) / Math.max(1, exitEnd - exitStart))
      : 1
  const opacity = enterAlpha * exitAlpha

  const clicking =
    activeSeg.clickAt !== undefined &&
    elapsed >= activeSeg.clickAt &&
    elapsed <= activeSeg.clickAt + 170

  return {
    x,
    y,
    opacity,
    scale: clicking ? 0.9 : 1,
    message: activeSeg.message,
    clicking,
  }
}

function measureSlotRects(container: HTMLElement): Partial<Record<SlotKey, RectBox>> {
  const cRect = container.getBoundingClientRect()
  const keys: SlotKey[] = ['nav', 'wordmark', 'portrait', 'left-col', 'right-col']
  const out: Partial<Record<SlotKey, RectBox>> = {}
  for (const key of keys) {
    const el = container.querySelector<HTMLElement>(`[data-build-slot="${key}"]`)
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) {
      out[key] = {
        left: r.left - cRect.left,
        top: r.top - cRect.top,
        width: r.width,
        height: r.height,
      }
    }
  }
  return out
}

function SelectionMarquee({
  rect,
  color,
  label,
}: {
  rect: RectBox
  color: string
  label: string
}) {
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.006 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none absolute rounded-[14px]"
      style={{
        left: rect.left - 6,
        top: rect.top - 6,
        width: rect.width + 12,
        height: rect.height + 12,
        border: `1.25px solid ${color}`,
        boxShadow: `0 0 0 1px rgba(0,0,0,0.35), inset 0 0 28px ${color}14`,
      }}
    >
      {/* Crisp Figma-style corner handles */}
      {[
        '-top-[4px] -left-[4px]',
        '-top-[4px] -right-[4px]',
        '-bottom-[4px] -left-[4px]',
        '-bottom-[4px] -right-[4px]',
      ].map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`absolute ${pos} h-[7px] w-[7px] rounded-[1.5px] bg-[#121214]`}
          style={{ border: `1.5px solid ${color}` }}
        />
      ))}
      <span
        className="absolute -top-5 left-1.5 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.04em] text-[#0d0d0f] whitespace-nowrap"
        style={{ backgroundColor: color }}
      >
        {label}
      </span>
    </m.div>
  )
}

export interface LiveCursorPageBuilderProps {
  active: boolean
  containerRef: React.RefObject<HTMLElement | null>
  onStageChange: (stage: number) => void
  onComplete?: () => void
}

/**
 * Smooth 60fps collaborative live-cursor builder that assembles the REAL Hero DOM
 * elements directly in place right after the IMMS [logo] KY intro finishes —
 * curved Bézier arcs, live click ripples, precision selection frames, zero hard cuts.
 */
export function LiveCursorPageBuilder({
  active,
  containerRef,
  onStageChange,
  onComplete,
}: LiveCursorPageBuilderProps) {
  const prefersReduced = useReducedMotion()
  const [done, setDone] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [poses, setPoses] = useState<Record<string, CursorPose>>({})
  const [activeMarquees, setActiveMarquees] = useState<
    Array<{ key: SlotKey; rect: RectBox; color: string; label: string }>
  >([])
  const [ripples, setRipples] = useState<Array<{ id: string; x: number; y: number; color: string }>>([])

  const stageSentRef = useRef(0)
  const finishedRef = useRef(false)
  const firedRipplesRef = useRef<Set<string>>(new Set())

  const emitStage = useCallback(
    (next: number) => {
      if (next > stageSentRef.current) {
        stageSentRef.current = next
        onStageChange(next)
      }
    },
    [onStageChange]
  )

  const finishImmediately = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    emitStage(5)
    setActiveMarquees([])
    setDone(true)
    onComplete?.()
  }, [emitStage, onComplete])

  useEffect(() => {
    if (!active || finishedRef.current) return

    if (prefersReduced) {
      finishImmediately()
      return
    }

    const container = containerRef.current
    if (!container) {
      finishImmediately()
      return
    }

    const mobile = window.innerWidth < 768
    setIsMobile(mobile)

    // Measure actual live Hero slot rectangles (keep cursor labels comfortably inside viewport)
    const cw = container.clientWidth || window.innerWidth
    const ch = container.clientHeight || window.innerHeight
    const clampX = (val: number) => Math.max(18, Math.min(cw - (mobile ? 172 : 210), val))
    const clampY = (val: number) => Math.max(22, Math.min(ch - 72, val))

    const rects = measureSlotRects(container)

    const navR = rects.nav ?? { left: cw * 0.06, top: 20, width: cw * 0.88, height: 62 }
    const wordR = rects.wordmark ?? { left: cw * 0.08, top: 108, width: cw * 0.84, height: mobile ? 96 : 190 }
    const portR = rects.portrait ?? { left: cw * 0.34, top: mobile ? 200 : 210, width: cw * 0.32, height: mobile ? 360 : 580 }
    const leftR = rects['left-col'] ?? { left: cw * 0.05, top: ch * 0.45, width: 320, height: 360 }
    const rightR = rects['right-col'] ?? { left: cw * 0.72, top: ch * 0.56, width: 310, height: 290 }

    // Smooth curved Bézier trajectories for each collaborator cursor (total duration: 3.55s)
    const tracks: Record<string, { segments: Segment[]; exitStart: number; exitEnd: number }> = {
      nadia: {
        exitStart: 3000,
        exitEnd: 3500,
        segments: [
          {
            t0: 0,
            t1: 560,
            from: [-30, 88],
            ctrl: [cw * 0.16, 26],
            to: [clampX(navR.left + navR.width * (mobile ? 0.32 : 0.28)), clampY(navR.top + navR.height * 0.58)],
            message: 'Pasang navbar...',
            clickAt: 420,
          },
          {
            t0: 560,
            t1: 1580,
            from: [clampX(navR.left + navR.width * (mobile ? 0.32 : 0.28)), clampY(navR.top + navR.height * 0.58)],
            ctrl: [clampX(cw * 0.14), clampY(ch * 0.36)],
            to: [clampX(leftR.left + leftR.width * (mobile ? 0.24 : 0.48)), clampY(leftR.top + (mobile ? 48 : 88))],
            message: 'Susun layanan & brief',
            clickAt: 1460,
          },
          {
            t0: 1580,
            t1: 2700,
            from: [clampX(leftR.left + leftR.width * (mobile ? 0.24 : 0.48)), clampY(leftR.top + (mobile ? 48 : 88))],
            ctrl: [clampX(leftR.left + 90), clampY(leftR.top + 190)],
            to: [clampX(leftR.left + leftR.width * (mobile ? 0.3 : 0.58)), clampY(leftR.top + (mobile ? 95 : 220))],
            message: 'Layout rapi!',
          },
          {
            t0: 2700,
            t1: 3500,
            from: [clampX(leftR.left + leftR.width * (mobile ? 0.3 : 0.58)), clampY(leftR.top + (mobile ? 95 : 220))],
            ctrl: [cw * 0.08, ch * 0.72],
            to: [-60, ch * 0.78],
            message: 'Siap!',
          },
        ],
      },
      immszkyy: {
        exitStart: 3050,
        exitEnd: 3550,
        segments: [
          {
            t0: 260,
            t1: 920,
            from: [cw + 30, 140],
            ctrl: [clampX(cw * 0.62), clampY(wordR.top + 16)],
            to: [clampX(wordR.left + wordR.width * (mobile ? 0.34 : 0.44)), clampY(wordR.top + wordR.height * 0.54)],
            message: 'Drop judul IMMSZKYY',
            clickAt: 780,
          },
          {
            t0: 920,
            t1: 1740,
            from: [clampX(wordR.left + wordR.width * (mobile ? 0.34 : 0.44)), clampY(wordR.top + wordR.height * 0.54)],
            ctrl: [clampX(portR.left + portR.width * 0.24), clampY(portR.top + 38)],
            to: [clampX(portR.left + portR.width * (mobile ? 0.42 : 0.16)), clampY(portR.top + portR.height * (mobile ? 0.22 : 0.18))],
            message: 'Pasang portrait & mata',
            clickAt: 1300,
          },
          {
            t0: 1740,
            t1: 2760,
            from: [clampX(portR.left + portR.width * (mobile ? 0.42 : 0.16)), clampY(portR.top + portR.height * (mobile ? 0.22 : 0.18))],
            ctrl: [clampX(wordR.left + wordR.width * 0.5), clampY(wordR.top + wordR.height * 0.72)],
            to: [clampX(wordR.left + wordR.width * (mobile ? 0.38 : 0.58)), clampY(wordR.top + wordR.height * 0.84)],
            message: 'Clean, siap dipakai!',
          },
          {
            t0: 2760,
            t1: 3550,
            from: [clampX(wordR.left + wordR.width * (mobile ? 0.38 : 0.58)), clampY(wordR.top + wordR.height * 0.84)],
            ctrl: [cw * 0.74, 88],
            to: [cw + 60, 40],
            message: 'Live!',
          },
        ],
      },
      rafa: {
        exitStart: 2950,
        exitEnd: 3450,
        segments: [
          {
            t0: 620,
            t1: 1380,
            from: [cw * 0.56, ch + 40],
            ctrl: [clampX(portR.left + portR.width * 0.82), clampY(portR.top + portR.height * 0.78)],
            to: [clampX(portR.left + portR.width * 0.76), clampY(portR.top + portR.height * 0.62)],
            message: 'Fine-tune lighting...',
            clickAt: 1240,
          },
          {
            t0: 1380,
            t1: 2660,
            from: [clampX(portR.left + portR.width * 0.76), clampY(portR.top + portR.height * 0.62)],
            ctrl: [clampX(portR.left + portR.width * 0.86), clampY(portR.top + portR.height * 0.54)],
            to: [clampX(portR.left + portR.width * 0.78), clampY(portR.top + portR.height * 0.68)],
            message: 'Kontras mantap!',
          },
          {
            t0: 2660,
            t1: 3450,
            from: [clampX(portR.left + portR.width * 0.78), clampY(portR.top + portR.height * 0.68)],
            ctrl: [cw * 0.66, ch * 0.88],
            to: [cw * 0.74, ch + 50],
            message: 'Done!',
          },
        ],
      },
      klien: {
        exitStart: 3020,
        exitEnd: 3520,
        segments: [
          {
            t0: 960,
            t1: 1840,
            from: [cw + 30, ch * 0.68],
            ctrl: [clampX(rightR.left + rightR.width * 0.7), clampY(rightR.top + 36)],
            to: [clampX(rightR.left + rightR.width * (mobile ? 0.35 : 0.26)), clampY(rightR.top + (mobile ? 38 : 76))],
            message: 'Cek catatan studio...',
            clickAt: 1740,
          },
          {
            t0: 1840,
            t1: 2780,
            from: [clampX(rightR.left + rightR.width * (mobile ? 0.35 : 0.26)), clampY(rightR.top + (mobile ? 38 : 76))],
            ctrl: [clampX(rightR.left + 80), clampY(rightR.top + 140)],
            to: [clampX(rightR.left + rightR.width * (mobile ? 0.38 : 0.36)), clampY(rightR.top + (mobile ? 88 : 160))],
            message: 'Keren banget, gas!',
          },
          {
            t0: 2780,
            t1: 3520,
            from: [clampX(rightR.left + rightR.width * (mobile ? 0.38 : 0.36)), clampY(rightR.top + (mobile ? 88 : 160))],
            ctrl: [cw * 0.9, ch * 0.72],
            to: [cw + 70, ch * 0.82],
            message: 'Publish!',
          },
        ],
      },
    }

    const startTime = performance.now()
    let rafId = 0

    // Allow users who start scrolling immediately to skip smoothly
    const onUserScroll = () => {
      if (window.scrollY > 40) finishImmediately()
    }
    window.addEventListener('scroll', onUserScroll, { passive: true })

    const tick = (now: number) => {
      if (finishedRef.current) return
      const elapsed = now - startTime

      // Progressive real-DOM hero slot reveals timed to cursor arrival!
      if (elapsed >= 360) emitStage(1) // Navbar snaps in right as @nadia.ui clicks
      if (elapsed >= 740) emitStage(2) // IMMSZKYY rises right as @immszkyy sweeps wordmark
      if (elapsed >= 1220) emitStage(3) // Portrait + eyes glide in as @immszkyy & @rafa.art place it
      if (elapsed >= 1640) emitStage(4) // Left folio & right brief settle cleanly into place

      // Dynamic selection marquees around the ACTUAL real DOM elements while being built
      const nextMarquees: Array<{ key: SlotKey; rect: RectBox; color: string; label: string }> = []
      if (elapsed >= 320 && elapsed <= 1020 && rects.nav) {
        nextMarquees.push({ key: 'nav', rect: rects.nav, color: '#38bdf8', label: 'Navbar' })
      }
      if (elapsed >= 680 && elapsed <= 1520 && rects.wordmark) {
        nextMarquees.push({
          key: 'wordmark',
          rect: rects.wordmark,
          color: '#34d399',
          label: 'Display · IMMSZKYY',
        })
      }
      if (elapsed >= 1160 && elapsed <= 2120 && rects.portrait) {
        nextMarquees.push({
          key: 'portrait',
          rect: rects.portrait,
          color: '#fbbf24',
          label: 'Portrait · Subject',
        })
      }
      if (elapsed >= 1460 && elapsed <= 2460 && rects['left-col']) {
        nextMarquees.push({
          key: 'left-col',
          rect: rects['left-col'],
          color: '#38bdf8',
          label: 'Layanan · Folio',
        })
      }
      if (!mobile && elapsed >= 1680 && elapsed <= 2580 && rects['right-col']) {
        nextMarquees.push({
          key: 'right-col',
          rect: rects['right-col'],
          color: '#fb7185',
          label: 'Studio Brief',
        })
      }
      setActiveMarquees(nextMarquees)

      // Evaluate smooth Bézier cursor positions + trigger click ripples once per click
      const nextPoses: Record<string, CursorPose> = {}
      const newRipples: Array<{ id: string; x: number; y: number; color: string }> = []

      for (const collab of COLLABORATORS) {
        if (mobile && collab.mobileHidden) continue
        const track = tracks[collab.id]
        const pose = evalTrack(elapsed, track.segments, track.exitStart, track.exitEnd)
        nextPoses[collab.id] = pose

        if (pose.clicking) {
          const rippleKey = `${collab.id}-${pose.message}`
          if (!firedRipplesRef.current.has(rippleKey)) {
            firedRipplesRef.current.add(rippleKey)
            newRipples.push({
              id: rippleKey,
              x: pose.x,
              y: pose.y,
              color: collab.color,
            })
          }
        }
      }

      setPoses(nextPoses)
      if (newRipples.length) {
        setRipples((prev) => [...prev.slice(-4), ...newRipples])
      }

      if (elapsed >= 3580) {
        finishImmediately()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onUserScroll)
    }
  }, [active, containerRef, emitStage, finishImmediately, prefersReduced])

  if (!active || done) return null

  const visibleCollaborators = isMobile
    ? COLLABORATORS.filter((c) => !c.mobileHidden)
    : COLLABORATORS

  return (
    <LazyMotion features={domAnimation}>
      <div
        id="live-cursor-builder-overlay"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[45] overflow-hidden select-none"
      >
        {/* Live Figma-like Selection Marquees locked directly onto the REAL Hero elements */}
        <AnimatePresence>
          {activeMarquees.map((mq) => (
            <SelectionMarquee
              key={mq.key}
              rect={mq.rect}
              color={mq.color}
              label={mq.label}
            />
          ))}
        </AnimatePresence>

        {/* Subtle click-snap rings at exact cursor drop points */}
        {ripples.map((rp) => (
          <m.span
            key={rp.id}
            initial={{ opacity: 0.85, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.3 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: rp.x,
              top: rp.y,
              border: `1.5px solid ${rp.color}`,
            }}
          />
        ))}

        {/* Curved-path Fake Live Collaborator Cursors */}
        {visibleCollaborators.map((collab) => {
          const pose = poses[collab.id]
          if (!pose || pose.opacity <= 0.01) return null
          return (
            <div
              key={collab.id}
              className="pointer-events-none absolute top-0 left-0 will-change-transform"
              style={{
                transform: `translate3d(${pose.x}px, ${pose.y}px, 0) scale(${pose.scale})`,
                opacity: pose.opacity,
              }}
            >
              <Cursor>
                <CursorPointer className={collab.pointerClass} />
                <CursorBody className={collab.bodyClass}>
                  <CursorName className="font-semibold tracking-[-0.01em]">
                    {collab.name}
                  </CursorName>
                  <CursorMessage>{pose.message}</CursorMessage>
                </CursorBody>
              </Cursor>
            </div>
          )
        })}

        {/* Quiet bottom-right skip control while cursors finish assembling */}
        <button
          type="button"
          onClick={finishImmediately}
          className="pointer-events-auto fixed right-5 bottom-5 z-[60] cursor-pointer rounded-full border border-white/15 bg-[#121214]/85 px-3.5 py-1.5 font-mono text-[11px] text-white/80 backdrop-blur-md transition-colors hover:bg-white hover:text-[#111111]"
        >
          Lewati ↗
        </button>
      </div>
    </LazyMotion>
  )
}

export default LiveCursorPageBuilder
