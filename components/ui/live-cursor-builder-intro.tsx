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
  Check,
  MessageSquare,
  MousePointer2,
  SlidersHorizontal,
  Sparkles,
  Type,
  ZoomIn,
} from 'lucide-react'
import {
  Cursor,
  CursorBody,
  CursorMessage,
  CursorName,
  CursorPointer,
} from '@/components/ui/cursor'
import type { ParticleAgentState } from '@/components/ui/particle-agent'

type SlotKey = 'nav' | 'wordmark' | 'portrait' | 'left-col' | 'right-col'
type MotionOptionId = 'idle' | 'thinking' | 'voice' | 'reveal'

interface RectBox {
  left: number
  top: number
  width: number
  height: number
}

interface CollaboratorConfig {
  id: 'immszkyy' | 'nadia' | 'dika' | 'rafa' | 'klien'
  name: string
  role: string
  color: string
  pointerClass: string
  bodyClass: string
  mobileHidden?: boolean
}

const COLLABORATORS: CollaboratorConfig[] = [
  {
    id: 'nadia',
    name: '@nadia.ui',
    role: 'Type',
    color: '#ffffff',
    pointerClass: 'text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.3)]',
    bodyClass:
      'bg-[#0a0a0c]/95 text-white border border-white/35 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  {
    id: 'immszkyy',
    name: '@immszkyy',
    role: 'Lead',
    color: '#f5f5f5',
    pointerClass: 'text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.35)]',
    bodyClass:
      'bg-white text-[#0a0a0c] border border-white/80 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  {
    id: 'dika',
    name: '@dika.fx',
    role: 'Motion',
    color: '#e5e5e5',
    pointerClass: 'text-neutral-200 drop-shadow-[0_2px_8px_rgba(255,255,255,0.25)]',
    bodyClass:
      'bg-[#111114]/95 text-neutral-100 border border-white/30 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  {
    id: 'rafa',
    name: '@rafa.art',
    role: 'Zoom',
    color: '#d4d4d4',
    pointerClass: 'text-neutral-300 drop-shadow-[0_2px_8px_rgba(255,255,255,0.22)]',
    bodyClass:
      'bg-[#121215]/95 text-neutral-100 border border-white/28 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
    mobileHidden: true,
  },
  {
    id: 'klien',
    name: '@klien.id',
    role: 'Review',
    color: '#e5e5e5',
    pointerClass: 'text-neutral-200 drop-shadow-[0_2px_8px_rgba(255,255,255,0.25)]',
    bodyClass:
      'bg-[#0e0e11]/95 text-neutral-100 border border-white/30 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
    mobileHidden: true,
  },
]

const MOTION_OPTIONS: Array<{ id: MotionOptionId; label: string; hint: string }> = [
  { id: 'idle', label: 'Idle', hint: 'Track cursor' },
  { id: 'thinking', label: 'Thinking', hint: 'Orbital band' },
  { id: 'voice', label: 'Voice', hint: 'Sound wave' },
  { id: 'reveal', label: 'Morph Subjek', hint: 'Render foto' },
]

/**
 * Each waypoint has a smooth glide phase (t0 -> arrive) and an intentional
 * dwell/hover phase (arrive -> holdUntil) so cursors NEVER feel like they are
 * randomly rushing past targets.
 */
interface Waypoint {
  t0: number
  arrive: number
  holdUntil: number
  x: number
  y: number
  /** Arc offset perpendicular to the movement for natural human wrist curves */
  arc?: number
  message: string
  clickAt?: number
  /** Optional text typed smoothly while dwelling at this waypoint */
  typeText?: string
}

/** Quintic smootherstep: zero velocity AND zero acceleration at both ends */
function smootherstep(t: number): number {
  const c = Math.max(0, Math.min(1, t))
  return c * c * c * (c * (c * 6 - 15) + 10)
}

function evalWaypoints(elapsed: number, pts: Waypoint[], exitStart: number, exitEnd: number) {
  if (!pts.length) {
    return { x: -160, y: -160, opacity: 0, scale: 1, message: '', clicking: false, key: -1 }
  }

  const first = pts[0]
  if (elapsed < first.t0) {
    return {
      x: first.x,
      y: first.y,
      opacity: 0,
      scale: 0.92,
      message: first.message,
      clicking: false,
      key: -1,
    }
  }

  let prev = first
  let cur = first
  for (let i = 1; i < pts.length; i++) {
    prev = pts[i - 1]
    cur = pts[i]
    if (elapsed <= cur.holdUntil) break
  }

  let x = cur.x
  let y = cur.y
  let progress = 1
  if (elapsed < cur.arrive && cur.arrive > cur.t0) {
    const u = smootherstep((elapsed - cur.t0) / (cur.arrive - cur.t0))
    const dx = cur.x - prev.x
    const dy = cur.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const arc = (cur.arc ?? 0) * Math.sin(u * Math.PI)
    x = prev.x + dx * u + nx * arc
    y = prev.y + dy * u + ny * arc
    progress = u
  }

  const enterAlpha = smootherstep((elapsed - first.t0) / 360)
  const exitAlpha =
    elapsed > exitStart ? 1 - smootherstep((elapsed - exitStart) / Math.max(1, exitEnd - exitStart)) : 1
  const opacity = enterAlpha * exitAlpha

  const clicking =
    cur.clickAt !== undefined && elapsed >= cur.clickAt && elapsed <= cur.clickAt + 190

  // Smooth springy press curve instead of harsh instant scale toggle
  let scale = 1
  if (cur.clickAt !== undefined && elapsed >= cur.clickAt && elapsed <= cur.clickAt + 240) {
    const p = (elapsed - cur.clickAt) / 240
    scale = 1 - 0.13 * Math.sin(p * Math.PI)
  }

  let message = cur.message
  if (cur.typeText && elapsed >= cur.arrive - 80) {
    const span = Math.max(220, cur.holdUntil - cur.arrive - 120)
    const tp = Math.max(0, Math.min(1, (elapsed - (cur.arrive - 40)) / span))
    const chars = Math.max(1, Math.round(tp * cur.typeText.length))
    const caret = Math.floor(elapsed / 250) % 2 === 0 ? '|' : ' '
    message = `${cur.typeText.slice(0, chars)}${chars < cur.typeText.length ? caret : ''}`
  }

  // Only show arrival message nicely once close to target
  if (!cur.typeText && progress < 0.15 && prev.message && cur !== first) {
    message = prev.message
  }

  return { x, y, opacity, scale, message, clicking, key: cur.t0 }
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
  dims,
}: {
  rect: RectBox
  color: string
  label: string
  dims?: string
}) {
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.006 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute rounded-[14px]"
      style={{
        left: rect.left - 6,
        top: rect.top - 6,
        width: rect.width + 12,
        height: rect.height + 12,
        border: `1.25px solid ${color}`,
        boxShadow: `0 0 0 1px rgba(0,0,0,0.4), inset 0 0 32px ${color}12`,
      }}
    >
      {[
        '-top-[4px] -left-[4px]',
        '-top-[4px] -right-[4px]',
        '-bottom-[4px] -left-[4px]',
        '-bottom-[4px] -right-[4px]',
      ].map((pos) => (
        <span
          key={pos}
          aria-hidden="true"
          className={`absolute ${pos} h-[7px] w-[7px] rounded-[1.5px] bg-[#101013]`}
          style={{ border: `1.5px solid ${color}` }}
        />
      ))}
      <span
        className="absolute -top-5 left-1.5 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-[0.03em] text-[#0b0b0e] whitespace-nowrap"
        style={{ backgroundColor: color }}
      >
        {label}
      </span>
      {dims && (
        <span className="absolute -bottom-5 right-1 rounded bg-[#0c0c10]/88 px-1.5 py-0.5 font-mono text-[9px] text-white/75 border border-white/10 whitespace-nowrap">
          {dims}
        </span>
      )}
    </m.div>
  )
}

export interface LiveCursorPageBuilderProps {
  active: boolean
  containerRef: React.RefObject<HTMLElement | null>
  onStageChange: (stage: number) => void
  onParticleStateChange?: (state: ParticleAgentState) => void
  onZoomChange?: (zoom: number) => void
  onSubjectReveal?: () => void
  onComplete?: () => void
}

const TOTAL_DURATION = 8600
const REAL_DURATION = 3200
const TIME_SCALE = TOTAL_DURATION / REAL_DURATION
const TIMELINE_ACTS = [
  { at: 0, label: '01 · Pasang Navbar' },
  { at: 1050, label: '02 · Judul & Ketik Copy' },
  { at: 2250, label: '03 · Posisikan Partikel' },
  { at: 3550, label: '04 · Motion & Zoom Cek' },
  { at: 5500, label: '05 · Review & Morph Subjek' },
]

/**
 * Studio-grade, buttery-smooth collaborative live-cursor choreography:
 * - Quintic smootherstep glides + exponential low-pass damping + subtle tilt by velocity
 * - Zero React re-renders per frame (direct DOM ref transforms & text updates)
 * - Every cursor has an unmistakable real action on screen (no random fly-bys)
 */
export function LiveCursorPageBuilder({
  active,
  containerRef,
  onStageChange,
  onParticleStateChange,
  onZoomChange,
  onSubjectReveal,
  onComplete,
}: LiveCursorPageBuilderProps) {
  const prefersReduced = useReducedMotion()
  const [done, setDone] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [panelVisible, setPanelVisible] = useState(false)
  const [panelPos, setPanelPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 })
  const [selectedMotion, setSelectedMotion] = useState<MotionOptionId>('idle')
  const [smoothSnapOn, setSmoothSnapOn] = useState(false)
  const [guidesVisible, setGuidesVisible] = useState(false)
  const [portraitCenterX, setPortraitCenterX] = useState(500)
  const [zoomActive, setZoomActive] = useState(false)
  const [zoomFrameRect, setZoomFrameRect] = useState<RectBox | null>(null)
  const [zoomLocked, setZoomLocked] = useState(false)
  const [typingCardVisible, setTypingCardVisible] = useState(false)
  const [typingCardPos, setTypingCardPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 })
  const [commentVisible, setCommentVisible] = useState(false)
  const [commentPos, setCommentPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 })
  const [commentApproved, setCommentApproved] = useState(false)
  const [activeMarquees, setActiveMarquees] = useState<
    Array<{ key: SlotKey; rect: RectBox; color: string; label: string; dims?: string }>
  >([])
  const [ripples, setRipples] = useState<
    Array<{ id: string; x: number; y: number; color: string }>
  >([])

  // Direct DOM refs updated inside rAF (zero per-frame React re-renders!)
  const cursorElsRef = useRef<Record<string, HTMLDivElement | null>>({})
  const cursorMsgElsRef = useRef<Record<string, HTMLSpanElement | null>>({})
  const lastMsgRef = useRef<Record<string, string>>({})
  const smoothedPosRef = useRef<Record<string, { x: number; y: number; init: boolean }>>({})
  const zoomBadgeElRef = useRef<HTMLSpanElement | null>(null)
  const zoomReticleElRef = useRef<HTMLDivElement | null>(null)
  const zoomHandleElRef = useRef<HTMLSpanElement | null>(null)
  const typingTextElRef = useRef<HTMLSpanElement | null>(null)
  const commentTextElRef = useRef<HTMLSpanElement | null>(null)
  const actLabelElRef = useRef<HTMLSpanElement | null>(null)
  const actBarElRef = useRef<HTMLDivElement | null>(null)

  const stageSentRef = useRef(0)
  const finishedRef = useRef(false)
  const revealedRef = useRef(false)
  const marqueeSigRef = useRef('')
  const firedRipplesRef = useRef<Set<string>>(new Set())
  const firedEventsRef = useRef<Set<string>>(new Set())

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
    onZoomChange?.(1)
    if (!revealedRef.current) {
      revealedRef.current = true
      onSubjectReveal?.()
    }
    setActiveMarquees([])
    setPanelVisible(false)
    setZoomActive(false)
    setTypingCardVisible(false)
    setCommentVisible(false)
    setGuidesVisible(false)
    setDone(true)
    onComplete?.()
  }, [emitStage, onZoomChange, onSubjectReveal, onComplete])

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

    const cw = container.clientWidth || window.innerWidth
    const ch = container.clientHeight || window.innerHeight
    const clampX = (val: number, pad = mobile ? 150 : 196) => Math.max(14, Math.min(cw - pad, val))
    const clampY = (val: number, pad = 68) => Math.max(18, Math.min(ch - pad, val))

    const rects = measureSlotRects(container)

    const navR = rects.nav ?? { left: cw * 0.06, top: 20, width: cw * 0.88, height: 62 }
    const wordR = rects.wordmark ?? { left: cw * 0.08, top: 108, width: cw * 0.84, height: mobile ? 96 : 190 }
    const portR = rects.portrait ?? { left: cw * 0.34, top: mobile ? 190 : 170, width: cw * 0.32, height: mobile ? 360 : 580 }
    const leftR = rects['left-col'] ?? { left: cw * 0.05, top: ch * 0.45, width: 320, height: 340 }
    const rightR = rects['right-col'] ?? { left: cw * 0.72, top: ch * 0.56, width: 310, height: 290 }

    setPortraitCenterX(Math.round(portR.left + portR.width * 0.52))

    // Exact fixed dimensions of Motion Preset inspector panel (w = 216px)
    // Extra horizontal clearance so @rafa.art can pull the bottom-right zoom handle cleanly
    const panelW = 216
    const panelPosCalc = mobile
      ? {
          left: Math.max(12, Math.min(cw - panelW - 12, cw / 2 - panelW / 2)),
          top: Math.max(150, Math.min(ch - 252, portR.top + portR.height - 130)),
        }
      : {
          left: Math.max(20, Math.min(cw - panelW - 20, portR.left + portR.width + 66)),
          top: Math.max(110, Math.min(ch - 265, portR.top + portR.height * 0.14)),
        }
    setPanelPos(panelPosCalc)

    // Dead-center coordinates matching fixed button layout inside Motion Preset panel
    const optCenter = (idx: number): [number, number] => [
      panelPosCalc.left + panelW * 0.5,
      panelPosCalc.top + 57 + idx * 34,
    ]
    const toggleKnobPt: [number, number] = [panelPosCalc.left + 178, panelPosCalc.top + 203]

    const idlePt = optCenter(0)
    const thinkPt = optCenter(1)
    const voicePt = optCenter(2)
    const revealPt = optCenter(3)

    // Floating live-typing composer card positioned directly over the headline area
    const typePosCalc = mobile
      ? {
          left: Math.max(14, Math.min(cw - 244, leftR.left)),
          top: Math.max(120, Math.min(ch - 140, leftR.top + 12)),
        }
      : {
          left: Math.max(24, leftR.left),
          top: Math.max(180, leftR.top + 28),
        }
    setTypingCardPos(typePosCalc)

    // Floating Figma-style review comment pin positioned directly above the Studio Brief
    const commentPosCalc = {
      left: Math.max(20, Math.min(cw - 246, rightR.left + 12)),
      top: Math.max(120, rightR.top - 102),
    }
    setCommentPos(commentPosCalc)

    const baseZoomRect: RectBox = {
      left: portR.left + portR.width * 0.04,
      top: portR.top + portR.height * 0.06,
      width: portR.width * 0.92,
      height: portR.height * 0.76,
    }
    setZoomFrameRect(baseZoomRect)

    // Bottom-right corner of the zoom reticle (the handle @rafa.art grabs & drags)
    const zoomRestHandleX = baseZoomRect.left + baseZoomRect.width
    const zoomRestHandleY = baseZoomRect.top + baseZoomRect.height

    // Crystal-clear, unhurried, human-paced waypoints with real dwell pauses!
    const tracks: Record<
      CollaboratorConfig['id'],
      { pts: Waypoint[]; exitStart: number; exitEnd: number }
    > = {
      // ACT 1 + ACT 2: Places Navbar, then visibly types the real hero headline
      nadia: {
        exitStart: 7550,
        exitEnd: 8250,
        pts: [
          {
            t0: 0,
            arrive: 0,
            holdUntil: 0,
            x: -36,
            y: 78,
            message: 'Siap susun layout',
          },
          {
            t0: 120,
            arrive: 780,
            holdUntil: 1280,
            x: clampX(navR.left + navR.width * 0.28),
            y: clampY(navR.top + navR.height * 0.56),
            arc: -24,
            message: 'Pasang Navbar · 64px',
            clickAt: 860,
          },
          {
            t0: 1280,
            arrive: 2050,
            holdUntil: 3650,
            x: clampX(typePosCalc.left + 128, mobile ? 140 : 210),
            y: clampY(typePosCalc.top + 56),
            arc: -36,
            message: 'Mengetik headline…',
            clickAt: 2080,
            typeText: 'Desain visual modern',
          },
          {
            t0: 3650,
            arrive: 4350,
            holdUntil: 7550,
            x: clampX(leftR.left + 90),
            y: clampY(leftR.top + (mobile ? 110 : 155)),
            arc: 18,
            message: 'Copy & hierarki rapi ✓',
          },
          {
            t0: 7550,
            arrive: 8250,
            holdUntil: 8600,
            x: -110,
            y: ch * 0.72,
            arc: 22,
            message: 'Selesai!',
          },
        ],
      },

      // ACT 2 + ACT 3 + FINAL: Drops Wordmark, aligns Particle Bust, drops Real Subject
      immszkyy: {
        exitStart: 7650,
        exitEnd: 8350,
        pts: [
          {
            t0: 420,
            arrive: 420,
            holdUntil: 420,
            x: cw + 40,
            y: 126,
            message: 'Masuk…',
          },
          {
            t0: 500,
            arrive: 1180,
            holdUntil: 1880,
            x: clampX(wordR.left + wordR.width * 0.46),
            y: clampY(wordR.top + wordR.height * 0.56),
            arc: -28,
            message: 'Drop IMMSZKYY · Poppins 800',
            clickAt: 1280,
          },
          {
            t0: 1880,
            arrive: 2580,
            holdUntil: 3600,
            x: clampX(portR.left + portR.width * 0.3),
            y: clampY(portR.top + portR.height * 0.24),
            arc: 28,
            message: 'Posisikan partikel di tengah',
            clickAt: 2660,
          },
          {
            t0: 3600,
            arrive: 4400,
            holdUntil: 6350,
            x: clampX(portR.left + portR.width * 0.16),
            y: clampY(portR.top + portR.height * 0.46),
            arc: -18,
            message: 'Crown 13% · Center 52%',
          },
          {
            t0: 6350,
            arrive: 6900,
            holdUntil: 7650,
            x: clampX(portR.left + portR.width * 0.42),
            y: clampY(portR.top + portR.height * 0.3),
            arc: 24,
            message: 'Render subjek asli ✓',
            clickAt: 6960,
          },
          {
            t0: 7650,
            arrive: 8350,
            holdUntil: 8600,
            x: cw + 120,
            y: 64,
            arc: -24,
            message: 'Live!',
          },
        ],
      },

      // ACT 4: Opens Motion Preset Inspector, clicks Thinking -> Voice -> Toggle -> Morph Subjek
      dika: {
        exitStart: 7500,
        exitEnd: 8220,
        pts: [
          {
            t0: 2700,
            arrive: 2700,
            holdUntil: 2700,
            x: cw + 40,
            y: panelPosCalc.top + 30,
            message: 'Buka Motion Preset',
          },
          {
            t0: 2780,
            arrive: 3420,
            holdUntil: 3820,
            x: idlePt[0],
            y: idlePt[1],
            arc: -16,
            message: 'Cek mode Idle',
            clickAt: 3500,
          },
          {
            t0: 3820,
            arrive: 4220,
            holdUntil: 4720,
            x: thinkPt[0],
            y: thinkPt[1],
            arc: 10,
            message: 'Pilih: Thinking',
            clickAt: 4290,
          },
          {
            t0: 4720,
            arrive: 5100,
            holdUntil: 5560,
            x: voicePt[0],
            y: voicePt[1],
            arc: 10,
            message: 'Pilih: Voice Wave',
            clickAt: 5160,
          },
          {
            t0: 5560,
            arrive: 5980,
            holdUntil: 6340,
            x: toggleKnobPt[0],
            y: toggleKnobPt[1],
            arc: 12,
            message: 'Aktifkan Smooth Ease',
            clickAt: 6040,
          },
          {
            t0: 6340,
            arrive: 6760,
            holdUntil: 7500,
            x: revealPt[0],
            y: revealPt[1],
            arc: -14,
            message: 'Klik Morph Subjek!',
            clickAt: 6820,
          },
          {
            t0: 7500,
            arrive: 8220,
            holdUntil: 8600,
            x: cw + 120,
            y: ch * 0.56,
            arc: 22,
            message: 'Smooth ✓',
          },
        ],
      },

      // ACT 4: Precision Drag-to-Zoom Inspector (cursor physically grabs & pulls bottom-right handle)
      rafa: {
        exitStart: 7450,
        exitEnd: 8180,
        pts: [
          {
            t0: 2950,
            arrive: 2950,
            holdUntil: 2950,
            x: cw * 0.48,
            y: ch + 40,
            message: 'Siap atur skala',
          },
          {
            t0: 3050,
            arrive: 3740,
            holdUntil: 4650,
            x: zoomRestHandleX,
            y: zoomRestHandleY,
            arc: 22,
            message: 'Tarik sudut · Zoom in',
            clickAt: 3820,
          },
          {
            t0: 4650,
            arrive: 5150,
            holdUntil: 5580,
            x: zoomRestHandleX,
            y: zoomRestHandleY,
            arc: 0,
            message: 'Tahan 122% · cek proporsi',
          },
          {
            t0: 5580,
            arrive: 6280,
            holdUntil: 7450,
            x: zoomRestHandleX,
            y: zoomRestHandleY,
            arc: 0,
            message: 'Kembalikan 100% · Locked ✓',
            clickAt: 6280,
          },
          {
            t0: 7450,
            arrive: 8180,
            holdUntil: 8600,
            x: cw * 0.64,
            y: ch + 90,
            arc: -22,
            message: 'Pas!',
          },
        ],
      },

      // ACT 5: Adds real Figma-style comment pin, types feedback, clicks Approve
      klien: {
        exitStart: 7600,
        exitEnd: 8300,
        pts: [
          {
            t0: 4650,
            arrive: 4650,
            holdUntil: 4650,
            x: cw + 40,
            y: commentPosCalc.top + 48,
            message: 'Review hasil…',
          },
          {
            t0: 4720,
            arrive: 5400,
            holdUntil: 6600,
            x: clampX(commentPosCalc.left + 110),
            y: clampY(commentPosCalc.top + 54),
            arc: -20,
            message: '',
            clickAt: 5460,
            typeText: 'Keren! Lanjut render subjek.',
          },
          {
            t0: 6600,
            arrive: 6960,
            holdUntil: 7600,
            x: clampX(commentPosCalc.left + 186),
            y: clampY(commentPosCalc.top + 78),
            arc: 8,
            message: 'Approved ✓',
            clickAt: 7010,
          },
          {
            t0: 7600,
            arrive: 8300,
            holdUntil: 8600,
            x: cw + 120,
            y: ch * 0.78,
            arc: 16,
            message: 'Publish!',
          },
        ],
      },
    }

    smoothedPosRef.current = {}
    const startTime = performance.now()
    let lastNow = startTime
    let rafId = 0

    let localPanel = false
    let localGuides = false
    let localZoom = false
    let localTyping = false
    let localComment = false
    let lastActIdx = -1

    const onUserScroll = () => {
      if (window.scrollY > 48) finishImmediately()
    }
    window.addEventListener('scroll', onUserScroll, { passive: true })

    const once = (key: string, fn: () => void) => {
      if (firedEventsRef.current.has(key)) return
      firedEventsRef.current.add(key)
      fn()
    }

    const tick = (now: number) => {
      if (finishedRef.current) return
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now
      const realElapsed = now - startTime
      const elapsed = realElapsed * TIME_SCALE

      // Update tiny progress bar & active step label directly via DOM (zero React re-renders)
      if (actBarElRef.current) {
        const pct = Math.min(1, elapsed / TOTAL_DURATION)
        actBarElRef.current.style.transform = `scaleX(${pct})`
      }
      if (actLabelElRef.current) {
        let actIdx = 0
        for (let i = 0; i < TIMELINE_ACTS.length; i++) {
          if (elapsed >= TIMELINE_ACTS[i].at) actIdx = i
        }
        if (actIdx !== lastActIdx) {
          lastActIdx = actIdx
          actLabelElRef.current.textContent = TIMELINE_ACTS[actIdx].label
        }
      }

      // Real DOM section builds synchronized to cursor clicks
      if (elapsed >= 860) emitStage(1) // Navbar snaps in right as @nadia.ui clicks
      if (elapsed >= 1280) emitStage(2) // IMMSZKYY wordmark rises right as @immszkyy clicks
      if (elapsed >= 2560) emitStage(3) // ParticleAgent bust enters & assembles FIRST
      if (elapsed >= 3420) emitStage(4) // Left folio & right brief settle cleanly

      // Blueprint center/alignment guides while positioning particle bust
      const wantGuides = elapsed >= 2100 && elapsed <= 6380
      if (wantGuides !== localGuides) {
        localGuides = wantGuides
        setGuidesVisible(wantGuides)
      }

      // Live typing composer box over left headline
      const wantTyping = elapsed >= 1980 && elapsed <= 3720
      if (wantTyping !== localTyping) {
        localTyping = wantTyping
        setTypingCardVisible(wantTyping)
      }
      if (localTyping && typingTextElRef.current) {
        const full = 'Desain visual modern & kreatif untuk brand Anda.'
        const tp = Math.max(0, Math.min(1, (elapsed - 2080) / 1450))
        const chars = Math.max(1, Math.round(tp * full.length))
        const caret = Math.floor(realElapsed / 220) % 2 === 0 ? '|' : ''
        typingTextElRef.current.textContent = `${full.slice(0, chars)}${chars < full.length ? caret : ''}`
      }

      // Floating Motion Preset inspector beside the particle bust
      const wantPanel = elapsed >= 2950 && elapsed <= 7250
      if (wantPanel !== localPanel) {
        localPanel = wantPanel
        setPanelVisible(wantPanel)
      }

      // Discrete option clicks inside Motion Preset panel
      if (elapsed >= 4290) {
        once('motion-thinking', () => {
          setSelectedMotion('thinking')
          onParticleStateChange?.('thinking')
        })
      }
      if (elapsed >= 5160) {
        once('motion-voice', () => {
          setSelectedMotion('voice')
          onParticleStateChange?.('voice')
        })
      }
      if (elapsed >= 6040) {
        once('motion-snap', () => {
          setSmoothSnapOn(true)
        })
      }
      if (elapsed >= 6820) {
        once('motion-reveal', () => {
          setSelectedMotion('reveal')
          onParticleStateChange?.('idle')
          if (!revealedRef.current) {
            revealedRef.current = true
            onSubjectReveal?.()
          }
        })
      }

      // Floating Figma-style review comment pin over Studio Brief
      const wantComment = !mobile && elapsed >= 5220 && elapsed <= 7520
      if (wantComment !== localComment) {
        localComment = wantComment
        setCommentVisible(wantComment)
      }
      if (localComment && commentTextElRef.current) {
        const full = 'Keren! Lanjut render subjek asli.'
        const tp = Math.max(0, Math.min(1, (elapsed - 5480) / 1020))
        const chars = Math.max(1, Math.round(tp * full.length))
        const caret = Math.floor(realElapsed / 220) % 2 === 0 ? '|' : ''
        commentTextElRef.current.textContent = `${full.slice(0, chars)}${chars < full.length ? caret : ''}`
      }
      if (elapsed >= 7010) {
        once('comment-approve', () => setCommentApproved(true))
      }

      // Smooth GPU Drag-to-Zoom by @rafa.art (cursor tip literally pulls the bottom-right corner handle!)
      let zoomVal = 1
      const wantZoom = !mobile && elapsed >= 3420 && elapsed <= 6500
      if (wantZoom !== localZoom) {
        localZoom = wantZoom
        setZoomActive(wantZoom)
      }
      const isDraggingZoom = !mobile && elapsed >= 3820 && elapsed <= 6260
      if (isDraggingZoom) {
        if (elapsed < 4620) {
          zoomVal = 1 + 0.22 * smootherstep((elapsed - 3820) / 800)
        } else if (elapsed < 5580) {
          zoomVal = 1.22
        } else {
          zoomVal = 1.22 - 0.22 * smootherstep((elapsed - 5580) / 680)
        }
      }
      if (elapsed >= 6280) {
        once('zoom-lock', () => setZoomLocked(true))
      }
      onZoomChange?.(zoomVal)

      const dw = baseZoomRect.width * (zoomVal - 1)
      const dh = baseZoomRect.height * (zoomVal - 1)
      const draggedHandleX = baseZoomRect.left + baseZoomRect.width + dw * 0.5
      const draggedHandleY = baseZoomRect.top + baseZoomRect.height + dh * 0.5

      if (zoomReticleElRef.current) {
        zoomReticleElRef.current.style.left = `${baseZoomRect.left - dw * 0.5}px`
        zoomReticleElRef.current.style.top = `${baseZoomRect.top - dh * 0.5}px`
        zoomReticleElRef.current.style.width = `${baseZoomRect.width + dw}px`
        zoomReticleElRef.current.style.height = `${baseZoomRect.height + dh}px`
      }
      if (zoomHandleElRef.current) {
        zoomHandleElRef.current.style.backgroundColor = isDraggingZoom ? '#ffffff' : '#0b0b0e'
        zoomHandleElRef.current.style.transform = isDraggingZoom ? 'scale(1.35)' : 'scale(1)'
        zoomHandleElRef.current.style.boxShadow = isDraggingZoom
          ? '0 0 12px rgba(255, 255, 255, 0.7)'
          : 'none'
      }
      if (zoomBadgeElRef.current) {
        zoomBadgeElRef.current.textContent = `${Math.round(zoomVal * 100)}%`
      }

      // Active Selection Marquees (only update React state when set changes!)
      const nextMarquees: Array<{
        key: SlotKey
        rect: RectBox
        color: string
        label: string
        dims?: string
      }> = []
      if (elapsed >= 740 && elapsed <= 1560 && rects.nav) {
        nextMarquees.push({
          key: 'nav',
          rect: rects.nav,
          color: '#e5e5e5',
          label: 'Navbar',
          dims: `${Math.round(rects.nav.width)} × ${Math.round(rects.nav.height)}`,
        })
      }
      if (elapsed >= 1180 && elapsed <= 2280 && rects.wordmark) {
        nextMarquees.push({
          key: 'wordmark',
          rect: rects.wordmark,
          color: '#ffffff',
          label: 'Display · IMMSZKYY',
          dims: 'Poppins 800',
        })
      }
      if (elapsed >= 2380 && elapsed <= 3780 && rects.portrait) {
        nextMarquees.push({
          key: 'portrait',
          rect: rects.portrait,
          color: '#d4d4d4',
          label: 'Particle Bust · Pre-Subject',
          dims: '34K WebGL',
        })
      }
      if (elapsed >= 1980 && elapsed <= 3520 && rects['left-col']) {
        nextMarquees.push({
          key: 'left-col',
          rect: rects['left-col'],
          color: '#e5e5e5',
          label: 'Copy · Live Typing',
        })
      }
      if (!mobile && elapsed >= 5180 && elapsed <= 7250 && rects['right-col']) {
        nextMarquees.push({
          key: 'right-col',
          rect: rects['right-col'],
          color: '#ffffff',
          label: 'Studio Brief · Review',
        })
      }
      const nextSig = nextMarquees.map((item) => item.key).join('|')
      if (nextSig !== marqueeSigRef.current) {
        marqueeSigRef.current = nextSig
        setActiveMarquees(nextMarquees)
      }

      // Tighter exponential damping matched to the brisk ~3.2s intro pace
      const damp = 1 - Math.exp(-32 * dt)
      const newRipples: Array<{ id: string; x: number; y: number; color: string }> = []

      for (const collab of COLLABORATORS) {
        if (mobile && collab.mobileHidden) continue
        const track = tracks[collab.id]
        const target = evalWaypoints(elapsed, track.pts, track.exitStart, track.exitEnd)
        const el = cursorElsRef.current[collab.id]
        if (!el) continue

        let targetX = target.x
        let targetY = target.y
        let targetScale = target.scale
        let curDamp = damp

        // Glue @rafa.art's arrow tip pixel-perfectly onto the bottom-right resize handle while pulling/pushing
        if (collab.id === 'rafa' && isDraggingZoom) {
          targetX = draggedHandleX
          targetY = draggedHandleY
          targetScale = 0.9
          curDamp = 1 - Math.exp(-56 * dt)
        }

        let st = smoothedPosRef.current[collab.id]
        if (!st || !st.init) {
          st = { x: targetX, y: targetY, init: true }
          smoothedPosRef.current[collab.id] = st
        }
        const prevX = st.x
        st.x += (targetX - st.x) * curDamp
        st.y += (targetY - st.y) * curDamp
        const vx = (st.x - prevX) / dt
        const tilt = collab.id === 'rafa' && isDraggingZoom ? 0 : Math.max(-7, Math.min(7, vx * 0.012))

        el.style.transform = `translate3d(${st.x}px, ${st.y}px, 0) scale(${targetScale}) rotate(${tilt}deg)`
        el.style.opacity = target.opacity <= 0.008 ? '0' : String(target.opacity)

        const msgEl = cursorMsgElsRef.current[collab.id]
        if (msgEl && lastMsgRef.current[collab.id] !== target.message) {
          lastMsgRef.current[collab.id] = target.message
          msgEl.textContent = target.message
        }

        if (target.clicking && target.key >= 0) {
          const segKey = `${collab.id}-${target.key}`
          if (!firedRipplesRef.current.has(segKey)) {
            firedRipplesRef.current.add(segKey)
            newRipples.push({ id: segKey, x: st.x, y: st.y, color: collab.color })
          }
        }
      }

      if (newRipples.length) {
        setRipples((prev) => [...prev.slice(-4), ...newRipples])
      }

      if (elapsed >= TOTAL_DURATION) {
        finishImmediately()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onUserScroll)
      onZoomChange?.(1)
    }
  }, [
    active,
    containerRef,
    emitStage,
    finishImmediately,
    onParticleStateChange,
    onSubjectReveal,
    onZoomChange,
    prefersReduced,
  ])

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
        {/* Subtle vertical alignment guide line locked to the particle bust center */}
        <AnimatePresence>
          {guidesVisible && (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-white/25"
              style={{ left: portraitCenterX }}
            >
              <span className="absolute top-[118px] left-2 rounded bg-[#0c0c0f]/90 px-1.5 py-0.5 font-mono text-[9px] text-white/80 border border-white/20 whitespace-nowrap">
                axis 52%
              </span>
            </m.div>
          )}
        </AnimatePresence>

        {/* Selection Marquees locked to real hero slots */}
        <AnimatePresence>
          {activeMarquees.map((mq) => (
            <SelectionMarquee
              key={mq.key}
              rect={mq.rect}
              color={mq.color}
              label={mq.label}
              dims={mq.dims}
            />
          ))}
        </AnimatePresence>

        {/* Live typing composer box over left headline (@nadia.ui) */}
        <AnimatePresence>
          {typingCardVisible && (
            <m.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: typingCardPos.left, top: typingCardPos.top }}
              className="pointer-events-none absolute w-[238px] rounded-xl border border-white/30 bg-[#0b0b0e]/92 p-2.5 text-white shadow-[0_18px_42px_rgba(0,0,0,0.58)] backdrop-blur-xl"
            >
              <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-white/70">
                <span className="inline-flex items-center gap-1">
                  <Type className="h-3 w-3" />
                  Live Typing
                </span>
                <span>H2 · Bold</span>
              </div>
              <p className="min-h-[34px] text-[12px] font-medium leading-[1.4] text-white/95">
                <span ref={typingTextElRef} />
              </p>
            </m.div>
          )}
        </AnimatePresence>

        {/* Drag-to-Zoom Reticle with live corner handles (@rafa.art pulls bottom-right corner) */}
        <AnimatePresence>
          {zoomActive && zoomFrameRect && (
            <m.div
              ref={zoomReticleElRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-none absolute rounded-xl border border-dashed border-white/45"
              style={{
                left: zoomFrameRect.left,
                top: zoomFrameRect.top,
                width: zoomFrameRect.width,
                height: zoomFrameRect.height,
                boxShadow: 'inset 0 0 32px rgba(255, 255, 255, 0.05)',
              }}
            >
              {/* Static corner resize handles */}
              {['-top-[5px] -left-[5px]', '-top-[5px] -right-[5px]', '-bottom-[5px] -left-[5px]'].map((pos) => (
                <span
                  key={pos}
                  aria-hidden="true"
                  className={`absolute ${pos} h-[9px] w-[9px] rounded-[2px] border-[1.5px] border-white/80 bg-[#0b0b0e]`}
                />
              ))}
              {/* Active bottom-right drag handle grabbed by @rafa.art */}
              <span
                ref={zoomHandleElRef}
                aria-hidden="true"
                className="absolute -right-[6px] -bottom-[6px] h-[11px] w-[11px] rounded-[2px] border-[1.75px] border-white bg-[#0b0b0e] transition-transform duration-150"
              />
              <div className="absolute -top-6 right-1 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[#0b0b0e]/92 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-md">
                <ZoomIn className="h-3 w-3" />
                <span ref={zoomBadgeElRef}>100%</span>
                {zoomLocked && <span className="text-white/75">· Locked</span>}
              </div>
              <span className="absolute top-[13%] -left-16 hidden rounded bg-[#0b0b0e]/90 px-1.5 py-0.5 font-mono text-[8.5px] text-white/75 border border-white/20 lg:inline-block">
                crown 13%
              </span>
              <span className="absolute top-[47%] -left-14 hidden rounded bg-[#0b0b0e]/90 px-1.5 py-0.5 font-mono text-[8.5px] text-white/75 border border-white/20 lg:inline-block">
                chin 47%
              </span>
            </m.div>
          )}
        </AnimatePresence>

        {/* Precision Motion Preset Inspector (fixed row heights for exact cursor clicks by @dika.fx) */}
        <AnimatePresence>
          {panelVisible && (
            <m.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: panelPos.left, top: panelPos.top }}
              className="pointer-events-none absolute w-[216px] rounded-2xl border border-white/15 bg-[#101014]/92 p-[10px] text-white shadow-[0_24px_60px_rgba(0,0,0,0.62)] backdrop-blur-xl"
            >
              <div className="mb-[8px] flex h-[24px] items-center justify-between border-b border-white/10 pb-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-white/65">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-white/85" />
                  Motion Preset
                </span>
                <span className="rounded bg-white/12 px-1.5 py-0.5 text-[8.5px] text-white/90">
                  LIVE
                </span>
              </div>
              <div className="flex flex-col gap-[4px]">
                {MOTION_OPTIONS.map((opt) => {
                  const isActive = selectedMotion === opt.id
                  return (
                    <div
                      key={opt.id}
                      className={`flex h-[30px] items-center justify-between rounded-lg px-2.5 text-[11px] font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-white/18 text-white ring-1 ring-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                          : 'bg-white/[0.03] text-white/55'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[8.5px] text-white/45">
                        {isActive ? (
                          <Check className="h-3 w-3 text-white" />
                        ) : (
                          opt.hint
                        )}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-[8px] flex h-[26px] items-center justify-between border-t border-white/10 pt-[8px] px-1">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-white/70">
                  <SlidersHorizontal className="h-3 w-3 text-white/50" />
                  Smooth Ease
                </span>
                <span
                  className={`relative h-[16px] w-[30px] rounded-full transition-colors duration-250 ${
                    smoothSnapOn ? 'bg-white' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-[2px] h-[12px] w-[12px] rounded-full transition-transform duration-250 ${
                      smoothSnapOn ? 'translate-x-[16px] bg-[#0b0b0e]' : 'translate-x-[2px] bg-white'
                    }`}
                  />
                </span>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Figma-style Review Comment Pin (@klien.id) */}
        <AnimatePresence>
          {commentVisible && (
            <m.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: commentPos.left, top: commentPos.top }}
              className="pointer-events-none absolute w-[228px] rounded-2xl border border-white/28 bg-[#0e0e11]/92 p-2.5 text-white shadow-[0_18px_44px_rgba(0,0,0,0.58)] backdrop-blur-xl"
            >
              <div className="mb-1 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.07em] text-white/75">
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3 w-3" />
                  Comment #1
                </span>
                <span>@klien.id</span>
              </div>
              <p className="min-h-[30px] text-[11px] leading-[1.4] text-white/92">
                <span ref={commentTextElRef} />
              </p>
              <div className="mt-1.5 flex justify-end">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium transition-colors duration-250 ${
                    commentApproved
                      ? 'bg-white text-[#0b0b0e] ring-1 ring-white'
                      : 'bg-white/10 text-white/65'
                  }`}
                >
                  <Check className="h-2.5 w-2.5" />
                  {commentApproved ? 'Approved' : 'Approve'}
                </span>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Subtle Small Monochrome Click Ripples */}
        {ripples.map((rp) => (
          <m.span
            key={rp.id}
            initial={{ opacity: 0.72, scale: 0.45 }}
            animate={{ opacity: 0, scale: 1.75 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: rp.x,
              top: rp.y,
              border: `1.25px solid ${rp.color}`,
            }}
          />
        ))}

        {/* Ultra-smooth Direct-DOM Role Cursors */}
        {visibleCollaborators.map((collab) => (
          <div
            key={collab.id}
            ref={(el) => {
              cursorElsRef.current[collab.id] = el
            }}
            className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-160px, -160px, 0)',
            }}
          >
            <Cursor>
              <CursorPointer className={collab.pointerClass} />
              <CursorBody className={collab.bodyClass}>
                <div className="flex items-center gap-1.5">
                  <CursorName className="font-semibold tracking-[-0.01em]">
                    {collab.name}
                  </CursorName>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[8px] uppercase tracking-[0.05em] ${
                      collab.id === 'immszkyy'
                        ? 'bg-black/10 text-[#0a0a0c]/75'
                        : 'bg-white/12 text-white/80'
                    }`}
                  >
                    {collab.id === 'nadia' || collab.id === 'klien' ? (
                      <Type className="h-2 w-2" />
                    ) : collab.id === 'rafa' ? (
                      <ZoomIn className="h-2 w-2" />
                    ) : collab.id === 'dika' ? (
                      <Sparkles className="h-2 w-2" />
                    ) : (
                      <MousePointer2 className="h-2 w-2" />
                    )}
                    {collab.role}
                  </span>
                </div>
                <CursorMessage>
                  <span
                    ref={(el) => {
                      cursorMsgElsRef.current[collab.id] = el
                    }}
                  />
                </CursorMessage>
              </CursorBody>
            </Cursor>
          </div>
        ))}

        {/* Quiet bottom-left live timeline pill so viewers follow every detailed step */}
        <div className="pointer-events-none fixed bottom-5 left-5 z-[60] flex flex-col gap-1.5 rounded-xl border border-white/12 bg-[#101014]/86 px-3 py-2 backdrop-blur-md">
          <span
            ref={actLabelElRef}
            className="font-mono text-[10px] tracking-[0.04em] text-white/85 whitespace-nowrap"
          >
            01 · Pasang Navbar
          </span>
          <div className="h-[2px] w-[148px] overflow-hidden rounded-full bg-white/12">
            <div
              ref={actBarElRef}
              className="h-full w-full origin-left rounded-full bg-white/85 will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Quiet bottom-right skip control */}
        <button
          type="button"
          onClick={finishImmediately}
          className="pointer-events-auto fixed right-5 bottom-5 z-[60] cursor-pointer rounded-full border border-white/15 bg-[#121214]/85 px-3.5 py-1.5 font-mono text-[11px] text-white/85 backdrop-blur-md transition-colors hover:bg-white hover:text-[#111111]"
        >
          Lewati ↗
        </button>
      </div>
    </LazyMotion>
  )
}

export default LiveCursorPageBuilder
