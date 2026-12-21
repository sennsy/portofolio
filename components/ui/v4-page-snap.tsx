'use client'

import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  createPageTransitionEngine,
  createVelocityFxController,
  type PageTransitionEngine,
  type VelocityFxController,
} from './v4-brutal-motion'
import { createTentangFx, type TentangFxController } from './v4-tentang-fx'
import { createKontakFx, type KontakFxController } from './v4-kontak-fx'
import {
  DEBUG_SCROLL,
  MOBILE_MQ,
  V4DebugOverlay,
  getEffectiveReducedMotion,
} from './v4-debug-overlay'
import { createMobileFx, type MobileFxController } from './v4m-mobile-fx'

gsap.registerPlugin(ScrollTrigger)

export interface V4PageDef {
  id: string
  navId: string
  label: string
  elementId: string
  allowInternalScroll?: boolean
}

export const V4_PAGES: V4PageDef[] = [
  { id: 'hero', navId: 'hero', label: 'HOME', elementId: 'hero' },
  {
    id: 'portfolio',
    navId: 'portfolio',
    label: 'KARYA',
    elementId: 'portfolio',
    allowInternalScroll: true,
  },
  { id: 'tentang', navId: 'tentang', label: 'TENTANG', elementId: 'tentang' },
  { id: 'kontak', navId: 'kontak', label: 'KONTAK', elementId: 'penutup' },
]

const ANCHOR_ALIAS: Record<string, string> = {
  hero: 'hero',
  home: 'hero',
  portfolio: 'portfolio',
  portofolio: 'portfolio',
  karya: 'portfolio',
  tentang: 'tentang',
  about: 'tentang',
  kontak: 'kontak',
  contact: 'kontak',
  penutup: 'kontak',
  payment: 'kontak',
  prices: 'portfolio',
  'crowd-showcase': 'kontak',
}

const SNAP_DURATION = 1.05
const INERTIA_COOLDOWN_MS = 180
const WHEEL_THRESHOLD = 18
const EDGE_EPS = 4

function easePower4InOut(t: number): number {
  return t < 0.5
    ? 8 * t * t * t * t
    : 1 - Math.pow(-2 * t + 2, 4) / 2
}

interface V4Win extends Window {
  __v2Lenis?: Lenis | null
  __v3IntroPending?: boolean
  __v3IntroActive?: boolean
  __v4GoTo?: (target: number | string) => boolean
  __v4GetPageIndex?: () => number
  __v4LastTransitionMs?: number
  __v4SnapMech?: string
}

function isIntroLocked(): boolean {
  const win = window as V4Win
  return Boolean(
    document.body.classList.contains('intro-active') ||
      win.__v3IntroPending ||
      win.__v3IntroActive
  )
}

function resolveTargetIndex(target: number | string): number {
  if (typeof target === 'number') {
    return target >= 0 && target < V4_PAGES.length ? target : -1
  }
  const clean = target.replace(/^#/, '').toLowerCase()
  const mapped = ANCHOR_ALIAS[clean] ?? clean
  return V4_PAGES.findIndex(
    (p) => p.id === mapped || p.elementId === mapped || p.navId === mapped
  )
}

function getPageBoundsDesktop(page: V4PageDef): { top: number; bottom: number; height: number } | null {
  const el = document.getElementById(page.elementId)
  if (!el) return null
  const rect = el.getBoundingClientRect()
  const top = Math.round(rect.top + window.scrollY)
  const height = Math.round(rect.height || el.offsetHeight)
  return { top, bottom: top + height, height }
}

function findActivePageIndexDesktop(scrollY: number): number {
  const vh = window.innerHeight || 1
  const probeY = scrollY + vh * 0.42
  let active = 0

  for (let i = 0; i < V4_PAGES.length; i++) {
    const b = getPageBoundsDesktop(V4_PAGES[i])
    if (!b) continue
    if (probeY >= b.top) active = i
  }

  const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh)
  if (scrollY >= maxScroll - 24) active = V4_PAGES.length - 1
  return active
}

export function V4PageSnap() {
  const [mobileState, setMobileState] = useState<{
    active: boolean
    idx: number
    introLocked: boolean
  }>({ active: false, idx: 0, introLocked: true })

  const activeIndexRef = useRef(0)

  useEffect(() => {
    const win = window as V4Win
    const root = document.documentElement
    const mm = gsap.matchMedia()

    const emitPageChange = (index: number) => {
      const safeIdx = Math.max(0, Math.min(V4_PAGES.length - 1, index))
      if (activeIndexRef.current === safeIdx) return -1
      const prevIdx = activeIndexRef.current
      activeIndexRef.current = safeIdx
      window.dispatchEvent(
        new CustomEvent('v4:page-change', {
          detail: { index: safeIdx, page: V4_PAGES[safeIdx] },
        })
      )
      return prevIdx
    }

    // -----------------------------------------------------------------------
    // MOBILE BRANCH: "(pointer: coarse), (max-width: 767px)"
    // Dedicated #v4m-scroller, Lenis OFF, ResizeObserver --v4m-nav-h, IO 0.6
    // -----------------------------------------------------------------------
    mm.add(MOBILE_MQ, () => {
      const reduced = getEffectiveReducedMotion()
      root.classList.add('v4m-active')
      root.classList.toggle('v4m-reduced', reduced)
      root.classList.remove('v4-snap-desktop', 'v4-snap-touch', 'v4-snap-enabled')

      win.__v2Lenis = null
      win.__v4SnapMech = reduced
        ? 'mobile normal (reduced)'
        : '#v4m-scroller css mandatory'

      // Wrap the 4 page nodes inside a single dedicated #v4m-scroller container
      const pageNodes = V4_PAGES.map((p) => document.getElementById(p.elementId)).filter(
        (n): n is HTMLElement => Boolean(n)
      )
      const originalParent = pageNodes[0]?.parentNode ?? null
      const marker = document.createComment('v4m-scroller-origin')
      let scroller = document.getElementById('v4m-scroller') as HTMLDivElement | null

      if (!scroller && originalParent && pageNodes.length > 0) {
        originalParent.insertBefore(marker, pageNodes[0])
        scroller = document.createElement('div')
        scroller.id = 'v4m-scroller'
        scroller.className = 'v4m-scroller'
        originalParent.insertBefore(scroller, marker)
        for (const node of pageNodes) {
          scroller.appendChild(node)
        }
      }

      // Measure floating bottom menu height with ResizeObserver -> --v4m-nav-h
      let navRo: ResizeObserver | null = null
      const measureNav = () => {
        const navEl = document.querySelector<HTMLElement>('#tubelight-nav-root nav')
        const h = navEl ? Math.ceil(navEl.getBoundingClientRect().height) : 60
        const safeH = h > 20 ? h : 60
        root.style.setProperty('--v4m-nav-h', `${safeH}px`)
      }
      measureNav()
      const navTarget = document.querySelector<HTMLElement>('#tubelight-nav-root nav')
      if (navTarget && typeof ResizeObserver !== 'undefined') {
        navRo = new ResizeObserver(measureNav)
        navRo.observe(navTarget)
      }
      window.addEventListener('resize', measureNav, { passive: true })

      // ScrollTrigger scroller default bound to #v4m-scroller on mobile branch
      if (scroller) {
        ScrollTrigger.defaults({ scroller })
      }

      // Tahap 3: Mobile enter/leave + ambient FX (skipped when reduced motion active)
      let mobileFx: MobileFxController | null = null
      const ensureMobileFx = () => {
        if (!reduced && scroller && !mobileFx && !isIntroLocked()) {
          mobileFx = createMobileFx(scroller)
        }
      }

      const syncIntroLock = () => {
        const locked = isIntroLocked()
        if (scroller) {
          scroller.classList.toggle('is-locked', locked)
        }
        if (!locked) ensureMobileFx()
        setMobileState({ active: true, idx: activeIndexRef.current, introLocked: locked })
      }
      syncIntroLock()
      window.addEventListener('immszkyy:intro-done', syncIntroLock)
      window.addEventListener('v3:intro-reveal', syncIntroLock)
      window.addEventListener('v3:intro-done', syncIntroLock)
      const safetyTimer = window.setTimeout(syncIntroLock, 3200)

      // Mobile navigation via #v4m-scroller smooth scroll
      const goToMobile = (target: number | string): boolean => {
        if (!scroller) return false
        const targetIdx = resolveTargetIndex(target)
        if (targetIdx < 0) return false
        const targetEl = document.getElementById(V4_PAGES[targetIdx].elementId)
        if (!targetEl) return false

        const t0 = performance.now()
        const destTop = Math.round(targetEl.offsetTop)
        scroller.scrollTo({
          top: destTop,
          behavior: reduced ? 'auto' : 'smooth',
        })
        window.setTimeout(() => {
          win.__v4LastTransitionMs = Math.round(performance.now() - t0)
        }, reduced ? 16 : 520)

        const changed = emitPageChange(targetIdx)
        if (changed !== -1) {
          setMobileState((prev) => ({ ...prev, idx: targetIdx }))
        }
        return true
      }

      win.__v4GoTo = goToMobile
      win.__v4GetPageIndex = () => activeIndexRef.current

      // Sync active tab & counter using IntersectionObserver (threshold: 0.6)
      let io: IntersectionObserver | null = null
      if (scroller && typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue
              const idx = V4_PAGES.findIndex((p) => p.elementId === entry.target.id)
              if (idx < 0) continue
              const changed = emitPageChange(idx)
              if (changed !== -1) {
                setMobileState((prev) => ({ ...prev, idx }))
              }
            }
          },
          { root: scroller, threshold: 0.6 }
        )
        for (const node of pageNodes) io.observe(node)
      }

      // Legacy #anchor click intercept inside mobile
      const onDocumentClick = (e: MouseEvent) => {
        if (e.defaultPrevented) return
        const el = e.target instanceof Element ? e.target : null
        const anchor = el?.closest('a[href^="#"]') as HTMLAnchorElement | null
        if (!anchor) return
        const href = anchor.getAttribute('href')
        if (!href || href === '#') return
        if (goToMobile(href)) e.preventDefault()
      }
      document.addEventListener('click', onDocumentClick)

      return () => {
        window.clearTimeout(safetyTimer)
        mobileFx?.destroy()
        mobileFx = null
        navRo?.disconnect()
        io?.disconnect()
        window.removeEventListener('resize', measureNav)
        window.removeEventListener('immszkyy:intro-done', syncIntroLock)
        window.removeEventListener('v3:intro-reveal', syncIntroLock)
        window.removeEventListener('v3:intro-done', syncIntroLock)
        document.removeEventListener('click', onDocumentClick)

        // Restore original DOM nodes cleanly when exiting mobile breakpoint
        if (scroller && marker.parentNode) {
          for (const node of pageNodes) {
            marker.parentNode.insertBefore(node, marker)
          }
          scroller.remove()
          marker.remove()
        }
        ScrollTrigger.defaults({ scroller: undefined })
        root.classList.remove('v4m-active', 'v4m-reduced')
        root.style.removeProperty('--v4m-nav-h')
        delete win.__v4GoTo
        delete win.__v4GetPageIndex
        setMobileState((prev) => ({ ...prev, active: false }))
      }
    })

    // -----------------------------------------------------------------------
    // DESKTOP BRANCH: outside MOBILE_MQ (refined in Tahap 2)
    // Preserves existing desktop Lenis page controller & v4 visual FX intact.
    // -----------------------------------------------------------------------
    mm.add('(hover: hover) and (pointer: fine) and (min-width: 768px)', () => {
      if (window.matchMedia(MOBILE_MQ).matches) return

      const reduced = getEffectiveReducedMotion()
      win.__v4SnapMech = reduced
        ? 'desktop normal (reduced)'
        : 'lenis page-controller (single)'

      if (!reduced) {
        root.classList.add('v4-snap-enabled', 'v4-snap-desktop')
        root.classList.remove('v4-snap-touch', 'v4m-active')
      } else {
        root.classList.remove('v4-snap-enabled', 'v4-snap-desktop', 'v4-snap-touch')
      }

      // Compute exact integer page height to avoid fractional px slivers on DPR 1.25/1.5 & zoom 110–150%
      const syncExactPageHeight = () => {
        if (reduced) {
          root.style.removeProperty('--v4-page-h')
          return
        }
        const h = Math.max(320, Math.round(window.innerHeight))
        root.style.setProperty('--v4-page-h', `${h}px`)
      }
      syncExactPageHeight()

      let isTransitioning = false
      let cooldownUntil = 0
      let lastWheelTime = 0
      let lastWheelAbs = 0
      let isPointerDragging = false
      let lenis: Lenis | null = null
      let tickerFn: ((time: number) => void) | null = null
      let transitionEngine: PageTransitionEngine | null = null
      let velocityFx: VelocityFxController | null = null
      let tentangFx: TentangFxController | null = null
      let kontakFx: KontakFxController | null = null
      let unlockSafetyTimer: number | null = null
      let resizeTimer: number | null = null

      if (!reduced) {
        tentangFx = createTentangFx(false)
        kontakFx = createKontakFx(false)
        transitionEngine = createPageTransitionEngine(false, {
          tentang: tentangFx.callbacks,
          penutup: kontakFx.callbacks,
        })
        velocityFx = createVelocityFxController(false)
      }

      const verifyExactSnap = (targetIdx: number) => {
        const page = V4_PAGES[targetIdx]
        if (!page) return
        const el = document.getElementById(page.elementId)
        if (!el) return
        const relTop = el.getBoundingClientRect().top
        // Allow #portfolio to rest anywhere inside its valid internal range
        if (page.allowInternalScroll) {
          const rect = el.getBoundingClientRect()
          const vh = Math.round(window.innerHeight)
          const withinInner = rect.top <= 1 && rect.bottom >= vh - 1
          if (withinInner) return
        }
        if (Math.abs(relTop) > 1) {
          const corrected = Math.round(window.scrollY + relTop)
          const maxScroll = Math.max(
            0,
            Math.round(document.documentElement.scrollHeight - window.innerHeight)
          )
          const clamped = Math.max(0, Math.min(maxScroll, corrected))
          if (lenis) {
            lenis.scrollTo(clamped, { immediate: true, force: true })
          }
          window.scrollTo({ top: clamped, behavior: 'auto' })
        }
      }

      const publishDesktop = (index: number, opts?: { skipTransition?: boolean }) => {
        const prevIdx = emitPageChange(index)
        if (prevIdx === -1) return
        if (!opts?.skipTransition && !isIntroLocked() && !reduced) {
          const safeIdx = Math.max(0, Math.min(V4_PAGES.length - 1, index))
          transitionEngine?.transition(
            V4_PAGES[prevIdx].elementId,
            V4_PAGES[safeIdx].elementId,
            safeIdx >= prevIdx ? 1 : -1
          )
        }
      }

      const goToDesktop = (target: number | string, opts?: { instant?: boolean }): boolean => {
        const targetIdx = resolveTargetIndex(target)
        if (targetIdx < 0) return false
        const page = V4_PAGES[targetIdx]
        const bounds = getPageBoundsDesktop(page)
        if (!bounds) return false

        const maxScroll = Math.max(
          0,
          Math.round(document.documentElement.scrollHeight - (window.innerHeight || 1))
        )
        const destY = Math.round(Math.min(maxScroll, Math.max(0, bounds.top)))

        publishDesktop(targetIdx, { skipTransition: Boolean(opts?.instant) })

        if (reduced || opts?.instant) {
          if (lenis) lenis.scrollTo(destY, { immediate: true, force: true })
          window.scrollTo({ top: destY, behavior: 'auto' })
          if (!reduced) {
            verifyExactSnap(targetIdx)
            if (!isIntroLocked()) {
              transitionEngine?.transition(null, page.elementId, 1)
            }
          }
          return true
        }

        if (lenis) {
          const t0 = performance.now()
          isTransitioning = true
          if (unlockSafetyTimer !== null) window.clearTimeout(unlockSafetyTimer)
          const finish = () => {
            if (!isTransitioning) return
            isTransitioning = false
            cooldownUntil = Date.now() + 220
            win.__v4LastTransitionMs = Math.round(performance.now() - t0)
            verifyExactSnap(targetIdx)
            ScrollTrigger.update()
          }
          lenis.scrollTo(destY, {
            duration: 1.0,
            easing: easePower4InOut,
            lock: true,
            onComplete: finish,
          })
          unlockSafetyTimer = window.setTimeout(finish, 1220)
        } else {
          window.scrollTo({ top: destY, behavior: 'smooth' })
        }
        return true
      }

      win.__v4GoTo = (target: number | string) => goToDesktop(target)
      win.__v4GetPageIndex = () => activeIndexRef.current

      if (!reduced) {
        lenis = new Lenis({
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          duration: 1.0,
          easing: easePower4InOut,
          prevent: (node) =>
            node instanceof HTMLElement &&
            (node.hasAttribute('data-lenis-prevent') ||
              Boolean(node.closest('[data-lenis-prevent]')) ||
              Boolean(node.closest('.portfolio-lightbox')) ||
              Boolean(node.closest('.hrh-lightbox'))),
        })

        win.__v2Lenis = lenis

        lenis.on('scroll', (e: { velocity?: number }) => {
          if (typeof e?.velocity === 'number') {
            velocityFx?.update(e.velocity)
            tentangFx?.updateVelocity(e.velocity)
          }
          ScrollTrigger.update()
          if (!isTransitioning) {
            publishDesktop(findActivePageIndexDesktop(window.scrollY))
          }
        })

        tickerFn = (time: number) => lenis?.raf(time * 1000)
        gsap.ticker.add(tickerFn)
        gsap.ticker.lagSmoothing(0)

        if (isIntroLocked()) lenis.stop()
      }

      const syncIntroLock = () => {
        const locked = isIntroLocked()
        if (lenis) {
          if (locked) lenis.stop()
          else {
            lenis.start()
            syncExactPageHeight()
            ScrollTrigger.refresh()
          }
        }
      }
      syncIntroLock()
      window.addEventListener('immszkyy:intro-done', syncIntroLock)
      window.addEventListener('v3:intro-reveal', syncIntroLock)
      window.addEventListener('v3:intro-done', syncIntroLock)
      const safetyTimer = window.setTimeout(syncIntroLock, 3200)

      // Recalculate integer heights & restore active page cleanly on resize / browser zoom
      const onResizeOrZoom = () => {
        if (resizeTimer !== null) window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(() => {
          resizeTimer = null
          if (reduced) return
          const currentIdx = activeIndexRef.current
          syncExactPageHeight()
          ScrollTrigger.refresh()
          const page = V4_PAGES[currentIdx]
          if (!page || page.allowInternalScroll) return
          const bounds = getPageBoundsDesktop(page)
          if (!bounds) return
          const maxScroll = Math.max(
            0,
            Math.round(document.documentElement.scrollHeight - window.innerHeight)
          )
          const destY = Math.round(Math.min(maxScroll, Math.max(0, bounds.top)))
          if (lenis) lenis.scrollTo(destY, { immediate: true, force: true })
          window.scrollTo({ top: destY, behavior: 'auto' })
          verifyExactSnap(currentIdx)
        }, 90)
      }
      window.addEventListener('resize', onResizeOrZoom, { passive: true })
      window.visualViewport?.addEventListener('resize', onResizeOrZoom)

      const canAncestorScroll = (target: HTMLElement | null, dir: 1 | -1): boolean => {
        let el = target
        while (el && el !== document.body && el !== document.documentElement) {
          const style = getComputedStyle(el)
          const oy = style.overflowY
          if (oy === 'auto' || oy === 'scroll') {
            if (dir > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - EDGE_EPS) {
              return true
            }
            if (dir < 0 && el.scrollTop > EDGE_EPS) {
              return true
            }
          }
          el = el.parentElement
        }
        return false
      }

      const canScrollInternally = (page: V4PageDef, dir: 1 | -1): boolean => {
        const el = document.getElementById(page.elementId)
        if (!el) return false
        if (page.allowInternalScroll) {
          const b = getPageBoundsDesktop(page)
          if (!b) return false
          const vh = window.innerHeight || 1
          const innerMax = b.bottom - vh
          if (innerMax <= b.top + 8) return false
          const y = window.scrollY
          if (dir > 0 && y < innerMax - EDGE_EPS) return true
          if (dir < 0 && y > b.top + EDGE_EPS) return true
          return false
        }
        return false
      }

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target instanceof HTMLElement ? e.target : null
        if (target?.closest('[data-build-slot="left-col"], .ea-book, .hrh-card')) {
          isPointerDragging = true
        }
      }
      const onPointerUp = () => {
        isPointerDragging = false
      }

      const onWheel = (e: WheelEvent) => {
        if (reduced || isIntroLocked() || isPointerDragging) return
        const target = e.target instanceof HTMLElement ? e.target : null
        if (target?.closest('.portfolio-lightbox, .hrh-lightbox, [data-lenis-prevent]')) return

        // Ignore horizontal-dominant wheel gestures (e.g. carousel swipe / trackpad X)
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return

        const now = Date.now()
        const absY = Math.abs(e.deltaY)

        // Swallow wheel events during active snap or post-transition inertia cooldown
        if (isTransitioning || now < cooldownUntil) {
          e.preventDefault()
          lastWheelTime = now
          lastWheelAbs = absY
          return
        }

        const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1

        // Allow inner scrollable containers (modals, panels, tall overflow) to scroll to edge first
        if (canAncestorScroll(target, dir)) return

        // Allow #portfolio internal scroll story until its top/bottom edge
        const currentIdx = findActivePageIndexDesktop(window.scrollY)
        if (canScrollInternally(V4_PAGES[currentIdx], dir)) {
          lastWheelTime = now
          lastWheelAbs = absY
          return
        }

        // Inertia decay guard: ignore trailing momentum ticks after a snap
        const dt = now - lastWheelTime
        const isDecayingTail = dt < 460 && absY <= lastWheelAbs * 1.18 && absY < 45
        lastWheelTime = now
        lastWheelAbs = absY
        if (absY < Math.max(WHEEL_THRESHOLD, 22) || isDecayingTail) {
          e.preventDefault()
          return
        }

        const nextIdx = currentIdx + dir
        if (nextIdx < 0 || nextIdx >= V4_PAGES.length) return
        e.preventDefault()
        goToDesktop(nextIdx)
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (reduced || isIntroLocked() || isTransitioning || Date.now() < cooldownUntil) return
        if (document.querySelector('.portfolio-lightbox.show, .hrh-lightbox')) return
        const active = document.activeElement
        if (
          active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.tagName === 'SELECT' ||
            (active instanceof HTMLElement && active.isContentEditable))
        ) {
          return
        }
        const currentIdx = findActivePageIndexDesktop(window.scrollY)
        if (e.key === 'Home') {
          e.preventDefault()
          goToDesktop(0)
          return
        }
        if (e.key === 'End') {
          e.preventDefault()
          goToDesktop(V4_PAGES.length - 1)
          return
        }
        let dir: 1 | -1 | 0 = 0
        if (e.key === 'PageDown' || e.key === 'ArrowDown') dir = 1
        else if (e.key === 'PageUp' || e.key === 'ArrowUp') dir = -1
        else if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (active && (active.tagName === 'BUTTON' || active.tagName === 'A')) return
          dir = e.shiftKey ? -1 : 1
        }
        if (dir === 0) return
        if (canScrollInternally(V4_PAGES[currentIdx], dir)) return
        const nextIdx = currentIdx + dir
        if (nextIdx < 0 || nextIdx >= V4_PAGES.length) return
        e.preventDefault()
        goToDesktop(nextIdx)
      }

      const onDocumentClick = (e: MouseEvent) => {
        if (e.defaultPrevented) return
        const el = e.target instanceof Element ? e.target : null
        const anchor = el?.closest('a[href^="#"]') as HTMLAnchorElement | null
        if (!anchor) return
        const href = anchor.getAttribute('href')
        if (!href || href === '#') return
        if (goToDesktop(href)) e.preventDefault()
      }

      window.addEventListener('pointerdown', onPointerDown, { passive: true })
      window.addEventListener('pointerup', onPointerUp, { passive: true })
      window.addEventListener('pointercancel', onPointerUp, { passive: true })
      window.addEventListener('wheel', onWheel, { passive: false })
      window.addEventListener('keydown', onKeyDown)
      document.addEventListener('click', onDocumentClick)

      publishDesktop(findActivePageIndexDesktop(window.scrollY), { skipTransition: true })
      if (window.location.hash) {
        window.setTimeout(() => {
          if (!isIntroLocked()) goToDesktop(window.location.hash, { instant: true })
        }, 120)
      }

      return () => {
        window.clearTimeout(safetyTimer)
        if (unlockSafetyTimer !== null) window.clearTimeout(unlockSafetyTimer)
        if (resizeTimer !== null) window.clearTimeout(resizeTimer)
        window.removeEventListener('resize', onResizeOrZoom)
        window.visualViewport?.removeEventListener('resize', onResizeOrZoom)
        window.removeEventListener('pointerdown', onPointerDown)
        window.removeEventListener('pointerup', onPointerUp)
        window.removeEventListener('pointercancel', onPointerUp)
        window.removeEventListener('wheel', onWheel)
        window.removeEventListener('keydown', onKeyDown)
        window.removeEventListener('immszkyy:intro-done', syncIntroLock)
        window.removeEventListener('v3:intro-reveal', syncIntroLock)
        window.removeEventListener('v3:intro-done', syncIntroLock)
        document.removeEventListener('click', onDocumentClick)
        if (tickerFn) gsap.ticker.remove(tickerFn)
        if (lenis) {
          if (win.__v2Lenis === lenis) win.__v2Lenis = null
          lenis.destroy()
        }
        velocityFx?.destroy()
        tentangFx?.destroy()
        kontakFx?.destroy()
        transitionEngine?.destroy()
        delete win.__v4GoTo
        delete win.__v4GetPageIndex
        root.style.removeProperty('--v4-page-h')
        root.classList.remove('v4-snap-enabled', 'v4-snap-desktop', 'v4-snap-touch')
      }
    })

    return () => {
      mm.revert()
    }
  }, [])

  const currentPage = V4_PAGES[mobileState.idx] ?? V4_PAGES[0]
  const numStr = String(mobileState.idx + 1).padStart(2, '0')
  const totalStr = String(V4_PAGES.length).padStart(2, '0')

  return (
    <>
      {mobileState.active && !mobileState.introLocked && (
        <div
          className="v4m-counter"
          aria-live="polite"
          aria-label={`Halaman ${numStr} dari ${totalStr}: ${currentPage.label}`}
        >
          {numStr} / {totalStr} · {currentPage.label}
        </div>
      )}
      {DEBUG_SCROLL && <V4DebugOverlay />}
    </>
  )
}

export default V4PageSnap
