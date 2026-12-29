'use client'

import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  SCROLL_STYLES,
  createPageTransitionEngine,
  createVelocityFxController,
  pickNextScrollStyle,
  type PageTransitionEngine,
  type ScrollStyle,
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

const EDGE_EPS = 4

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
        : '#v4m-scroller parallax + proximity'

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

      // Measure floating bottom menu height only if visible (hidden on <768px where top MENU is used)
      let navRo: ResizeObserver | null = null
      const measureNav = () => {
        const navEl = document.querySelector<HTMLElement>('#tubelight-nav-root nav')
        const isShown = navEl && getComputedStyle(navEl).display !== 'none'
        const h = isShown ? Math.ceil(navEl.getBoundingClientRect().height) : 0
        root.style.setProperty('--v4m-nav-h', `${h > 20 ? h : 0}px`)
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

      // Mobile enter/leave + ambient FX (skipped when reduced motion active)
      let mobileFx: MobileFxController | null = null
      const ensureMobileFx = () => {
        if (!reduced && scroller && !mobileFx && !isIntroLocked()) {
          mobileFx = createMobileFx(scroller)
        }
      }

      // Smooth GPU parallax transition between #hero and #portfolio (replaces broken noise dissolve)
      const heroEl = document.getElementById('hero')
      const portfolioEl = document.getElementById('portfolio')
      const pageEls = V4_PAGES.map((p) => document.getElementById(p.elementId))
      const parallaxEls = {
        wordmark: heroEl?.querySelector<HTMLElement>('[data-build-slot="wordmark"]') ?? null,
        portrait: heroEl?.querySelector<HTMLElement>('[data-build-slot="portrait"]') ?? null,
        footer: heroEl?.querySelector<HTMLElement>('[data-mobile-hero-footer]') ?? null,
        portView: portfolioEl?.querySelector<HTMLElement>('.hrh-view') ?? null,
        portEyebrow: portfolioEl?.querySelector<HTMLElement>('.hrh-eyebrow') ?? null,
        portFoot: portfolioEl?.querySelector<HTMLElement>('.hrh-foot') ?? null,
      }
      const refreshParallaxEls = () => {
        if (!parallaxEls.wordmark && heroEl) {
          parallaxEls.wordmark = heroEl.querySelector<HTMLElement>('[data-build-slot="wordmark"]')
          parallaxEls.portrait = heroEl.querySelector<HTMLElement>('[data-build-slot="portrait"]')
          parallaxEls.footer = heroEl.querySelector<HTMLElement>('[data-mobile-hero-footer]')
        }
        if (!parallaxEls.portView && portfolioEl) {
          parallaxEls.portView = portfolioEl.querySelector<HTMLElement>('.hrh-view')
          parallaxEls.portEyebrow = portfolioEl.querySelector<HTMLElement>('.hrh-eyebrow')
          parallaxEls.portFoot = portfolioEl.querySelector<HTMLElement>('.hrh-foot')
        }
      }

      // Cache page layout metrics so scrolling never forces synchronous reflow
      let cachedVh = scroller?.clientHeight || window.innerHeight || 1
      let cachedHeroH = Math.max(1, heroEl?.offsetHeight || cachedVh)
      let cachedMaxScroll = scroller ? Math.max(0, scroller.scrollHeight - cachedVh) : 0
      let cachedPageTops: number[] = pageEls.map((el) => (el ? el.offsetTop : -1))
      const refreshMobileMetrics = () => {
        if (!scroller) return
        cachedVh = scroller.clientHeight || window.innerHeight || 1
        cachedHeroH = Math.max(1, heroEl?.offsetHeight || cachedVh)
        cachedMaxScroll = Math.max(0, scroller.scrollHeight - cachedVh)
        for (let i = 0; i < pageEls.length; i++) {
          cachedPageTops[i] = pageEls[i] ? pageEls[i]!.offsetTop : -1
        }
        refreshParallaxEls()
      }

      let parallaxActive = false
      const resetParallaxEls = () => {
        const els = parallaxEls
        if (els.wordmark) {
          els.wordmark.style.transform = ''
          els.wordmark.style.opacity = ''
          els.wordmark.style.willChange = ''
        }
        if (els.portrait) {
          els.portrait.style.transform = ''
          els.portrait.style.willChange = ''
        }
        if (els.footer) {
          els.footer.style.transform = ''
          els.footer.style.opacity = ''
          els.footer.style.willChange = ''
        }
        if (els.portView) {
          els.portView.style.transform = ''
          els.portView.style.willChange = ''
        }
        if (els.portEyebrow) {
          els.portEyebrow.style.transform = ''
        }
        if (els.portFoot) {
          els.portFoot.style.transform = ''
        }
        parallaxActive = false
      }

      const updateMobileParallax = (scrollTop: number) => {
        if (reduced || isIntroLocked() || !heroEl || !portfolioEl) return
        const rawP = scrollTop / cachedHeroH

        if (rawP >= 1.02) {
          if (parallaxActive) resetParallaxEls()
          return
        }

        const p = Math.max(0, Math.min(1, rawP))
        if (p <= 0.001) {
          if (parallaxActive) resetParallaxEls()
          return
        }

        const els = parallaxEls
        if (!parallaxActive) {
          refreshParallaxEls()
          parallaxActive = true
          if (els.wordmark) els.wordmark.style.willChange = 'transform, opacity'
          if (els.portrait) els.portrait.style.willChange = 'transform'
          if (els.footer) els.footer.style.willChange = 'transform, opacity'
          if (els.portView) els.portView.style.willChange = 'transform'
        }

        // Hero layers drift at different depths for smooth layered parallax
        if (els.wordmark) {
          els.wordmark.style.transform = `translate3d(0, ${(-p * 44).toFixed(2)}px, 0)`
          els.wordmark.style.opacity = (1 - p * 0.42).toFixed(3)
        }
        if (els.portrait) {
          const scale = 1 - p * 0.045
          els.portrait.style.transform = `translate3d(0, ${(p * 58).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
        }
        if (els.footer) {
          els.footer.style.transform = `translate3d(0, ${(-p * 26).toFixed(2)}px, 0)`
          els.footer.style.opacity = (1 - p * 0.6).toFixed(3)
        }

        // Portfolio stage content glides gently into place (never clips or hides PORTOFOLIO KARYA.)
        const portShift = (1 - p) * 34
        if (els.portView) {
          els.portView.style.transform = `translate3d(0, ${portShift.toFixed(2)}px, 0)`
        }
        if (els.portEyebrow) {
          els.portEyebrow.style.transform = `translate3d(0, ${(portShift * 0.7).toFixed(2)}px, 0)`
        }
        if (els.portFoot) {
          els.portFoot.style.transform = `translate3d(0, ${(portShift * 0.5).toFixed(2)}px, 0)`
        }
      }

      // Compute active mobile page accurately from cached offsets (0 reflow on swipe)
      const findActivePageIndexMobile = (scrollTop: number): number => {
        if (!scroller) return 0
        const probeY = scrollTop + cachedVh * 0.42
        let active = 0
        for (let i = 0; i < cachedPageTops.length; i++) {
          const top = cachedPageTops[i]
          if (top < 0) continue
          if (probeY >= top) active = i
        }
        if (cachedMaxScroll > 0 && scrollTop >= cachedMaxScroll - 24) {
          active = V4_PAGES.length - 1
        }
        return active
      }

      let lastMobileScrollTop = -1
      let scrollRaf = 0
      const onMobileScroll = () => {
        if (!scroller || scrollRaf) return
        scrollRaf = window.requestAnimationFrame(() => {
          scrollRaf = 0
          if (!scroller) return
          const st = scroller.scrollTop
          if (Math.abs(st - lastMobileScrollTop) < 0.25) return
          lastMobileScrollTop = st
          updateMobileParallax(st)
          const idx = findActivePageIndexMobile(st)
          const changed = emitPageChange(idx)
          if (changed !== -1) {
            setMobileState((prev) => ({ ...prev, idx }))
          }
        })
      }
      window.addEventListener('resize', refreshMobileMetrics, { passive: true })

      if (scroller) {
        scroller.addEventListener('scroll', onMobileScroll, { passive: true })
      }

      const syncIntroLock = () => {
        const locked = isIntroLocked()
        if (scroller) {
          scroller.classList.toggle('is-locked', locked)
        }
        if (!locked) {
          ensureMobileFx()
          refreshMobileMetrics()
          if (scroller) updateMobileParallax(scroller.scrollTop)
        }
        setMobileState({ active: true, idx: activeIndexRef.current, introLocked: locked })
      }
      syncIntroLock()
      refreshMobileMetrics()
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

      // Sync initial active state right after mount
      if (scroller) {
        const initialIdx = findActivePageIndexMobile(scroller.scrollTop)
        if (emitPageChange(initialIdx) !== -1) {
          setMobileState((prev) => ({ ...prev, idx: initialIdx }))
        }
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
        if (scrollRaf) window.cancelAnimationFrame(scrollRaf)
        scroller?.removeEventListener('scroll', onMobileScroll)
        resetParallaxEls()
        mobileFx?.destroy()
        mobileFx = null
        navRo?.disconnect()
        window.removeEventListener('resize', measureNav)
        window.removeEventListener('resize', refreshMobileMetrics)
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

      // Cache desktop page bounds so wheel/scroll handlers avoid per-frame layout thrash
      let desktopVh = Math.max(320, Math.round(window.innerHeight || 1))
      let desktopMaxScroll = 0
      let cachedDesktopBounds: Array<{ top: number; bottom: number; height: number } | null> = []
      const refreshDesktopBounds = () => {
        desktopVh = Math.max(320, Math.round(window.innerHeight || 1))
        desktopMaxScroll = Math.max(0, Math.round(document.documentElement.scrollHeight - desktopVh))
        cachedDesktopBounds = V4_PAGES.map((p) => getPageBoundsDesktop(p))
      }
      const getCachedBounds = (idx: number) => cachedDesktopBounds[idx] ?? getPageBoundsDesktop(V4_PAGES[idx])
      const findActivePageIndexCached = (scrollY: number): number => {
        const probeY = scrollY + desktopVh * 0.42
        let active = 0
        for (let i = 0; i < cachedDesktopBounds.length; i++) {
          const b = cachedDesktopBounds[i]
          if (!b) continue
          if (probeY >= b.top) active = i
        }
        if (desktopMaxScroll > 0 && scrollY >= desktopMaxScroll - 24) {
          active = V4_PAGES.length - 1
        }
        return active
      }
      refreshDesktopBounds()

      let isTransitioning = false
      let cooldownUntil = 0
      let wheelSum = 0
      let lastRawWheelTime = 0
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

      const easePower3InOut = (t: number): number =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

      const verifyExactSnap = (targetIdx: number, alignEnd = false) => {
        const page = V4_PAGES[targetIdx]
        if (!page) return
        const el = document.getElementById(page.elementId)
        if (!el) return
        const rect = el.getBoundingClientRect()
        const vh = Math.round(window.innerHeight)

        if (page.allowInternalScroll && alignEnd) {
          const endOffset = rect.bottom - vh
          if (Math.abs(endOffset) > 1) {
            const corrected = Math.round(window.scrollY + endOffset)
            const maxScroll = Math.max(
              0,
              Math.round(document.documentElement.scrollHeight - window.innerHeight)
            )
            const clamped = Math.max(0, Math.min(maxScroll, corrected))
            if (lenis) lenis.scrollTo(clamped, { immediate: true, force: true })
            window.scrollTo({ top: clamped, behavior: 'auto' })
          }
          return
        }

        // Allow #portfolio to rest anywhere inside its valid internal range
        if (page.allowInternalScroll) {
          const withinInner = rect.top <= 1 && rect.bottom >= vh - 1
          if (withinInner) return
        }

        const relTop = rect.top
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

      let lastScrollStyle: ScrollStyle | null = null

      const publishDesktop = (
        index: number,
        opts?: { skipTransition?: boolean; style?: ScrollStyle }
      ): ScrollStyle | null => {
        const prevIdx = emitPageChange(index)
        if (prevIdx === -1) return null
        if (!opts?.skipTransition && !isIntroLocked() && !reduced) {
          const safeIdx = Math.max(0, Math.min(V4_PAGES.length - 1, index))
          const fromId = V4_PAGES[prevIdx].elementId
          const toId = V4_PAGES[safeIdx].elementId
          const chosen =
            opts?.style ?? pickNextScrollStyle(fromId, toId, lastScrollStyle)
          lastScrollStyle = chosen
          transitionEngine?.transition(
            fromId,
            toId,
            safeIdx >= prevIdx ? 1 : -1,
            chosen
          )
          return chosen
        }
        return null
      }

      const goToDesktop = (
        target: number | string,
        opts?: { instant?: boolean; alignEnd?: boolean }
      ): boolean => {
        const targetIdx = resolveTargetIndex(target)
        if (targetIdx < 0) return false
        const page = V4_PAGES[targetIdx]
        const bounds = getPageBoundsDesktop(page)
        if (!bounds) return false

        const vh = Math.round(window.innerHeight || 1)
        const maxScroll = Math.max(
          0,
          Math.round(document.documentElement.scrollHeight - vh)
        )
        const rawDest =
          opts?.alignEnd && page.allowInternalScroll
            ? Math.max(bounds.top, bounds.bottom - vh)
            : bounds.top
        const destY = Math.round(Math.min(maxScroll, Math.max(0, rawDest)))

        const prevIdx = activeIndexRef.current
        const fromId = V4_PAGES[prevIdx]?.elementId ?? null
        const style = pickNextScrollStyle(fromId, page.elementId, lastScrollStyle)
        const styleCfg = SCROLL_STYLES[style]

        publishDesktop(targetIdx, {
          skipTransition: Boolean(opts?.instant),
          style,
        })

        if (reduced || opts?.instant) {
          if (lenis) lenis.scrollTo(destY, { immediate: true, force: true })
          window.scrollTo({ top: destY, behavior: 'auto' })
          if (!reduced) {
            verifyExactSnap(targetIdx, Boolean(opts?.alignEnd))
            if (!isIntroLocked()) {
              lastScrollStyle = style
              transitionEngine?.transition(null, page.elementId, 1, style)
            }
          }
          return true
        }

        if (lenis) {
          const t0 = performance.now()
          isTransitioning = true
          wheelSum = 0
          if (unlockSafetyTimer !== null) window.clearTimeout(unlockSafetyTimer)
          const finish = () => {
            if (!isTransitioning) return
            isTransitioning = false
            wheelSum = 0
            cooldownUntil = Date.now() + styleCfg.cooldownMs
            win.__v4LastTransitionMs = Math.round(performance.now() - t0)
            verifyExactSnap(targetIdx, Boolean(opts?.alignEnd))
            ScrollTrigger.update()
          }
          lenis.scrollTo(destY, {
            duration: styleCfg.duration,
            easing: styleCfg.easing,
            lock: true,
            force: true,
            onComplete: finish,
          })
          unlockSafetyTimer = window.setTimeout(
            finish,
            Math.round(styleCfg.duration * 1000) + 180
          )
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
          lerp: 0.14,
          wheelMultiplier: 0.9,
          prevent: (node) =>
            node instanceof HTMLElement &&
            (node.hasAttribute('data-lenis-prevent') ||
              Boolean(node.closest('[data-lenis-prevent]')) ||
              Boolean(node.closest('.portfolio-lightbox')) ||
              Boolean(node.closest('.hrh-lightbox'))),
        })

        win.__v2Lenis = lenis

        let lastDesktopScrollY = -1
        lenis.on('scroll', (e: { velocity?: number }) => {
          if (typeof e?.velocity === 'number') {
            velocityFx?.update(e.velocity)
            tentangFx?.updateVelocity(e.velocity)
          }
          ScrollTrigger.update()
          if (!isTransitioning) {
            const sy = window.scrollY
            if (Math.abs(sy - lastDesktopScrollY) > 0.5) {
              lastDesktopScrollY = sy
              publishDesktop(findActivePageIndexCached(sy))
            }
          }
        })

        tickerFn = (time: number) => lenis?.raf(time * 1000)
        gsap.ticker.add(tickerFn)
        gsap.ticker.lagSmoothing(500, 33)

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
            refreshDesktopBounds()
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
          refreshDesktopBounds()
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
          // Fast-path skip non-scrollable elements before calling getComputedStyle
          if (el.scrollHeight > el.clientHeight + EDGE_EPS) {
            const oy = getComputedStyle(el).overflowY
            if (oy === 'auto' || oy === 'scroll') {
              if (dir > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - EDGE_EPS) {
                return true
              }
              if (dir < 0 && el.scrollTop > EDGE_EPS) {
                return true
              }
            }
          }
          el = el.parentElement
        }
        return false
      }

      const canScrollInternally = (pageIdx: number, dir: 1 | -1): boolean => {
        const page = V4_PAGES[pageIdx]
        if (!page?.allowInternalScroll) return false
        const b = getCachedBounds(pageIdx)
        if (!b) return false
        const innerMax = b.bottom - desktopVh
        if (innerMax <= b.top + 8) return false
        const y = window.scrollY
        if (dir > 0 && y < innerMax - EDGE_EPS) return true
        if (dir < 0 && y > b.top + EDGE_EPS) return true
        return false
      }

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target instanceof HTMLElement ? e.target : null
        if (target?.closest('[data-build-slot="left-col"], .ea-book, .hrh-card, .hrh-rm-room')) {
          isPointerDragging = true
        }
      }
      const onPointerUp = () => {
        isPointerDragging = false
      }

      // CAPTURE phase intercepts wheel BEFORE Lenis so Lenis never double-scrolls ("kebablasan")
      const onWheel = (e: WheelEvent) => {
        if (root.classList.contains('v6-menu-open')) {
          e.preventDefault()
          e.stopPropagation()
          window.dispatchEvent(new Event('v6:request-close'))
          return
        }
        if (reduced || isIntroLocked() || isPointerDragging) return
        const target = e.target instanceof HTMLElement ? e.target : null
        if (target?.closest('.portfolio-lightbox, .hrh-lightbox, [data-lenis-prevent]')) return

        // Ignore horizontal-dominant wheel gestures (e.g. carousel swipe / trackpad X)
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return

        const now = Date.now()
        const absY = Math.abs(e.deltaY)
        const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1

        // Swallow wheel completely during active snap transition or short cooldown (stop Lenis too!)
        if (isTransitioning || now < cooldownUntil) {
          e.preventDefault()
          e.stopPropagation()
          wheelSum = 0
          return
        }

        // Allow inner scrollable containers (modals, panels, tall overflow) to scroll to edge first
        if (canAncestorScroll(target, dir)) return

        const currentIdx = findActivePageIndexCached(window.scrollY)

        // Inside #portfolio: let Lenis scroll smoothly within its bounds, clamped so it never blasts into #tentang
        if (canScrollInternally(currentIdx, dir)) {
          wheelSum = 0
          lastRawWheelTime = now
          const b = getCachedBounds(currentIdx)
          if (b && lenis) {
            const lenisTarget = (lenis as unknown as { targetScroll?: number }).targetScroll
            const base =
              typeof lenisTarget === 'number'
                ? dir > 0
                  ? Math.max(window.scrollY, lenisTarget)
                  : Math.min(window.scrollY, lenisTarget)
                : window.scrollY
            const projected = base + e.deltaY
            if (dir > 0 && projected > b.bottom - desktopVh) {
              e.preventDefault()
              e.stopPropagation()
              lenis.scrollTo(Math.round(b.bottom - desktopVh), {
                duration: 0.3,
                easing: easePower3InOut,
                force: true,
              })
            } else if (dir < 0 && projected < b.top) {
              e.preventDefault()
              e.stopPropagation()
              lenis.scrollTo(Math.round(b.top), {
                duration: 0.3,
                easing: easePower3InOut,
                force: true,
              })
            }
          }
          return
        }

        // Reset accumulator after a brief pause between separate gestures
        if (now - lastRawWheelTime > 120) {
          wheelSum = 0
        }
        lastRawWheelTime = now

        // Ignore only tiny residual momentum ticks right after cooldown ends
        const sinceCooldown = now - cooldownUntil
        if (sinceCooldown >= 0 && sinceCooldown < 90 && absY < 10) {
          e.preventDefault()
          e.stopPropagation()
          return
        }

        const nextIdx = currentIdx + dir
        if (nextIdx < 0 || nextIdx >= V4_PAGES.length) {
          e.preventDefault()
          e.stopPropagation()
          return
        }

        // Always prevent Lenis from running free momentum on snap pages!
        e.preventDefault()
        e.stopPropagation()

        wheelSum += e.deltaY
        if (Math.abs(wheelSum) < 22) return

        wheelSum = 0
        const goingUpIntoPortfolio =
          dir < 0 && Boolean(V4_PAGES[nextIdx]?.allowInternalScroll)
        goToDesktop(nextIdx, { alignEnd: goingUpIntoPortfolio })
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (root.classList.contains('v6-menu-open')) return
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
        if (canScrollInternally(currentIdx, dir)) return
        const nextIdx = currentIdx + dir
        if (nextIdx < 0 || nextIdx >= V4_PAGES.length) return
        e.preventDefault()
        const goingUpIntoPortfolio =
          dir < 0 && Boolean(V4_PAGES[nextIdx]?.allowInternalScroll)
        goToDesktop(nextIdx, { alignEnd: goingUpIntoPortfolio })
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
      window.addEventListener('wheel', onWheel, { passive: false, capture: true })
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
        window.removeEventListener('wheel', onWheel, { capture: true })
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
      {mobileState.active && !mobileState.introLocked && mobileState.idx > 0 && (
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
