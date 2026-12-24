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
  LayoutGrid,
  MessageSquare,
  PanelTop,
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

type SlotKey =
  | 'nav'
  | 'wordmark'
  | 'portrait'
  | 'left-col'
  | 'right-col'
  | 'mobile-subtitle'
  | 'mobile-ribbons'

type CollaboratorId =
  | 'badutmu'
  | 'penjahatmu'
  | 'pelampiasanmu'
  | 'immszkyy'
  | 'wongtulus'

type RoleIconKind = 'type' | 'layout' | 'nav' | 'zoom' | 'preset' | 'review'

interface RectBox {
  left: number
  top: number
  width: number
  height: number
}

interface CollaboratorConfig {
  id: CollaboratorId
  name: string
  role: string
  icon: RoleIconKind
  color: string
  pointerClass: string
  bodyClass: string
}

interface InspectorOption {
  id: string
  label: string
  hint: string
}

interface Waypoint {
  t0: number
  arrive: number
  holdUntil: number
  x: number
  y: number
  arc?: number
  message: string
  clickAt?: number
  typeText?: string
}

const BASE_STYLES: Record<
  CollaboratorId,
  Pick<CollaboratorConfig, 'color' | 'pointerClass' | 'bodyClass'>
> = {
  penjahatmu: {
    color: '#e5e5e5',
    pointerClass: 'text-neutral-200 drop-shadow-[0_2px_8px_rgba(255,255,255,0.28)]',
    bodyClass:
      'bg-[#121216]/95 text-neutral-100 border border-white/32 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  badutmu: {
    color: '#ffffff',
    pointerClass: 'text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.32)]',
    bodyClass:
      'bg-[#0a0a0c]/95 text-white border border-white/38 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  immszkyy: {
    color: '#f5f5f5',
    pointerClass: 'text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.36)]',
    bodyClass:
      'bg-white text-[#0a0a0c] border border-white/85 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  pelampiasanmu: {
    color: '#d4d4d4',
    pointerClass: 'text-neutral-300 drop-shadow-[0_2px_8px_rgba(255,255,255,0.24)]',
    bodyClass:
      'bg-[#141418]/95 text-neutral-100 border border-white/28 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
  wongtulus: {
    color: '#e5e5e5',
    pointerClass: 'text-neutral-200 drop-shadow-[0_2px_8px_rgba(255,255,255,0.26)]',
    bodyClass:
      'bg-[#0e0e12]/95 text-neutral-100 border border-white/30 backdrop-blur-md shadow-[0_14px_34px_rgba(0,0,0,0.58)]',
  },
}

// WINDOWS / DESKTOP (>=768px): Editorial split layout (Pill Navbar, Wordmark, Portrait, 3D Folio, Studio Brief)
const DESKTOP_COLLABORATORS: CollaboratorConfig[] = [
  { id: 'penjahatmu', name: 'penjahatmu', role: 'Navbar', icon: 'nav', ...BASE_STYLES.penjahatmu },
  { id: 'badutmu', name: 'badutmu', role: 'Ketik', icon: 'type', ...BASE_STYLES.badutmu },
  { id: 'pelampiasanmu', name: 'pelampiasanmu', role: 'Skala', icon: 'zoom', ...BASE_STYLES.pelampiasanmu },
  { id: 'wongtulus', name: 'wongtulus', role: 'Opsi', icon: 'preset', ...BASE_STYLES.wongtulus },
  { id: 'immszkyy', name: 'immszkyy', role: 'Review', icon: 'review', ...BASE_STYLES.immszkyy },
]

// MOBILE (<768px): Omnivalle-style 5-zone layout (Top Header/MENU, Wordmark, 1-line Subtitle, Big Portrait+Badut, Crossed Ribbons)
// Every cursor holds a DIFFERENT role & job than on Windows/Desktop.
const MOBILE_COLLABORATORS: CollaboratorConfig[] = [
  { id: 'badutmu', name: 'badutmu', role: 'Header', icon: 'nav', ...BASE_STYLES.badutmu },
  { id: 'wongtulus', name: 'wongtulus', role: 'Ketik', icon: 'type', ...BASE_STYLES.wongtulus },
  { id: 'penjahatmu', name: 'penjahatmu', role: 'Pita', icon: 'layout', ...BASE_STYLES.penjahatmu },
  { id: 'immszkyy', name: 'immszkyy', role: 'Skala', icon: 'zoom', ...BASE_STYLES.immszkyy },
  { id: 'pelampiasanmu', name: 'pelampiasanmu', role: 'Badut', icon: 'preset', ...BASE_STYLES.pelampiasanmu },
]

const DESKTOP_OPTIONS: InspectorOption[] = [
  { id: 'idle', label: 'Idle', hint: 'Track cursor' },
  { id: 'thinking', label: 'Thinking', hint: 'Orbital band' },
  { id: 'voice', label: 'Voice', hint: 'Sound wave' },
  { id: 'reveal', label: 'Morph Subjek', hint: 'Render foto' },
]

const MOBILE_OPTIONS: InspectorOption[] = [
  { id: 'idle', label: 'Glitch RGB', hint: 'Wordmark' },
  { id: 'thinking', label: 'Pita Silang', hint: '-2.4° / +1.7°' },
  { id: 'voice', label: 'Cek Badut', hint: 'Touch mask' },
  { id: 'reveal', label: 'Morph Subjek', hint: 'Render foto' },
]

const DESKTOP_ACTS = [
  { at: 0, label: '01 · penjahatmu · Navbar & Folio' },
  { at: 1050, label: '02 · badutmu · Ketik Headline' },
  { at: 2250, label: '03 · pelampiasanmu · Zoom 122%' },
  { at: 3550, label: '04 · wongtulus · Motion Preset' },
  { at: 5500, label: '05 · immszkyy · Review & Render' },
]

const MOBILE_ACTS = [
  { at: 0, label: '01 · badutmu · Logo & MENU =' },
  { at: 1050, label: '02 · wongtulus · Ketik Subtitle' },
  { at: 2250, label: '03 · penjahatmu · Pita Silang' },
  { at: 3550, label: '04 · immszkyy · Skala & Jarak 2cm' },
  { at: 5500, label: '05 · pelampiasanmu · Setup Badut' },
]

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
    elapsed > exitStart
      ? 1 - smootherstep((elapsed - exitStart) / Math.max(1, exitEnd - exitStart))
      : 1
  const opacity = enterAlpha * exitAlpha

  const clicking =
    cur.clickAt !== undefined && elapsed >= cur.clickAt && elapsed <= cur.clickAt + 190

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

  if (!cur.typeText && progress < 0.15 && prev.message && cur !== first) {
    message = prev.message
  }

  return { x, y, opacity, scale, message, clicking, key: cur.t0 }
}

function measureSlotRects(container: HTMLElement): Partial<Record<SlotKey, RectBox>> {
  const cRect = container.getBoundingClientRect()
  const keys: SlotKey[] = [
    'nav',
    'wordmark',
    'portrait',
    'left-col',
    'right-col',
    'mobile-subtitle',
    'mobile-ribbons',
  ]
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

  if (!out.nav) {
    const mobileHeader = document.querySelector<HTMLElement>('#tubelight-nav-root header')
    if (mobileHeader) {
      const r = mobileHeader.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        out.nav = {
          left: r.left - cRect.left,
          top: Math.max(0, r.top - cRect.top),
          width: r.width,
          height: r.height,
        }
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
const REAL_DURATION = 4400
const TIME_SCALE = TOTAL_DURATION / REAL_DURATION

/**
 * Distinct live-cursor choreography for Windows/Desktop (>=768px) vs Mobile (<768px):
 *
 * WINDOWS / DESKTOP:
 * - penjahatmu (Navbar): builds top floating pill navbar & aligns left 3D folio
 * - badutmu (Ketik): live-types the hero headline in the left split column
 * - pelampiasanmu (Skala): grabs portrait corner handle to zoom 100% -> 122% -> 100%
 * - wongtulus (Opsi): operates Motion Preset inspector (Idle/Thinking/Voice/Smooth Ease/Morph)
 * - immszkyy (Review): drops IMMSZKYY wordmark, writes Review #1 on Studio Brief, approves & renders
 *
 * MOBILE:
 * - badutmu (Header): places top-left IMMSZKYY logo stamp & top-right MENU = trigger
 * - wongtulus (Ketik): live-types single-line subtitle "BADUT YANG TAK TERANGGAP"
 * - penjahatmu (Pita): arranges tilted upper dark ribbon (-2.4°) & lower white review ribbon (+1.7°)
 * - immszkyy (Skala): drags mobile portrait handle 100% -> 114% -> 100% keeping ~2cm hair gap
 * - pelampiasanmu (Badut): operates Mobile Setup panel (Glitch/Pita/Badut/Reveal) & triggers final render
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
  const [selectedOption, setSelectedOption] = useState<string>('idle')
  const [toggleOn, setToggleOn] = useState(false)
  const [guidesVisible, setGuidesVisible] = useState(false)
  const [portraitCenterX, setPortraitCenterX] = useState(500)
  const [zoomActive, setZoomActive] = useState(false)
  const [zoomFrameRect, setZoomFrameRect] = useState<RectBox | null>(null)
  const [zoomLocked, setZoomLocked] = useState(false)
  const [typingCardVisible, setTypingCardVisible] = useState(false)
  const [typingCardPos, setTypingCardPos] = useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  })
  const [commentVisible, setCommentVisible] = useState(false)
  const [commentPos, setCommentPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 })
  const [commentApproved, setCommentApproved] = useState(false)
  const [activeMarquees, setActiveMarquees] = useState<
    Array<{ key: SlotKey; rect: RectBox; color: string; label: string; dims?: string }>
  >([])
  const [ripples, setRipples] = useState<
    Array<{ id: string; x: number; y: number; color: string }>
  >([])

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
    const clampX = (val: number, pad = mobile ? 114 : 196) =>
      Math.max(10, Math.min(cw - pad, val))
    const clampY = (val: number, pad = mobile ? 84 : 68) =>
      Math.max(16, Math.min(ch - pad, val))

    const rects = measureSlotRects(container)
    const acts = mobile ? MOBILE_ACTS : DESKTOP_ACTS
    const collaborators = mobile ? MOBILE_COLLABORATORS : DESKTOP_COLLABORATORS
    const zoomOwnerId: CollaboratorId = mobile ? 'immszkyy' : 'pelampiasanmu'

    const navR = rects.nav ?? {
      left: mobile ? 12 : cw * 0.06,
      top: mobile ? 10 : 20,
      width: mobile ? cw - 24 : cw * 0.88,
      height: mobile ? 52 : 62,
    }
    const wordR = rects.wordmark ?? {
      left: cw * 0.08,
      top: mobile ? 92 : 108,
      width: cw * 0.84,
      height: mobile ? 86 : 190,
    }
    const portR = rects.portrait ?? {
      left: mobile ? cw * 0.14 : cw * 0.34,
      top: mobile ? ch * 0.28 : 170,
      width: mobile ? cw * 0.72 : cw * 0.32,
      height: mobile ? ch * 0.52 : 580,
    }
    const leftR = rects['left-col'] ?? {
      left: cw * 0.05,
      top: ch * 0.45,
      width: 320,
      height: 340,
    }
    const rightR = rects['right-col'] ?? {
      left: cw * 0.72,
      top: ch * 0.56,
      width: 310,
      height: 290,
    }
    const mobSubR = rects['mobile-subtitle'] ?? {
      left: cw * 0.12,
      top: wordR.top + wordR.height - 20,
      width: cw * 0.76,
      height: 22,
    }
    const mobRibR = rects['mobile-ribbons'] ?? {
      left: 0,
      top: ch - 160,
      width: cw,
      height: 150,
    }

    setPortraitCenterX(Math.round(portR.left + portR.width * 0.52))

    const panelW = mobile ? 196 : 216
    const panelPosCalc = mobile
      ? {
          left: Math.max(12, Math.min(cw - panelW - 12, cw - panelW - 12)),
          top: Math.max(
            mobSubR.top + mobSubR.height + 16,
            Math.min(mobRibR.top - 232, ch * 0.36)
          ),
        }
      : {
          left: Math.max(20, Math.min(cw - panelW - 20, portR.left + portR.width + 66)),
          top: Math.max(110, Math.min(ch - 265, portR.top + portR.height * 0.14)),
        }
    setPanelPos(panelPosCalc)

    const optCenter = (idx: number): [number, number] => [
      panelPosCalc.left + panelW * 0.48,
      panelPosCalc.top + 57 + idx * 34,
    ]
    const toggleKnobPt: [number, number] = [
      panelPosCalc.left + (mobile ? 160 : 178),
      panelPosCalc.top + 203,
    ]
    const opt0 = optCenter(0)
    const opt1 = optCenter(1)
    const opt2 = optCenter(2)
    const opt3 = optCenter(3)

    const typeCardW = mobile ? 218 : 238
    const typePosCalc = mobile
      ? {
          left: Math.max(12, Math.min(cw - typeCardW - 12, (cw - typeCardW) * 0.5)),
          top: Math.max(
            navR.top + navR.height + 8,
            Math.min(ch * 0.44, mobSubR.top + mobSubR.height + 8)
          ),
        }
      : {
          left: Math.max(24, leftR.left),
          top: Math.max(180, leftR.top + 28),
        }
    setTypingCardPos(typePosCalc)

    const commentCardW = 228
    const commentPosCalc = {
      left: Math.max(20, Math.min(cw - commentCardW - 20, rightR.left + 12)),
      top: Math.max(120, rightR.top - 102),
    }
    setCommentPos(commentPosCalc)

    const baseZoomRect: RectBox = mobile
      ? {
          left: Math.max(14, portR.left + portR.width * 0.08),
          top: portR.top + portR.height * 0.08,
          width: Math.min(cw - 28, portR.width * 0.84),
          height: portR.height * 0.72,
        }
      : {
          left: portR.left + portR.width * 0.04,
          top: portR.top + portR.height * 0.06,
          width: portR.width * 0.92,
          height: portR.height * 0.76,
        }
    setZoomFrameRect(baseZoomRect)

    const zoomRestHandleX = baseZoomRect.left + baseZoomRect.width
    const zoomRestHandleY = baseZoomRect.top + baseZoomRect.height
    const zoomPeak = mobile ? 1.14 : 1.22

    // Completely separate track plans for Windows/Desktop vs Mobile
    const desktopTracks: Record<
      CollaboratorId,
      { pts: Waypoint[]; exitStart: number; exitEnd: number }
    > = {
      // penjahatmu (Desktop): Builds floating pill Navbar + aligns 3D Folio carousel
      penjahatmu: {
        exitStart: 7550,
        exitEnd: 8250,
        pts: [
          { t0: 0, arrive: 0, holdUntil: 0, x: -36, y: 64, message: 'Siap pasang Navbar' },
          {
            t0: 100,
            arrive: 780,
            holdUntil: 1320,
            x: clampX(navR.left + navR.width * 0.28),
            y: clampY(navR.top + navR.height * 0.56),
            arc: -20,
            message: 'Pasang Pill Navbar · 62px',
            clickAt: 860,
          },
          {
            t0: 1320,
            arrive: 2150,
            holdUntil: 3800,
            x: clampX(leftR.left + 125),
            y: clampY(leftR.top + leftR.height - 96),
            arc: -24,
            message: 'Susun kartu Folio 3D',
            clickAt: 2240,
          },
          {
            t0: 3800,
            arrive: 4550,
            holdUntil: 7550,
            x: clampX(leftR.left + 165),
            y: clampY(leftR.top + leftR.height - 62),
            arc: 14,
            message: 'Navbar & Folio rapi ✓',
          },
          { t0: 7550, arrive: 8250, holdUntil: 8600, x: -110, y: ch * 0.72, arc: 22, message: 'Beres!' },
        ],
      },

      // badutmu (Desktop): Live-types hero headline in the left split column
      badutmu: {
        exitStart: 7500,
        exitEnd: 8220,
        pts: [
          { t0: 260, arrive: 260, holdUntil: 260, x: -40, y: typePosCalc.top + 40, message: 'Siap ketik headline' },
          {
            t0: 420,
            arrive: 1180,
            holdUntil: 1850,
            x: clampX(leftR.left + 64),
            y: clampY(leftR.top + 34),
            arc: -18,
            message: 'Fokus kolom kiri',
            clickAt: 1260,
          },
          {
            t0: 1850,
            arrive: 2120,
            holdUntil: 3820,
            x: clampX(typePosCalc.left + typeCardW * 0.5),
            y: clampY(typePosCalc.top + 54),
            arc: -14,
            message: '',
            clickAt: 2160,
            typeText: 'Desain visual modern',
          },
          {
            t0: 3820,
            arrive: 4600,
            holdUntil: 7500,
            x: clampX(leftR.left + 58),
            y: clampY(leftR.top + 102),
            arc: 14,
            message: 'Copy desktop pas ✓',
          },
          { t0: 7500, arrive: 8220, holdUntil: 8600, x: -120, y: ch * 0.36, arc: -20, message: 'Terketik!' },
        ],
      },

      // pelampiasanmu (Desktop): Grabs portrait corner handle to zoom 100% -> 122% -> 100%
      pelampiasanmu: {
        exitStart: 7450,
        exitEnd: 8180,
        pts: [
          { t0: 2700, arrive: 2700, holdUntil: 2700, x: cw * 0.48, y: ch + 40, message: 'Siap zoom potret' },
          {
            t0: 2820,
            arrive: 3680,
            holdUntil: 4650,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 22,
            message: 'Tarik sudut · Zoom in',
            clickAt: 3820,
          },
          {
            t0: 4650,
            arrive: 5150,
            holdUntil: 5580,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 0,
            message: 'Tahan 122% · cek proporsi',
          },
          {
            t0: 5580,
            arrive: 6280,
            holdUntil: 7450,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 0,
            message: 'Kunci 100% · Locked ✓',
            clickAt: 6280,
          },
          { t0: 7450, arrive: 8180, holdUntil: 8600, x: cw * 0.64, y: ch + 90, arc: -22, message: 'Pas!' },
        ],
      },

      // wongtulus (Desktop): Opens Motion Preset inspector & toggles particle states
      wongtulus: {
        exitStart: 7520,
        exitEnd: 8240,
        pts: [
          { t0: 2680, arrive: 2680, holdUntil: 2680, x: cw + 40, y: panelPosCalc.top + 30, message: 'Buka Motion Preset' },
          { t0: 2780, arrive: 3420, holdUntil: 3820, x: opt0[0], y: opt0[1], arc: -16, message: 'Cek mode Idle', clickAt: 3500 },
          { t0: 3820, arrive: 4220, holdUntil: 4720, x: opt1[0], y: opt1[1], arc: 10, message: 'Pilih: Thinking', clickAt: 4290 },
          { t0: 4720, arrive: 5100, holdUntil: 5560, x: opt2[0], y: opt2[1], arc: 10, message: 'Pilih: Voice Wave', clickAt: 5160 },
          { t0: 5560, arrive: 5980, holdUntil: 6340, x: toggleKnobPt[0], y: toggleKnobPt[1], arc: 12, message: 'Aktifkan Smooth Ease', clickAt: 6040 },
          { t0: 6340, arrive: 6760, holdUntil: 7520, x: opt3[0], y: opt3[1], arc: -14, message: 'Klik Morph Subjek!', clickAt: 6820 },
          { t0: 7520, arrive: 8240, holdUntil: 8600, x: cw + 120, y: ch * 0.56, arc: 22, message: 'Smooth ✓' },
        ],
      },

      // immszkyy (Desktop): Places giant wordmark, reviews Studio Brief, approves & renders portrait
      immszkyy: {
        exitStart: 7650,
        exitEnd: 8350,
        pts: [
          { t0: 420, arrive: 420, holdUntil: 420, x: cw + 40, y: wordR.top + 28, message: 'Masuk…' },
          {
            t0: 500,
            arrive: 1180,
            holdUntil: 1880,
            x: clampX(wordR.left + wordR.width * 0.48),
            y: clampY(wordR.top + wordR.height * 0.46),
            arc: -24,
            message: 'Drop IMMSZKYY · Echo',
            clickAt: 1280,
          },
          {
            t0: 1880,
            arrive: 2620,
            holdUntil: 4450,
            x: clampX(portR.left + portR.width * 0.24),
            y: clampY(portR.top + portR.height * 0.26),
            arc: 24,
            message: 'Pusatkan sumbu 52%',
            clickAt: 2680,
          },
          {
            t0: 4450,
            arrive: 5280,
            holdUntil: 6350,
            x: clampX(commentPosCalc.left + commentCardW * 0.46),
            y: clampY(commentPosCalc.top + 52),
            arc: -18,
            message: '',
            clickAt: 5340,
            typeText: 'Keren! Lanjut render subjek.',
          },
          {
            t0: 6350,
            arrive: 6780,
            holdUntil: 7180,
            x: clampX(commentPosCalc.left + commentCardW - 44),
            y: clampY(commentPosCalc.top + 78),
            arc: 8,
            message: 'Approved ✓',
            clickAt: 6840,
          },
          {
            t0: 7180,
            arrive: 7460,
            holdUntil: 7650,
            x: clampX(portR.left + portR.width * 0.46),
            y: clampY(portR.top + portR.height * 0.34),
            arc: 14,
            message: 'Render subjek asli ✓',
            clickAt: 7480,
          },
          { t0: 7650, arrive: 8350, holdUntil: 8600, x: cw + 120, y: 64, arc: -24, message: 'Live!' },
        ],
      },
    }

    const mobileTracks: Record<
      CollaboratorId,
      { pts: Waypoint[]; exitStart: number; exitEnd: number }
    > = {
      // badutmu (Mobile): Places top-left IMMSZKYY logo stamp & top-right MENU = button
      badutmu: {
        exitStart: 7520,
        exitEnd: 8240,
        pts: [
          { t0: 0, arrive: 0, holdUntil: 0, x: -34, y: 26, message: 'Pasang Header' },
          {
            t0: 100,
            arrive: 780,
            holdUntil: 1400,
            x: clampX(navR.left + 64),
            y: clampY(navR.top + 28),
            arc: -12,
            message: 'Logo + IMMSZKYY',
            clickAt: 860,
          },
          {
            t0: 1400,
            arrive: 2250,
            holdUntil: 4100,
            x: clampX(navR.left + navR.width - 78),
            y: clampY(navR.top + 28),
            arc: 16,
            message: 'Atur tombol MENU =',
            clickAt: 2320,
          },
          {
            t0: 4100,
            arrive: 4700,
            holdUntil: 7520,
            x: clampX(navR.left + navR.width - 96),
            y: clampY(navR.top + 38),
            arc: 10,
            message: 'Header atas siap ✓',
          },
          { t0: 7520, arrive: 8240, holdUntil: 8600, x: -90, y: 40, arc: -14, message: 'Beres!' },
        ],
      },

      // wongtulus (Mobile): Live-types single-line subtitle "BADUT YANG TAK TERANGGAP"
      wongtulus: {
        exitStart: 7480,
        exitEnd: 8200,
        pts: [
          { t0: 280, arrive: 280, holdUntil: 280, x: cw + 34, y: mobSubR.top + 10, message: 'Siap ketik' },
          {
            t0: 420,
            arrive: 1180,
            holdUntil: 1850,
            x: clampX(mobSubR.left + mobSubR.width * 0.44),
            y: clampY(mobSubR.top + 12),
            arc: -16,
            message: 'Fokus 1 baris',
            clickAt: 1260,
          },
          {
            t0: 1850,
            arrive: 2120,
            holdUntil: 3820,
            x: clampX(typePosCalc.left + typeCardW * 0.5),
            y: clampY(typePosCalc.top + 54),
            arc: -12,
            message: '',
            clickAt: 2160,
            typeText: 'BADUT YANG TAK TERANGGAP',
          },
          {
            t0: 3820,
            arrive: 4550,
            holdUntil: 7480,
            x: clampX(mobSubR.left + 26),
            y: clampY(mobSubR.top + 10),
            arc: 12,
            message: 'Subtitle 1 baris ✓',
          },
          { t0: 7480, arrive: 8200, holdUntil: 8600, x: -110, y: ch * 0.34, arc: -18, message: 'Pas!' },
        ],
      },

      // penjahatmu (Mobile): Arranges both tilted crossed ribbons & bottom SCROLL cue
      penjahatmu: {
        exitStart: 7560,
        exitEnd: 8260,
        pts: [
          { t0: 1050, arrive: 1050, holdUntil: 1050, x: -40, y: mobRibR.top + 28, message: 'Siap susun pita' },
          {
            t0: 1200,
            arrive: 2100,
            holdUntil: 3250,
            x: clampX(mobRibR.left + mobRibR.width * 0.32),
            y: clampY(mobRibR.top + 26),
            arc: 18,
            message: 'Pita gelap -2.4°',
            clickAt: 2180,
          },
          {
            t0: 3250,
            arrive: 4050,
            holdUntil: 5300,
            x: clampX(mobRibR.left + mobRibR.width * 0.56),
            y: clampY(mobRibR.top + 66),
            arc: -14,
            message: 'Pita testimoni +1.7°',
            clickAt: 4120,
          },
          {
            t0: 5300,
            arrive: 6000,
            holdUntil: 7560,
            x: clampX(24),
            y: clampY(ch - 76),
            arc: 10,
            message: 'SCROLL & 01/04 ✓',
          },
          { t0: 7560, arrive: 8260, holdUntil: 8600, x: -100, y: ch * 0.85, arc: 16, message: 'Rapi!' },
        ],
      },

      // immszkyy (Mobile): Places IMMSZKYY wordmark & scales portrait 100% -> 114% -> 100% (~2cm gap)
      immszkyy: {
        exitStart: 7650,
        exitEnd: 8350,
        pts: [
          { t0: 420, arrive: 420, holdUntil: 420, x: cw + 36, y: wordR.top + 22, message: 'Masuk…' },
          {
            t0: 500,
            arrive: 1180,
            holdUntil: 1920,
            x: clampX(wordR.left + wordR.width * 0.45),
            y: clampY(wordR.top + wordR.height * 0.42),
            arc: -20,
            message: 'Drop IMMSZKYY Glitch',
            clickAt: 1280,
          },
          {
            t0: 1920,
            arrive: 3680,
            holdUntil: 4650,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 22,
            message: 'Tarik skala subjek',
            clickAt: 3820,
          },
          {
            t0: 4650,
            arrive: 5150,
            holdUntil: 5580,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 0,
            message: 'Cek jarak rambut ~2cm',
          },
          {
            t0: 5580,
            arrive: 6280,
            holdUntil: 7650,
            x: clampX(zoomRestHandleX, 24),
            y: clampY(zoomRestHandleY, 24),
            arc: 0,
            message: 'Kunci skala 100% ✓',
            clickAt: 6280,
          },
          { t0: 7650, arrive: 8350, holdUntil: 8600, x: cw + 110, y: ch * 0.25, arc: -20, message: 'Live!' },
        ],
      },

      // pelampiasanmu (Mobile): Operates Mobile Setup panel (Glitch -> Pita -> Badut -> Morph Subjek)
      pelampiasanmu: {
        exitStart: 7540,
        exitEnd: 8250,
        pts: [
          { t0: 2660, arrive: 2660, holdUntil: 2660, x: cw + 40, y: panelPosCalc.top + 30, message: 'Buka Setup Mobile' },
          { t0: 2780, arrive: 3420, holdUntil: 3820, x: clampX(opt0[0], 30), y: opt0[1], arc: -14, message: 'Cek Glitch RGB', clickAt: 3500 },
          { t0: 3820, arrive: 4220, holdUntil: 4720, x: clampX(opt1[0], 30), y: opt1[1], arc: 8, message: 'Pilih: Pita Silang', clickAt: 4290 },
          { t0: 4720, arrive: 5100, holdUntil: 5560, x: clampX(opt2[0], 30), y: opt2[1], arc: 8, message: 'Uji Reveal Badut', clickAt: 5160 },
          { t0: 5560, arrive: 5980, holdUntil: 6340, x: clampX(toggleKnobPt[0], 30), y: toggleKnobPt[1], arc: 10, message: 'Kunci Jarak 2cm', clickAt: 6040 },
          { t0: 6340, arrive: 6760, holdUntil: 7540, x: clampX(opt3[0], 30), y: opt3[1], arc: -12, message: 'Render Foto & Badut!', clickAt: 6820 },
          { t0: 7540, arrive: 8250, holdUntil: 8600, x: cw + 110, y: ch * 0.56, arc: 20, message: 'Mantap ✓' },
        ],
      },
    }

    const tracks = mobile ? mobileTracks : desktopTracks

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

      if (actBarElRef.current) {
        const pct = Math.min(1, elapsed / TOTAL_DURATION)
        actBarElRef.current.style.transform = `scaleX(${pct})`
      }
      if (actLabelElRef.current) {
        let actIdx = 0
        for (let i = 0; i < acts.length; i++) {
          if (elapsed >= acts[i].at) actIdx = i
        }
        if (actIdx !== lastActIdx) {
          lastActIdx = actIdx
          actLabelElRef.current.textContent = acts[actIdx].label
        }
      }

      if (elapsed >= 860) emitStage(1)
      if (elapsed >= 1280) emitStage(2)
      if (elapsed >= 2560) emitStage(3)
      if (elapsed >= 3420) emitStage(4)

      const wantGuides = elapsed >= 2100 && elapsed <= 6380
      if (wantGuides !== localGuides) {
        localGuides = wantGuides
        setGuidesVisible(wantGuides)
      }

      // Live typing card (badutmu on Windows/Desktop, wongtulus on Mobile)
      const wantTyping = elapsed >= 1980 && elapsed <= 3860
      if (wantTyping !== localTyping) {
        localTyping = wantTyping
        setTypingCardVisible(wantTyping)
      }
      if (localTyping && typingTextElRef.current) {
        const full = mobile
          ? 'BADUT YANG TAK TERANGGAP'
          : 'Desain visual modern & kreatif untuk brand Anda.'
        const tp = Math.max(0, Math.min(1, (elapsed - 2140) / 1450))
        const chars = Math.max(1, Math.round(tp * full.length))
        const caret = Math.floor(realElapsed / 220) % 2 === 0 ? '|' : ''
        typingTextElRef.current.textContent = `${full.slice(0, chars)}${chars < full.length ? caret : ''}`
      }

      // Inspector panel (wongtulus Motion Preset on Windows, pelampiasanmu Setup Badut on Mobile)
      const wantPanel = elapsed >= 2950 && elapsed <= 7250
      if (wantPanel !== localPanel) {
        localPanel = wantPanel
        setPanelVisible(wantPanel)
      }

      if (elapsed >= 4290) {
        once('opt-thinking', () => {
          setSelectedOption('thinking')
          onParticleStateChange?.('thinking')
        })
      }
      if (elapsed >= 5160) {
        once('opt-voice', () => {
          setSelectedOption('voice')
          onParticleStateChange?.('voice')
        })
      }
      if (elapsed >= 6040) {
        once('opt-toggle', () => {
          setToggleOn(true)
        })
      }
      if (elapsed >= 6820) {
        once('opt-reveal', () => {
          setSelectedOption('reveal')
          onParticleStateChange?.('idle')
          if (!revealedRef.current) {
            revealedRef.current = true
            onSubjectReveal?.()
          }
        })
      }

      // Desktop-only Review Comment pin on Studio Brief (immszkyy)
      const wantComment = !mobile && elapsed >= 5150 && elapsed <= 7480
      if (wantComment !== localComment) {
        localComment = wantComment
        setCommentVisible(wantComment)
      }
      if (localComment && commentTextElRef.current) {
        const full = 'Keren! Lanjut render subjek asli.'
        const tp = Math.max(0, Math.min(1, (elapsed - 5360) / 960))
        const chars = Math.max(1, Math.round(tp * full.length))
        const caret = Math.floor(realElapsed / 220) % 2 === 0 ? '|' : ''
        commentTextElRef.current.textContent = `${full.slice(0, chars)}${chars < full.length ? caret : ''}`
      }
      if (!mobile && elapsed >= 6840) {
        once('comment-approve', () => setCommentApproved(true))
      }

      // Zoom Reticle (pelampiasanmu on Windows -> 122%, immszkyy on Mobile -> 114%)
      let zoomVal = 1
      const wantZoom = elapsed >= 3420 && elapsed <= 6500
      if (wantZoom !== localZoom) {
        localZoom = wantZoom
        setZoomActive(wantZoom)
      }
      const isDraggingZoom = elapsed >= 3820 && elapsed <= 6260
      const deltaScale = zoomPeak - 1
      if (isDraggingZoom) {
        if (elapsed < 4620) {
          zoomVal = 1 + deltaScale * smootherstep((elapsed - 3820) / 800)
        } else if (elapsed < 5580) {
          zoomVal = zoomPeak
        } else {
          zoomVal = zoomPeak - deltaScale * smootherstep((elapsed - 5580) / 680)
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

      const nextMarquees: Array<{
        key: SlotKey
        rect: RectBox
        color: string
        label: string
        dims?: string
      }> = []

      if (mobile) {
        if (elapsed >= 740 && elapsed <= 1650 && rects.nav) {
          nextMarquees.push({
            key: 'nav',
            rect: rects.nav,
            color: '#ffffff',
            label: 'badutmu · Header & MENU =',
          })
        }
        if (elapsed >= 1180 && elapsed <= 2280 && rects.wordmark) {
          nextMarquees.push({
            key: 'wordmark',
            rect: rects.wordmark,
            color: '#f5f5f5',
            label: 'immszkyy · IMMSZKYY Glitch',
          })
        }
        if (elapsed >= 1980 && elapsed <= 3720 && rects['mobile-subtitle']) {
          nextMarquees.push({
            key: 'mobile-subtitle',
            rect: rects['mobile-subtitle'],
            color: '#e5e5e5',
            label: 'wongtulus · 1 Baris Subtitle',
          })
        }
        if (elapsed >= 2100 && elapsed <= 5100 && rects['mobile-ribbons']) {
          nextMarquees.push({
            key: 'mobile-ribbons',
            rect: rects['mobile-ribbons'],
            color: '#e5e5e5',
            label: 'penjahatmu · Pita -2.4° / +1.7°',
          })
        }
      } else {
        if (elapsed >= 740 && elapsed <= 1560 && rects.nav) {
          nextMarquees.push({
            key: 'nav',
            rect: rects.nav,
            color: '#e5e5e5',
            label: 'penjahatmu · Pill Navbar',
            dims: `${Math.round(rects.nav.width)} × ${Math.round(rects.nav.height)}`,
          })
        }
        if (elapsed >= 1180 && elapsed <= 2280 && rects.wordmark) {
          nextMarquees.push({
            key: 'wordmark',
            rect: rects.wordmark,
            color: '#ffffff',
            label: 'immszkyy · Display Wordmark',
            dims: 'Poppins 800',
          })
        }
        if (elapsed >= 2380 && elapsed <= 3780 && rects.portrait) {
          nextMarquees.push({
            key: 'portrait',
            rect: rects.portrait,
            color: '#d4d4d4',
            label: 'Subjek · Partikel & Foto',
            dims: '34K WebGL',
          })
        }
        if (elapsed >= 1980 && elapsed <= 3520 && rects['left-col']) {
          nextMarquees.push({
            key: 'left-col',
            rect: rects['left-col'],
            color: '#e5e5e5',
            label: 'badutmu · Headline & Folio',
          })
        }
        if (elapsed >= 5120 && elapsed <= 7250 && rects['right-col']) {
          nextMarquees.push({
            key: 'right-col',
            rect: rects['right-col'],
            color: '#ffffff',
            label: 'immszkyy · Review Brief',
          })
        }
      }

      const nextSig = nextMarquees.map((item) => item.key).join('|')
      if (nextSig !== marqueeSigRef.current) {
        marqueeSigRef.current = nextSig
        setActiveMarquees(nextMarquees)
      }

      const damp = 1 - Math.exp(-30 * dt)
      const newRipples: Array<{ id: string; x: number; y: number; color: string }> = []

      for (const collab of collaborators) {
        const track = tracks[collab.id]
        const target = evalWaypoints(elapsed, track.pts, track.exitStart, track.exitEnd)
        const el = cursorElsRef.current[collab.id]
        if (!el) continue

        let targetX = target.x
        let targetY = target.y
        let targetScale = target.scale
        let curDamp = damp

        if (collab.id === zoomOwnerId && isDraggingZoom) {
          targetX = Math.max(8, Math.min(cw - 20, draggedHandleX))
          targetY = Math.max(8, Math.min(ch - 20, draggedHandleY))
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
        const tilt =
          collab.id === zoomOwnerId && isDraggingZoom
            ? 0
            : Math.max(-7, Math.min(7, vx * 0.012))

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

  const activeCollaborators = isMobile ? MOBILE_COLLABORATORS : DESKTOP_COLLABORATORS
  const activeOptions = isMobile ? MOBILE_OPTIONS : DESKTOP_OPTIONS
  const typingOwnerLabel = isMobile ? 'wongtulus · Ketik' : 'badutmu · Ketik'
  const panelOwnerLabel = isMobile ? 'pelampiasanmu · Badut' : 'wongtulus · Preset'
  const toggleLabel = isMobile ? 'Jarak 2cm' : 'Smooth Ease'

  const renderRoleIcon = (icon: RoleIconKind) => {
    if (icon === 'type') return <Type className="h-2 w-2" />
    if (icon === 'layout') return <LayoutGrid className="h-2 w-2" />
    if (icon === 'nav') return <PanelTop className="h-2 w-2" />
    if (icon === 'zoom') return <ZoomIn className="h-2 w-2" />
    if (icon === 'preset') return <Sparkles className="h-2 w-2" />
    return <MessageSquare className="h-2 w-2" />
  }

  return (
    <LazyMotion features={domAnimation}>
      <div
        id="live-cursor-builder-overlay"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[45] overflow-hidden select-none"
      >
        {/* Vertical alignment guide locked to portrait center */}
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
                {isMobile ? 'gap ~2cm' : 'axis 52%'}
              </span>
            </m.div>
          )}
        </AnimatePresence>

        {/* Selection Marquees locked to actual DOM slots */}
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

        {/* Live Typing Card: badutmu (Desktop) / wongtulus (Mobile) */}
        <AnimatePresence>
          {typingCardVisible && (
            <m.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: typingCardPos.left, top: typingCardPos.top }}
              className={`pointer-events-none absolute rounded-xl border border-white/30 bg-[#0b0b0e]/92 p-2.5 text-white shadow-[0_18px_42px_rgba(0,0,0,0.58)] backdrop-blur-xl ${
                isMobile ? 'w-[218px]' : 'w-[238px]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-white/70">
                <span className="inline-flex items-center gap-1">
                  <Type className="h-3 w-3" />
                  {typingOwnerLabel}
                </span>
                <span>{isMobile ? '1 Baris' : 'H2 · Bold'}</span>
              </div>
              <p className="min-h-[30px] text-[11.5px] font-medium leading-[1.4] text-white/95">
                <span ref={typingTextElRef} />
              </p>
            </m.div>
          )}
        </AnimatePresence>

        {/* Drag-to-Zoom Reticle: pelampiasanmu (Desktop) / immszkyy (Mobile) */}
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
              {['-top-[5px] -left-[5px]', '-top-[5px] -right-[5px]', '-bottom-[5px] -left-[5px]'].map(
                (pos) => (
                  <span
                    key={pos}
                    aria-hidden="true"
                    className={`absolute ${pos} h-[9px] w-[9px] rounded-[2px] border-[1.5px] border-white/80 bg-[#0b0b0e]`}
                  />
                )
              )}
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
              {!isMobile && (
                <>
                  <span className="absolute top-[13%] -left-16 hidden rounded bg-[#0b0b0e]/90 px-1.5 py-0.5 font-mono text-[8.5px] text-white/75 border border-white/20 lg:inline-block">
                    crown 13%
                  </span>
                  <span className="absolute top-[47%] -left-14 hidden rounded bg-[#0b0b0e]/90 px-1.5 py-0.5 font-mono text-[8.5px] text-white/75 border border-white/20 lg:inline-block">
                    chin 47%
                  </span>
                </>
              )}
            </m.div>
          )}
        </AnimatePresence>

        {/* Inspector Panel: wongtulus Motion Preset (Desktop) / pelampiasanmu Setup Badut (Mobile) */}
        <AnimatePresence>
          {panelVisible && (
            <m.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: panelPos.left, top: panelPos.top }}
              className={`pointer-events-none absolute rounded-2xl border border-white/15 bg-[#101014]/92 p-[10px] text-white shadow-[0_24px_60px_rgba(0,0,0,0.62)] backdrop-blur-xl ${
                isMobile ? 'w-[196px]' : 'w-[216px]'
              }`}
            >
              <div className="mb-[8px] flex h-[24px] items-center justify-between border-b border-white/10 pb-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-white/65">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-white/85" />
                  {panelOwnerLabel}
                </span>
                <span className="rounded bg-white/12 px-1.5 py-0.5 text-[8.5px] text-white/90">
                  {isMobile ? 'HP' : 'PC'}
                </span>
              </div>
              <div className="flex flex-col gap-[4px]">
                {activeOptions.map((opt) => {
                  const isActive = selectedOption === opt.id
                  return (
                    <div
                      key={opt.id}
                      className={`flex h-[30px] items-center justify-between rounded-lg px-2.5 text-[11px] font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-white/18 text-white ring-1 ring-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                          : 'bg-white/[0.03] text-white/55'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[8.5px] text-white/45 shrink-0">
                        {isActive ? <Check className="h-3 w-3 text-white" /> : opt.hint}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-[8px] flex h-[26px] items-center justify-between border-t border-white/10 pt-[8px] px-1">
                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] text-white/70">
                  <SlidersHorizontal className="h-3 w-3 text-white/50" />
                  {toggleLabel}
                </span>
                <span
                  className={`relative h-[16px] w-[30px] rounded-full transition-colors duration-250 ${
                    toggleOn ? 'bg-white' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-[2px] h-[12px] w-[12px] rounded-full transition-transform duration-250 ${
                      toggleOn ? 'translate-x-[16px] bg-[#0b0b0e]' : 'translate-x-[2px] bg-white'
                    }`}
                  />
                </span>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Desktop-only Studio Brief Review Comment Pin (immszkyy) */}
        <AnimatePresence>
          {!isMobile && commentVisible && (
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
                  Review #1
                </span>
                <span>immszkyy</span>
              </div>
              <p className="min-h-[28px] text-[11px] leading-[1.4] text-white/92">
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

        {/* Platform-specific 5 Named Direct-DOM Cursors */}
        {activeCollaborators.map((collab) => (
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
              <CursorBody className={`${collab.bodyClass} ${isMobile ? 'px-2 py-1 text-[10px]' : ''}`}>
                <div className="flex items-center gap-1.5">
                  <CursorName className="font-semibold tracking-[-0.01em] whitespace-nowrap">
                    {collab.name}
                  </CursorName>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[8px] uppercase tracking-[0.05em] whitespace-nowrap ${
                      collab.id === 'immszkyy'
                        ? 'bg-black/10 text-[#0a0a0c]/75'
                        : 'bg-white/12 text-white/80'
                    }`}
                  >
                    {renderRoleIcon(collab.icon)}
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

        {/* Bottom-left live timeline pill */}
        <div className="pointer-events-none fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-3 sm:left-5 z-[60] flex flex-col gap-1.5 rounded-xl border border-white/12 bg-[#101014]/86 px-3 py-2 backdrop-blur-md max-w-[calc(100vw-116px)]">
          <span
            ref={actLabelElRef}
            className="font-mono text-[9.5px] sm:text-[10px] tracking-[0.04em] text-white/85 whitespace-nowrap truncate"
          >
            {isMobile ? MOBILE_ACTS[0].label : DESKTOP_ACTS[0].label}
          </span>
          <div className="h-[2px] w-[140px] sm:w-[168px] overflow-hidden rounded-full bg-white/12">
            <div
              ref={actBarElRef}
              className="h-full w-full origin-left rounded-full bg-white/85 will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Bottom-right skip control */}
        <button
          type="button"
          onClick={finishImmediately}
          className="pointer-events-auto fixed right-3 sm:right-5 bottom-[max(14px,env(safe-area-inset-bottom))] z-[60] cursor-pointer rounded-full border border-white/15 bg-[#121214]/85 px-3.5 py-1.5 font-mono text-[11px] text-white/85 backdrop-blur-md transition-colors hover:bg-white hover:text-[#111111]"
        >
          Lewati ↗
        </button>
      </div>
    </LazyMotion>
  )
}

export default LiveCursorPageBuilder
