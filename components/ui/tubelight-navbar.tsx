'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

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

  // Smooth scroll helper that plays nicely with both Lenis and native scrolling
  const handleNavigate = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, url: string, tabName?: string) => {
      if (tabName) {
        setActiveTab(tabName)
        clickLockUntilRef.current = Date.now() + 950
      }

      if (!url.startsWith('#')) return

      const id = url.slice(1)
      if (!id) {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
        return
      }

      const target = document.getElementById(id)
      if (target) {
        e.preventDefault()
        target.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        })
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

        // Near bottom of page, highlight the last section item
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

    updateOnScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [items, showProgress, syncScroll])

  return (
    <motion.nav
      aria-label="Navigasi utama"
      initial={false}
      animate={
        visible
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 12, pointerEvents: 'none' }
      }
      transition={{
        duration: prefersReduced ? 0.15 : 0.5,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        'fixed left-1/2 -translate-x-1/2 z-[95]',
        'bottom-[max(14px,env(safe-area-inset-bottom))] md:bottom-auto md:top-5',
        'max-w-[calc(100vw-20px)]',
        visible ? 'pointer-events-auto' : 'pointer-events-none',
        className
      )}
    >
      <div
        className={cn(
          'relative flex items-center gap-1 md:gap-1.5 rounded-full p-1.5',
          'bg-[linear-gradient(145deg,rgba(44,44,46,0.86),rgba(16,16,18,0.92))]',
          'border border-white/14',
          'shadow-[0_14px_38px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.1)]',
          'backdrop-blur-xl'
        )}
      >
        {/* Brand mark (desktop only — mobile shows clean top header inside hero) */}
        {brand && (
          <>
            <a
              href={brand.href}
              onClick={(e) => handleNavigate(e, brand.href, items[0]?.name)}
              aria-label={brand.name}
              className="hidden md:inline-flex items-center justify-center rounded-full pl-2.5 pr-2 py-1.5 shrink-0 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {brand.logoSrc ? (
                <img
                  src={brand.logoSrc}
                  alt={brand.name}
                  width={26}
                  height={26}
                  decoding="async"
                  className="h-[24px] w-[24px] rounded-[6px] object-contain"
                />
              ) : (
                <span className="text-[13px] font-bold tracking-tight text-white">
                  {brand.name}
                </span>
              )}
            </a>
            <span
              aria-hidden="true"
              className="hidden md:block h-5 w-px bg-white/12 mx-0.5 shrink-0"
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
                  'relative flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-1.5',
                  'rounded-full px-3.5 py-2 md:px-5 md:py-2',
                  'min-w-[66px] md:min-w-0 min-h-[46px] md:min-h-0',
                  'text-[10px] leading-none md:text-[13.5px] font-medium whitespace-nowrap shrink-0',
                  'transition-colors duration-200 select-none',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
                  isActive
                    ? 'text-white'
                    : 'text-white/65 hover:text-white'
                )}
              >
                <span className="hidden md:inline relative z-10">
                  {item.name}
                </span>

                <span className="md:hidden relative z-10 flex flex-col items-center gap-1">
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
                    className="absolute inset-0 rounded-full bg-white/10 border border-white/14 -z-0"
                    initial={false}
                    transition={
                      prefersReduced
                        ? { duration: 0.15 }
                        : { type: 'spring', stiffness: 320, damping: 30 }
                    }
                  >
                    {/* Glowing tubelight beam */}
                    <div
                      aria-hidden="true"
                      className="absolute -top-[5px] md:-top-[6px] left-1/2 -translate-x-1/2 w-8 md:w-9 h-[3px] bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.95)]"
                    >
                      <div className="absolute w-14 h-6 bg-white/25 rounded-full blur-md -top-2 -left-3" />
                      <div className="absolute w-9 h-5 bg-white/30 rounded-full blur-md -top-1 left-0" />
                      <div className="absolute w-5 h-3.5 bg-white/45 rounded-full blur-sm top-0 left-2" />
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
              className="hidden md:block h-5 w-px bg-white/12 mx-0.5 shrink-0"
            />
            <a
              href={cta.href}
              onClick={(e) => handleNavigate(e, cta.href, items[items.length - 1]?.name)}
              className={cn(
                'hidden md:inline-flex items-center gap-1 rounded-full shrink-0 whitespace-nowrap',
                'bg-white text-[#111111] px-4 py-2 text-[13px] font-semibold leading-none',
                'transition-transform duration-200 hover:scale-[1.03] hover:bg-[#ececec]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
              )}
            >
              <span>{cta.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </>
        )}

        {/* Subtle GPU-accelerated scroll progress line tucked inside the pill */}
        {showProgress && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 bottom-[2px] h-[1.5px] overflow-hidden rounded-full bg-white/8"
          >
            <div
              className="h-full w-full origin-left bg-white/75"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </div>
    </motion.nav>
  )
}
