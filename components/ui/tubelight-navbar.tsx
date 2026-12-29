'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type ScrollTargetLenis = {
  scrollTo?: (
    target: string | number | HTMLElement,
    options?: { offset?: number; duration?: number; immediate?: boolean }
  ) => void
}

export interface NavItem {
  name: string
  mobileName?: string
  url: string
  icon: LucideIcon
}

export interface NavBarProps {
  items: NavItem[]
  className?: string
  brand?: {
    name: string
    subtitle?: string
    href: string
    logoSrc?: string
    mobileLogoSrc?: string
  }
  cta?: {
    label: string
    href: string
  }
  visible?: boolean
  showProgress?: boolean
  syncScroll?: boolean
}

const MOBILE_WHATSAPP_URL =
  'https://wa.me/6281586917099?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.'
const MOBILE_INSTAGRAM_URL = 'https://www.instagram.com/izmedtzz/'
const MOBILE_EMAIL = 'immszkyy@gmail.com'

export function NavBar({
  items,
  className,
  brand,
  cta,
  visible = true,
  showProgress = true,
  syncScroll = true,
}: NavBarProps) {
  const prefersReduced = useReducedMotion()
  const [activeTab, setActiveTab] = useState(items[0]?.name ?? '')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const progressFillRef = useRef<HTMLDivElement | null>(null)
  const clickLockUntilRef = useRef<number>(0)
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null)
  const firstMenuLinkRef = useRef<HTMLAnchorElement | null>(null)

  // Smooth scroll helper synced with existing window.__v2Lenis (falls back to native scroll)
  const handleNavigate = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, url: string, tabName?: string) => {
      if (tabName) {
        setActiveTab(tabName)
        clickLockUntilRef.current = Date.now() + 1000
      }

      if (!url.startsWith('#')) return

      const v4GoTo = (
        window as unknown as { __v4GoTo?: (target: number | string) => boolean }
      ).__v4GoTo
      const lenis = (window as unknown as { __v2Lenis?: ScrollTargetLenis | null }).__v2Lenis
      const id = url.slice(1)

      if (v4GoTo) {
        const handled = v4GoTo(id || 'hero')
        if (handled) {
          e.preventDefault()
          e.stopPropagation()
          return
        }
      }

      if (!id || id === 'hero') {
        e.preventDefault()
        e.stopPropagation()
        if (lenis?.scrollTo) {
          lenis.scrollTo(0, { duration: prefersReduced ? 0 : 0.95 })
        } else {
          window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
        }
        return
      }

      const target =
        id === 'kontak'
          ? (document.getElementById('penutup') ?? document.getElementById(id))
          : document.getElementById(id)

      if (target) {
        e.preventDefault()
        e.stopPropagation()
        if (lenis?.scrollTo) {
          const maxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - (window.innerHeight || 1)
          )
          const destY = Math.min(
            maxScroll,
            Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY))
          )
          lenis.scrollTo(id === 'kontak' ? destY : target, {
            offset: 0,
            duration: prefersReduced ? 0 : 1.0,
          })
        } else {
          target.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          })
        }
      }
    },
    [prefersReduced]
  )

  const closeMobileMenu = useCallback((restoreFocus = false) => {
    setMobileMenuOpen(false)
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        menuTriggerRef.current?.focus({ preventScroll: true })
      })
    }
  }, [])

  // Keyboard Escape & focus handling for mobile menu drawer
  useEffect(() => {
    if (!mobileMenuOpen) return
    const raf = window.requestAnimationFrame(() => {
      firstMenuLinkRef.current?.focus({ preventScroll: true })
    })
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeMobileMenu(true)
      }
    }
    const onResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [mobileMenuOpen, closeMobileMenu])

  // Sync active tab with scroll position & update subtle progress hairline
  useEffect(() => {
    if (!syncScroll && !showProgress) return

    let rafId: number | null = null
    let cachedMaxScroll = 1
    let cachedVh = window.innerHeight || 1
    let cachedSectionTops: Array<{ name: string; top: number }> = []

    const refreshMetrics = () => {
      cachedVh = window.innerHeight || 1
      cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh)
      const sy = window.scrollY
      cachedSectionTops = []
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (!item.url.startsWith('#')) continue
        const el = document.getElementById(item.url.slice(1))
        if (!el) continue
        cachedSectionTops.push({
          name: item.name,
          top: el.getBoundingClientRect().top + sy,
        })
      }
    }

    const updateOnScroll = () => {
      rafId = null
      const scrollY = window.scrollY

      if (showProgress && progressFillRef.current) {
        const ratio = Math.min(1, Math.max(0, scrollY / cachedMaxScroll))
        progressFillRef.current.style.transform = `scaleX(${ratio})`
      }

      if (syncScroll && Date.now() > clickLockUntilRef.current && cachedSectionTops.length > 0) {
        const probeY = scrollY + Math.min(260, cachedVh * 0.34)
        let currentName = items[0]?.name ?? ''

        for (let i = 0; i < cachedSectionTops.length; i++) {
          if (probeY >= cachedSectionTops[i].top) {
            currentName = cachedSectionTops[i].name
          }
        }

        if (scrollY >= cachedMaxScroll - 40) {
          currentName = items[items.length - 1]?.name ?? currentName
        }

        setActiveTab((prev) => (prev === currentName ? prev : currentName))
      }
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateOnScroll)
      }
    }

    const onResize = () => {
      refreshMetrics()
      onScroll()
    }

    const onV4PageChange = (e: Event) => {
      const detail = (e as CustomEvent<{ page?: { id?: string; navId?: string } }>).detail
      const pageId = detail?.page?.navId ?? detail?.page?.id
      if (!pageId) return
      const matched = items.find((item) => item.url.replace(/^#/, '') === pageId)
      if (matched) {
        setActiveTab((prev) => (prev === matched.name ? prev : matched.name))
      }
    }

    refreshMetrics()
    updateOnScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('immszkyy:intro-done', onResize, { passive: true })
    window.addEventListener('v4:page-change', onV4PageChange)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('immszkyy:intro-done', onResize)
      window.removeEventListener('v4:page-change', onV4PageChange)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [items, showProgress, syncScroll])

  return (
    <>
      {/* DESKTOP: Top floating metallic pill navbar (100% preserved on >=768px) */}
      <motion.nav
        aria-label="Navigasi utama"
        initial={false}
        animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{
          duration: prefersReduced ? 0.15 : 0.45,
          ease: [0.16, 1, 0.3, 1],
        }}
        style={{ pointerEvents: visible ? 'auto' : 'none' }}
        className={cn(
          'hidden md:block fixed left-1/2 -translate-x-1/2 top-5 z-[95]',
          'max-w-[calc(100vw-20px)] font-[Poppins,sans-serif]',
          className
        )}
      >
        <div
          className={cn(
            'relative flex items-center gap-2 rounded-full',
            'px-2.5 py-2',
            'bg-[#19191b]/95',
            'border border-[#ededed]/10',
            'shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
            'backdrop-blur-md'
          )}
        >
          {brand && (
            <>
              <a
                href={brand.href}
                onClick={(e) => handleNavigate(e, brand.href, items[0]?.name)}
                aria-label={brand.name}
                className={cn(
                  'inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer',
                  'h-9 w-9 bg-white/5 border border-white/10',
                  'transition-colors duration-200 hover:bg-white/12',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
                )}
              >
                {brand.mobileLogoSrc || brand.logoSrc ? (
                  <picture className="contents pointer-events-none">
                    {brand.mobileLogoSrc && brand.logoSrc && (
                      <source media="(min-width: 768px)" srcSet={brand.logoSrc} />
                    )}
                    <img
                      src={brand.mobileLogoSrc ?? brand.logoSrc}
                      alt={brand.name}
                      width={22}
                      height={22}
                      decoding="async"
                      className="h-[22px] w-[22px] object-contain pointer-events-none rounded-[5px]"
                    />
                  </picture>
                ) : (
                  <span className="text-[12px] font-bold tracking-tight text-white">
                    {brand.name.slice(0, 2)}
                  </span>
                )}
              </a>
              <span aria-hidden="true" className="block h-5 w-px bg-white/14 shrink-0" />
            </>
          )}

          {/* Tubelight Tabs */}
          <div className="flex items-center gap-1">
            {items.map((item) => {
              const isActive = activeTab === item.name

              return (
                <a
                  key={item.name}
                  href={item.url}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => handleNavigate(e, item.url, item.name)}
                  className={cn(
                    'relative flex flex-row items-center justify-center cursor-pointer',
                    'rounded-full px-4 py-2 min-h-[36px]',
                    'text-[14px] leading-none font-medium tracking-normal whitespace-nowrap shrink-0',
                    'transition-colors duration-150 select-none',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ededed]',
                    isActive ? 'text-[#ededed]' : 'text-[#a1a1a6] hover:text-[#ededed]'
                  )}
                >
                  <span className="relative z-10 pointer-events-none">{item.name}</span>

                  {isActive && (
                    <motion.div
                      layoutId="tubelight-lamp"
                      className="pointer-events-none absolute inset-0 rounded-full bg-white/12 border border-white/18 z-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                      initial={false}
                      transition={
                        prefersReduced
                          ? { duration: 0.15 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                    >
                      <div className="pointer-events-none absolute -top-[9px] left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,0.95),0_4px_20px_rgba(255,255,255,0.55)]">
                        <div className="absolute -top-2 -left-2 w-14 h-6 rounded-full bg-white/25 blur-md" />
                        <div className="absolute -top-1 left-0 w-10 h-5 rounded-full bg-white/30 blur-sm" />
                        <div className="absolute top-0 left-2 w-6 h-4 rounded-full bg-white/40 blur-[6px]" />
                      </div>
                    </motion.div>
                  )}
                </a>
              )
            })}
          </div>

          {cta && (
            <>
              <span aria-hidden="true" className="block h-5 w-px bg-[#ededed]/10 shrink-0" />
              <a
                href={cta.href}
                onClick={(e) => handleNavigate(e, cta.href, items[items.length - 1]?.name)}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-full shrink-0 whitespace-nowrap cursor-pointer',
                  'bg-[#ededed] text-[#141415] h-9 px-4 text-[13px] font-medium leading-none tracking-normal',
                  'transition-colors duration-150 hover:bg-white active:scale-[0.98]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ededed]'
                )}
              >
                <span className="pointer-events-none">{cta.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 pointer-events-none" aria-hidden="true" />
              </a>
            </>
          )}

          {showProgress && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 bottom-[2.5px] h-[1.5px] overflow-hidden rounded-full bg-white/8"
            >
              <div
                ref={progressFillRef}
                className="h-full w-full origin-left bg-white/80"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          )}
        </div>
      </motion.nav>

      {/* MOBILE (<768px): Minimal top header (Logo + IMMSZKYY left | MENU = right), zero bottom navbar */}
      <motion.header
        aria-label="Header seluler Immszkyy"
        initial={false}
        animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
        transition={{
          duration: prefersReduced ? 0.15 : 0.4,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="md:hidden fixed top-0 inset-x-0 z-[95] pointer-events-none font-[Poppins,sans-serif]"
      >
        <div className="bg-gradient-to-b from-[#0b0b0e]/85 via-[#0b0b0e]/40 to-transparent px-4 pt-[max(10px,env(safe-area-inset-top))] pb-3 flex items-center justify-between">
          {/* Top-left red-circle brand lockup: intro-logo + IMMSZKYY */}
          <a
            href={brand?.href ?? '#hero'}
            onClick={(e) => {
              closeMobileMenu()
              handleNavigate(e, brand?.href ?? '#hero', items[0]?.name)
            }}
            aria-label={`${brand?.name ?? 'IMMSZKYY'} ke atas`}
            className={cn(
              visible ? 'pointer-events-auto' : 'pointer-events-none',
              'inline-flex items-center gap-2.5 min-h-[44px] pr-2 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            )}
          >
            {(brand?.mobileLogoSrc || brand?.logoSrc) && (
              <img
                src={brand.mobileLogoSrc ?? brand.logoSrc}
                alt=""
                width={28}
                height={28}
                decoding="async"
                className="h-7 w-7 object-contain shrink-0 pointer-events-none"
              />
            )}
            <span className="flex flex-col leading-none">
              <span className="text-[14px] font-medium tracking-normal text-[#ededed]">
                {brand?.name ?? 'Immszkyy'}
              </span>
              <span className="mt-[3px] font-['IBM_Plex_Mono',monospace] text-[10px] tracking-[0.02em] text-[#85858b]">
                Visual studio
              </span>
            </span>
          </a>

          {/* Top-right clean MENU = button */}
          <button
            ref={menuTriggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-studio-menu"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className={cn(
              visible ? 'pointer-events-auto' : 'pointer-events-none',
              'inline-flex items-center gap-2.5 min-h-[44px] min-w-[44px] pl-3 pr-1 text-white touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            )}
          >
            <span className="font-['IBM_Plex_Mono',monospace] text-[11px] font-medium tracking-[0.16em] text-white/90 uppercase">
              {mobileMenuOpen ? 'TUTUP' : 'MENU'}
            </span>
            <span
              aria-hidden="true"
              className="relative flex h-3 w-5 flex-col justify-between"
            >
              <span
                className={cn(
                  'block h-[1.5px] w-full bg-white transition-transform duration-200 origin-center',
                  mobileMenuOpen && 'translate-y-[5.25px] rotate-45'
                )}
              />
              <span
                className={cn(
                  'block h-[1.5px] w-full bg-white transition-transform duration-200 origin-center',
                  mobileMenuOpen && '-translate-y-[5.25px] -rotate-45'
                )}
              />
            </span>
          </button>
        </div>
      </motion.header>

      {/* MOBILE FULL-SCREEN NAVIGATION OVERLAY */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-studio-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi Immszkyy"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.12 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden fixed inset-0 z-[98] flex flex-col justify-between bg-[#0a0a0d]/96 backdrop-blur-xl px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] font-[Poppins,sans-serif] pointer-events-auto"
          >
            {/* Overlay Top Bar */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 min-h-[44px]">
                {(brand?.mobileLogoSrc || brand?.logoSrc) && (
                  <img
                    src={brand.mobileLogoSrc ?? brand.logoSrc}
                    alt=""
                    width={28}
                    height={28}
                    decoding="async"
                    className="h-7 w-7 object-contain shrink-0"
                  />
                )}
                <span className="flex flex-col leading-none">
                  <span className="text-[13.5px] font-extrabold tracking-[-0.02em] text-white uppercase">
                    {brand?.name ?? 'IMMSZKYY'}
                  </span>
                  <span className="mt-[3px] font-['IBM_Plex_Mono',monospace] text-[8.5px] tracking-[0.2em] text-white/60 uppercase">
                    NAVIGASI
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => closeMobileMenu(true)}
                aria-label="Tutup menu navigasi"
                className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] pl-3 pr-1 text-white touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span className="font-['IBM_Plex_Mono',monospace] text-[11px] font-medium tracking-[0.16em] text-white/90 uppercase">
                  TUTUP
                </span>
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Section Links */}
            <nav aria-label="Daftar halaman" className="my-auto flex flex-col divide-y divide-white/10">
              {items.map((item, idx) => {
                const isActive = activeTab === item.name
                const num = String(idx + 1).padStart(2, '0')
                return (
                  <a
                    key={item.name}
                    ref={idx === 0 ? firstMenuLinkRef : undefined}
                    href={item.url}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      closeMobileMenu()
                      handleNavigate(e, item.url, item.name)
                    }}
                    className={cn(
                      'group flex items-center justify-between py-4 min-h-[56px] touch-manipulation',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                      isActive ? 'text-white' : 'text-white/70 hover:text-white'
                    )}
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-['IBM_Plex_Mono',monospace] text-[11px] tracking-[0.14em] text-white/45">
                        {num}
                      </span>
                      <span className="text-[28px] font-extrabold tracking-[-0.03em] leading-none uppercase">
                        {item.name}
                      </span>
                    </span>
                    <ArrowUpRight
                      className={cn(
                        'h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                        isActive ? 'text-white' : 'text-white/40'
                      )}
                      aria-hidden="true"
                    />
                  </a>
                )
              })}
            </nav>

            {/* Primary Order CTA + Direct Links */}
            <div className="space-y-4 border-t border-white/12 pt-5">
              <a
                href={MOBILE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => closeMobileMenu()}
                className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-[13.5px] font-bold tracking-[-0.01em] text-[#0d0d10] transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Order Desain via WhatsApp</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <div className="flex items-center justify-between gap-4 font-['IBM_Plex_Mono',monospace] text-[11px] text-white/65">
                <a
                  href={MOBILE_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => closeMobileMenu()}
                  className="inline-flex min-h-[40px] items-center gap-1 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={`mailto:${MOBILE_EMAIL}`}
                  onClick={() => closeMobileMenu()}
                  className="inline-flex min-h-[40px] items-center hover:text-white focus-visible:outline-2 focus-visible:outline-white"
                >
                  {MOBILE_EMAIL}
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

