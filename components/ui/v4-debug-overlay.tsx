'use client'

import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Toggle to false in Tahap 4 (polishing) to completely disable overlay & ?motion=1 override.
 */
export const DEBUG_SCROLL = false

export const MOBILE_MQ = '(pointer: coarse), (max-width: 767px)'

/**
 * Test override: ?motion=1 ignores prefers-reduced-motion ONLY when DEBUG_SCROLL = true.
 */
export function isMotionForced(): boolean {
  if (!DEBUG_SCROLL || typeof window === 'undefined') return false
  try {
    return new URLSearchParams(window.location.search).get('motion') === '1'
  } catch {
    return false
  }
}

export function getEffectiveReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  if (isMotionForced()) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

interface PageMetric {
  id: string
  h: number
  top: number
  isInt: boolean
}

interface DebugSnapshot {
  isMobile: boolean
  prefersReduced: boolean
  motionForced: boolean
  scroller: string
  scrollTop: number
  activeIdx: number
  activeId: string
  activeTop: number
  stCount: number
  lenisStatus: string
  snapMech: string
  dpr: number
  innerHeight: number
  wheelCount: number
  lastTransitionMs: number
  ovfX: number
  navH: number
  pages: PageMetric[]
}

const PAGE_IDS = ['hero', 'portfolio', 'tentang', 'penutup']

interface DebugWinState {
  __v2Lenis?: { isStopped?: boolean } | null
  __v4GetPageIndex?: () => number
  __v4WheelCount?: number
  __v4LastTransitionMs?: number
  __v4SnapMech?: string
}

function readSnapshot(): DebugSnapshot {
  const win = window as unknown as DebugWinState
  const scrollerEl = document.getElementById('v4m-scroller')
  const isMobile = window.matchMedia(MOBILE_MQ).matches
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const motionForced = isMotionForced()

  const activeScroller = scrollerEl ?? null
  const scrollerTopOffset = activeScroller
    ? activeScroller.getBoundingClientRect().top
    : 0
  const scrollTop = activeScroller
    ? Math.round(activeScroller.scrollTop)
    : Math.round(window.scrollY)

  const activeIdx = typeof win.__v4GetPageIndex === 'function' ? win.__v4GetPageIndex() : 0
  const activeId = PAGE_IDS[activeIdx] ?? 'hero'
  const activeEl = document.getElementById(activeId)
  const activeTop = activeEl
    ? Number((activeEl.getBoundingClientRect().top - scrollerTopOffset).toFixed(2))
    : 0

  let stCount = 0
  try {
    stCount = ScrollTrigger.getAll().length
  } catch {
    stCount = 0
  }

  let lenisStatus = 'off'
  if (win.__v2Lenis) {
    lenisStatus = win.__v2Lenis.isStopped ? 'stopped' : 'active'
  }

  const snapMech =
    win.__v4SnapMech ??
    (getEffectiveReducedMotion()
      ? 'none (reduced)'
      : activeScroller
        ? '#v4m-scroller css mandatory'
        : 'lenis page-controller')

  const navH = Math.round(
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--v4m-nav-h')) ||
      document.querySelector('#tubelight-nav-root nav')?.getBoundingClientRect().height ||
      0
  )

  const pages: PageMetric[] = PAGE_IDS.map((id) => {
    const el = document.getElementById(id)
    if (!el) return { id, h: 0, top: 0, isInt: true }
    const rect = el.getBoundingClientRect()
    const rawH = rect.height
    const rawTop = el.offsetTop
    const isInt =
      Math.abs(rawH - Math.round(rawH)) < 0.05 &&
      Math.abs(rawTop - Math.round(rawTop)) < 0.05
    return {
      id,
      h: Number(rawH.toFixed(1)),
      top: Number(rawTop.toFixed(1)),
      isInt,
    }
  })

  const ovfX = Math.round(
    (activeScroller ? activeScroller.scrollWidth - activeScroller.clientWidth : document.documentElement.scrollWidth - window.innerWidth)
  )

  return {
    isMobile,
    prefersReduced,
    motionForced,
    scroller: activeScroller ? '#v4m-scroller' : 'window',
    scrollTop,
    activeIdx,
    activeId,
    activeTop,
    stCount,
    lenisStatus,
    snapMech,
    dpr: Number((window.devicePixelRatio || 1).toFixed(2)),
    innerHeight: window.innerHeight,
    wheelCount: win.__v4WheelCount ?? 0,
    lastTransitionMs: Math.round(win.__v4LastTransitionMs ?? 0),
    ovfX,
    navH,
    pages,
  }
}

export function V4DebugOverlay() {
  const [snap, setSnap] = useState<DebugSnapshot | null>(null)

  useEffect(() => {
    if (!DEBUG_SCROLL) return
    const win = window as unknown as DebugWinState
    win.__v4WheelCount = win.__v4WheelCount ?? 0

    let raf: number | null = null
    const schedule = () => {
      if (raf !== null) return
      raf = window.requestAnimationFrame(() => {
        raf = null
        setSnap(readSnapshot())
      })
    }

    const onWheel = () => {
      win.__v4WheelCount = (win.__v4WheelCount ?? 0) + 1
      schedule()
    }

    schedule()
    const timer = window.setInterval(schedule, 300)
    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('v4:page-change', schedule)

    return () => {
      if (raf !== null) window.cancelAnimationFrame(raf)
      window.clearInterval(timer)
      window.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('v4:page-change', schedule)
    }
  }, [])

  if (!DEBUG_SCROLL || !snap) return null

  const topOk = Math.abs(snap.activeTop) <= 1

  return (
    <aside
      className="v4-dbg-overlay"
      aria-label="Debug scroll overlay"
      aria-hidden="true"
    >
      <div className="v4-dbg-head">
        <span>
          DBG · {snap.isMobile ? 'MOBILE' : 'DESKTOP'}
          {snap.motionForced ? ' [?motion=1]' : ''}
        </span>
        <span>dpr:{snap.dpr}</span>
      </div>
      <div className="v4-dbg-body">
        <div>
          rm:{String(snap.prefersReduced)} · navH:{snap.navH} · ovfX:
          <strong className={snap.ovfX > 0 ? 'is-warn' : ''}>{snap.ovfX}</strong>
        </div>
        <div>
          scr:{snap.scroller} · top:{snap.scrollTop} · ih:{snap.innerHeight}
        </div>
        <div>
          pg:{snap.activeIdx} (#{snap.activeId}) · relTop:
          <strong className={topOk ? '' : 'is-warn'}>{snap.activeTop}px</strong>
        </div>
        <div>
          ST:{snap.stCount} · lenis:{snap.lenisStatus} · whl:{snap.wheelCount} · tr:{snap.lastTransitionMs}ms
        </div>
        <div>snap: {snap.snapMech}</div>
        <div className="v4-dbg-pages">
          {snap.pages.map((p) => (
            <span key={p.id} className={p.isInt ? '' : 'is-warn'}>
              {p.id[0]}:h{p.h}/t{p.top}{p.isInt ? '✓' : '!'}
            </span>
          ))}
        </div>
      </div>
    </aside>
  )
}

export default V4DebugOverlay
