'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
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
    href: string
    logoSrc?: string
  }
  cta?: {
    label: string
    href: string
  }
  visible?: boolean
  showProgress?: boolean
  syncScroll?: boolean
}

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
  const [scrollProgress, setScrollProgress] = useState(0)
  const clickLockUntilRef = useRef<number>(0)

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

  // Sync active tab with scroll position & update subtle progress hairline
  useEffect(() => {
    if (!syncScroll && !showProgress) return

    let rafId: number | null = null

    const updateOnScroll = () => {
      rafId = null
      const scrollY = window.scrollY
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )

      if (showProgress) {
        setScrollProgress(Math.min(1, Math.max(0, scrollY / maxScroll)))
      }

      if (syncScroll && Date.now() > clickLockUntilRef.current) {
        const probeY = scrollY + Math.min(260, window.innerHeight * 0.34)
        let currentName = items[0]?.name ?? ''

        for (let i = 0; i < items.length; i++) {
          const item = items[i]
          if (!item.url.startsWith('#')) continue
          const sectionId = item.url.slice(1)
          const el = document.getElementById(sectionId)
          if (!el) continue
          const top = el.getBoundingClientRect().top + scrollY
          if (probeY >= top) {
            currentName = item.name
          }
        }

        if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40) {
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

    const onV4PageChange = (e: Event) => {
      const detail = (e as CustomEvent<{ page?: { id?: string; navId?: string } }>).detail
      const pageId = detail?.page?.navId ?? detail?.page?.id
      if (!pageId) return
      const matched = items.find((item) => item.url.replace(/^#/, '') === pageId)
      if (matched) {
        setActiveTab((prev) => (prev === matched.name ? prev : matched.name))
      }
    }

    updateOnScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    window.addEventListener('v4:page-change', onV4PageChange)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('v4:page-change', onV4PageChange)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [items, showProgress, syncScroll])

  return (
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
        'fixed left-1/2 -translate-x-1/2 z-[95]',
        'bottom-[max(14px,env(safe-area-inset-bottom))] md:bottom-auto md:top-5',
        'max-w-[calc(100vw-20px)] font-[Poppins,sans-serif]',
        className
      )}
    >
      <div
        className={cn(
          'relative flex items-center gap-1 md:gap-2 rounded-full',
          'p-1.5 md:px-2.5 md:py-2',
          'bg-[linear-gradient(145deg,rgba(48,48,50,0.88),rgba(17,17,19,0.92))]',
          'border border-white/15',
          'shadow-[0_18px_46px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)]',
          'backdrop-blur-xl'
        )}
      >
        {/* Brand mark (desktop only — mobile keeps minimal hero header) */}
        {brand && (
          <>
            <a
              href={brand.href}
              onClick={(e) => handleNavigate(e, brand.href, items[0]?.name)}
              aria-label={brand.name}
              className={cn(
                'hidden md:inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer',
                'h-9 w-9 bg-white/5 border border-white/10',
                'transition-colors duration-200 hover:bg-white/12',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
              )}
            >
              {brand.logoSrc ? (
                <img
                  src={brand.logoSrc}
                  alt={brand.name}
                  width={22}
                  height={22}
                  decoding="async"
                  className="h-[22px] w-[22px] rounded-[5px] object-contain pointer-events-none"
                />
              ) : (
                <span className="text-[12px] font-bold tracking-tight text-white">
                  {brand.name.slice(0, 2)}
                </span>
              )}
            </a>
            <span
              aria-hidden="true"
              className="hidden md:block h-5 w-px bg-white/14 shrink-0"
            />
          </>
        )}

        {/* Tubelight Tabs */}
        <div className="flex items-center gap-0.5 md:gap-1">
          {items.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.name

            return (
              <a
                key={item.name}
                href={item.url}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleNavigate(e, item.url, item.name)}
                className={cn(
                  'relative flex flex-col md:flex-row items-center justify-center cursor-pointer touch-manipulation',
                  'rounded-full px-3 py-2 md:px-5 md:py-2.5',
                  'min-w-[64px] md:min-w-0 min-h-[46px] md:min-h-[38px]',
                  'text-[10px] leading-none md:text-[13.5px] md:leading-none font-medium tracking-[-0.01em] whitespace-nowrap shrink-0',
                  'transition-colors duration-200 select-none',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                  isActive
                    ? 'text-white'
                    : 'text-white/65 hover:text-white'
                )}
              >
                <span className="hidden md:inline relative z-10 pointer-events-none">
                  {item.name}
                </span>

                <span className="md:hidden relative z-10 flex flex-col items-center gap-1 pointer-events-none">
                  <Icon
                    size={17}
                    strokeWidth={isActive ? 2.4 : 1.9}
                    aria-hidden="true"
                  />
                  <span className="tracking-[0.01em] font-medium">
                    {item.mobileName ?? item.name}
                  </span>
                </span>

                {isActive && (
                  <motion.div
                    layoutId="tubelight-lamp"
                    className="pointer-events-none absolute inset-0 rounded-full bg-white/12 border border-white/18 z-0"
                    initial={false}
                    transition={
                      prefersReduced
                        ? { duration: 0.15 }
                        : { type: 'spring', stiffness: 320, damping: 30 }
                    }
                  >
                    {/* Glowing tubelight beam perched cleanly above active pill */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-[6px] md:-top-[8px] left-1/2 -translate-x-1/2 w-8 md:w-10 h-[3px] bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.95)]"
                    >
                      <div className="absolute w-14 h-6 bg-white/25 rounded-full blur-md -top-2 -left-2" />
                      <div className="absolute w-10 h-5 bg-white/30 rounded-full blur-md -top-1 left-0" />
                      <div className="absolute w-6 h-3.5 bg-white/45 rounded-full blur-sm top-0 left-2" />
                    </div>
                  </motion.div>
                )}
              </a>
            )
          })}
        </div>

        {/* Desktop compact white CTA pill */}
        {cta && (
          <>
            <span
              aria-hidden="true"
              className="hidden md:block h-5 w-px bg-white/14 shrink-0"
            />
            <a
              href={cta.href}
              onClick={(e) => handleNavigate(e, cta.href, items[items.length - 1]?.name)}
              className={cn(
                'hidden md:inline-flex items-center justify-center gap-1.5 rounded-full shrink-0 whitespace-nowrap cursor-pointer',
                'bg-white text-[#111111] h-9 px-5 text-[13px] font-semibold leading-none tracking-[-0.01em]',
                'transition-all duration-200 hover:scale-[1.03] hover:bg-[#ededed] active:scale-[0.98]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
              )}
            >
              <span className="pointer-events-none">{cta.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 pointer-events-none" aria-hidden="true" />
            </a>
          </>
        )}

        {/* Subtle GPU-accelerated scroll progress hairline tucked inside the bottom edge */}
        {showProgress && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 bottom-[2.5px] h-[1.5px] overflow-hidden rounded-full bg-white/8"
          >
            <div
              className="h-full w-full origin-left bg-white/80"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </div>
    </motion.nav>
  )
}
