'use client'

/**
 * Elias editorial hero adapted seamlessly to Immszkyy's dark monochrome studio identity:
 * giant solid + outlined display name, studio-lit cut-out portrait, interactive 3D
 * portfolio folio showcase, self-writing dark-glass studio brief, floating dark pill
 * navbar, and cohesive monochrome cursor.
 *
 * Dependencies: motion (motion/react), lucide-react
 */

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import type { Transition } from 'motion/react'
import { ArrowRightIcon, ArrowUpRightIcon, MenuIcon, XIcon } from 'lucide-react'
import LiveCursorPageBuilder from '@/components/ui/live-cursor-builder-intro'
import { ParticleAgent, type ParticleAgentState } from '@/components/ui/particle-agent'
import { SpidermanPortraitReveal } from '@/components/ui/spiderman-portrait-reveal'

const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ')

/* ------------------------------ Props ------------------------------ */

export interface EliasNavItem {
  label: string
  href: string
  active?: boolean
}

export interface EliasBook {
  title: string
  subtitle: string
  year: string
  excerpt: string
  coverBg: string
  coverFg: string
  accent?: string
  image?: string
  href?: string
  detail?: string
}

export interface EliasLetterNote {
  date: string
  body: string
  signoff: string
}

export interface EliasSocialLink {
  label: string
  href: string
}

export interface EliasProps {
  brand?: {
    name: string
    href?: string
    logoSrc?: string
  }
  navStatus?: {
    label: string
    detail?: string
  }
  navLinks?: {
    left: EliasNavItem[]
    right: EliasNavItem[]
  }
  navCta?: {
    label: string
    href: string
  }
  name?: {
    first: string
    last: string
  }
  portrait?: {
    src: string
    alt: string
    width?: number
    height?: number
  }
  intro?: {
    roles: string[]
    headline: string[]
    description: string
  }
  books?: EliasBook[]
  bookCard?: {
    href?: string
    open?: string
    close?: string
    folio?: string
    ctaLabel?: string
  }
  letter?: {
    heading: string
    stamp: string
    postmark: string
    seal: string
    sealLogoSrc?: string
    sealing: string
    counterLabel: string
    notes: EliasLetterNote[]
  }
  socialLinks?: EliasSocialLink[]
  skipSplash?: boolean
  started?: boolean
  enableCursorBuild?: boolean
  className?: string
}

/* ------------------------------ Defaults ------------------------------ */

const DEFAULT_BRAND = {
  name: 'IMMSZKYY',
  href: '#hero',
  logoSrc: './assets/Logo-navbar.webp',
}
const DEFAULT_STATUS = { label: 'OPEN COMMISSION', detail: '2026' }
const DEFAULT_NAV_LINKS = {
  left: [
    { label: 'Home', href: '#hero', active: true },
    { label: 'Portofolio', href: '#portfolio' },
  ],
  right: [
    { label: 'Kontak', href: '#kontak' },
  ],
}
const DEFAULT_NAV_CTA = { label: '@immszkyy', href: '#kontak' }
const DEFAULT_NAME = { first: 'IMMS', last: 'ZKYY' }
const DEFAULT_PORTRAIT = {
  src: './assets/hero-portrait.webp',
  alt: 'Immszkyy — Desainer Grafis',
  width: 733,
  height: 1099,
}
const DEFAULT_INTRO = {
  roles: ['DESAINER GRAFIS', 'VISUAL CREATOR'],
  headline: ['Desain visual', 'modern & kreatif', 'untuk brand Anda.'],
  description:
    'Pengalaman lebih dari 2 tahun mendesain visual modern, kreatif, dan berorientasi hasil bagi brand, bisnis, serta content creator.',
}
const DEFAULT_BOOKS: EliasBook[] = [
  {
    title: 'Poster Produk',
    subtitle: 'Commercial Visual',
    year: 'ED. 01',
    excerpt:
      'Komposisi visual tajam untuk menonjolkan produk, promo, dan kampanye jualan agar langsung menarik perhatian audiens.',
    detail: 'Mulai Rp20.000 · Estimasi 1–2 hari',
    coverBg: '#1d1d1d',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: './assets/poster-produk1.webp',
    href: '#portfolio',
  },
  {
    title: 'Feed Instagram',
    subtitle: 'Social Media Grid',
    year: 'ED. 02',
    excerpt:
      'Tampilan feed dan carousel konsisten dengan hirarki tipografi rapi supaya identitas akun tampil lebih kredibel.',
    detail: 'Revisi cepat · Format siap upload',
    coverBg: '#222222',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: './assets/Feed-1.webp',
    href: '#portfolio',
  },
  {
    title: 'Clothing & Merch',
    subtitle: 'Apparel Graphic',
    year: 'ED. 03',
    excerpt:
      'Artwork grafis berkarakter untuk kaos, hoodie, dan merchandise brand lokal dengan detail siap cetak resolusi tinggi.',
    detail: 'High-res print ready · Original layout',
    coverBg: '#1a1a1a',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: './assets/clothing1.webp',
    href: '#portfolio',
  },
  {
    title: 'Thumbnail & Banner',
    subtitle: 'Creator Visuals',
    year: 'ED. 04',
    excerpt:
      'Visual kontras tinggi yang mudah terbaca di layar kecil untuk mendongkrak CTR konten YouTube, stream, dan channel.',
    detail: 'Click-worthy · Fast turnaround',
    coverBg: '#202020',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: './assets/thumbnail1.webp',
    href: '#portfolio',
  },
]
const DEFAULT_BOOK_CARD = {
  href: '#portfolio',
  open: 'Klik kartu untuk buka preview',
  close: 'Tutup & lihat layanan berikutnya',
  folio: '01',
  ctaLabel: 'Lihat Portofolio',
}
const DEFAULT_LETTER = {
  heading: 'Halo Klien,',
  stamp: 'OPEN ORDER',
  postmark: 'IMMSZKYY',
  seal: 'IZ',
  sealLogoSrc: './assets/Logo-navbar.webp',
  sealing: 'Siap dikerjakan',
  counterLabel: 'Brief',
  notes: [
    {
      date: 'CATATAN STUDIO — 01',
      body: 'Setiap desain dimulai dari tujuan brand Anda. Kirim referensi singkat, saya bantu wujudkan visual yang tajam dan berkelas.',
      signoff: '— Immszkyy',
    },
    {
      date: 'CATATAN STUDIO — 02',
      body: 'Mulai dari Rp20.000 per desain, estimasi pengerjaan 1–2 hari kerja dengan revisi fleksibel sampai hasilnya pas di hati.',
      signoff: '— Paket Basic s/d Premium',
    },
    {
      date: 'CATATAN STUDIO — 03',
      body: 'Butuh poster produk, feed Instagram, grafis clothing, atau thumbnail? Klik Order Now untuk langsung mulai diskusi brief.',
      signoff: '— Fast Response WA & IG',
    },
  ],
}
const DEFAULT_SOCIAL: EliasSocialLink[] = [
  { label: 'Instagram', href: 'https://www.instagram.com/izmedtzz/' },
  {
    label: 'WhatsApp',
    href: 'https://wa.me/6281586917099?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.',
  },
]

/* ------------------------------ Scoped Styles ------------------------------ */

const BLOCK_CSS = `
[data-slot="elias"] {
  --color-ea-page: transparent;
  --color-ea-ink: #ffffff;
  --color-ea-silver: #d8d8d8;
  --color-ea-muted: #9d9d9d;
  --color-ea-line: rgba(255, 255, 255, 0.11);
  --color-ea-accent: #ffffff;
  --font-ea-display: 'Poppins', 'Inter', system-ui, -apple-system, sans-serif;
  --font-ea-sans: 'Poppins', 'Figtree', system-ui, -apple-system, sans-serif;
  --font-ea-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;

  position: relative;
  width: 100%;
  background-color: var(--color-ea-page);
  color: var(--color-ea-ink);
  font-family: var(--font-ea-sans);
  overflow: hidden;
  isolation: isolate;
}

[data-slot="elias"] *,
[data-slot="elias"] *::before,
[data-slot="elias"] *::after {
  box-sizing: border-box;
}

/* Studio rim-light spotlight behind the portrait so dark jacket separates crisply from charcoal grid */
[data-slot="elias"]::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(circle at 50% 54%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.055) 28%, transparent 58%),
    radial-gradient(circle at 18% 18%, rgba(255, 255, 255, 0.05), transparent 44%),
    radial-gradient(circle at 84% 78%, rgba(255, 255, 255, 0.04), transparent 46%);
}

[data-slot="elias"] .ea-display {
  font-family: var(--font-ea-display);
}

[data-slot="elias"] .ea-mono {
  font-family: var(--font-ea-mono);
  font-variant-numeric: tabular-nums;
}

/* Signature Immszkyy Dark Metallic Surface (matches navbar, contact cards & testimonials) */
[data-slot="elias"] .ea-pill-nav {
  background: linear-gradient(145deg, rgba(64, 63, 63, 0.92), rgba(26, 26, 26, 0.94));
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow:
    0 12px 34px rgba(0, 0, 0, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

[data-slot="elias"] .ea-glass-card {
  background: linear-gradient(145deg, rgba(58, 58, 58, 0.72), rgba(24, 24, 24, 0.92));
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow:
    0 24px 54px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* Giant Wordmark */
[data-slot="elias"] .ea-wordmark-solid {
  font-family: var(--font-ea-display);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.86;
  user-select: none;
  text-shadow: 0 16px 46px rgba(0, 0, 0, 0.42);
}

[data-slot="elias"] .ea-wordmark-hollow {
  font-family: var(--font-ea-display);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.86;
  color: rgba(255, 255, 255, 0.05);
  -webkit-text-stroke: 2px rgba(255, 255, 255, 0.78);
  user-select: none;
}

[data-slot="elias"] .ea-wordmark-outline {
  font-family: var(--font-ea-display);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.86;
  color: transparent;
  -webkit-text-stroke: 1.4px var(--ea-stroke-color, rgba(255, 255, 255, 0.24));
  user-select: none;
}

/* 3D Interactive Portfolio Folio */
[data-slot="elias"] .ea-book-scene {
  perspective: 1400px;
}

[data-slot="elias"] .ea-book-body {
  position: relative;
  transform-style: preserve-3d;
}

[data-slot="elias"] .ea-book-cover {
  transform-origin: left center;
  transform-style: preserve-3d;
  backface-visibility: visible;
  transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease;
}

[data-slot="elias"] .ea-book-cover[data-open="true"] {
  transform: rotateY(-136deg);
}

[data-slot="elias"] .ea-book-face-front {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background: linear-gradient(145deg, #3b3b3b 0%, #242424 46%, #141414 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 22px 46px rgba(0, 0, 0, 0.56),
    inset 0 1px 0 rgba(255, 255, 255, 0.11);
}

[data-slot="elias"] .ea-book-face-back {
  transform: rotateY(180deg);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background: linear-gradient(145deg, #272727, #161616);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Subtle ruled lines on dark-glass Studio Brief card */
[data-slot="elias"] .ea-letter-paper {
  background-image:
    linear-gradient(145deg, rgba(58, 58, 58, 0.74), rgba(24, 24, 24, 0.92)),
    linear-gradient(
      to bottom,
      transparent calc(100% - 1px),
      rgba(255, 255, 255, 0.045) 100%
    );
  background-size: 100% 100%, 100% 28px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow:
    0 24px 54px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

@keyframes eaCaretBlink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

[data-slot="elias"] .ea-caret {
  animation: eaCaretBlink 0.9s steps(1, end) infinite;
}

@media (hover: hover) and (pointer: fine) {
  [data-slot="elias"][data-custom-cursor="true"],
  [data-slot="elias"][data-custom-cursor="true"] a,
  [data-slot="elias"][data-custom-cursor="true"] button {
    cursor: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-slot="elias"] .ea-book-cover {
    transition: transform 0.2s ease;
  }
  [data-slot="elias"] .ea-caret {
    animation: none;
  }
}
`

/* ------------------------------ Cursor Context ------------------------------ */

interface CursorContextValue {
  setLabel: (label: string | null) => void
  setPressed: (pressed: boolean) => void
}

const CursorContext = createContext<CursorContextValue>({
  setLabel: () => {},
  setPressed: () => {},
})

function useFinePointer(): boolean {
  return useSyncExternalStore(
    (callback) => {
      if (typeof window === 'undefined') return () => {}
      const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
      mq.addEventListener('change', callback)
      return () => mq.removeEventListener('change', callback)
    },
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    () => false
  )
}

/* ------------------------------ Helpers ------------------------------ */

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]

function smoothScrollIfHash(href: string, onDone?: () => void) {
  if (!href.startsWith('#')) return false
  const id = href.slice(1)
  const target = document.getElementById(id)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    onDone?.()
    return true
  }
  return false
}

/* ------------------------------ Ink Splash (Standalone) ------------------------------ */

function InkSplash({ onDone }: { onDone: () => void }) {
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    const t = window.setTimeout(onDone, prefersReduced ? 120 : 850)
    return () => window.clearTimeout(t)
  }, [onDone, prefersReduced])

  return (
    <m.div
      aria-hidden="true"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#000000] text-[#ffffff]"
      initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{
        clipPath: 'inset(0% 0% 100% 0%)',
        transition: { duration: prefersReduced ? 0.15 : 0.65, ease: EASE_OUT_EXPO },
      }}
    >
      <m.span
        className="ea-display text-3xl font-extrabold tracking-[-0.04em] uppercase"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
      >
        IMMSZKYY
      </m.span>
    </m.div>
  )
}

/* ------------------------------ Floating Pill Navbar (Matches Immszkyy) ------------------------------ */

function TopNav({
  brand,
  navLinks,
  navCta,
  started,
}: {
  brand: { name: string; href?: string; logoSrc?: string }
  navLinks: { left: EliasNavItem[]; right: EliasNavItem[] }
  navCta: { label: string; href: string }
  started: boolean
}) {
  const { setLabel } = useContext(CursorContext)
  const [mobileOpen, setMobileOpen] = useState(false)
  const allLinks = [...navLinks.left, ...navLinks.right]

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith('#')) {
      if (smoothScrollIfHash(href, () => setMobileOpen(false))) {
        e.preventDefault()
      }
    } else {
      setMobileOpen(false)
    }
  }

  return (
    <m.header
      className="relative z-40 w-full px-4 pt-4 sm:px-[5%] sm:pt-5"
      initial={{ opacity: 0, y: -16 }}
      animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
      transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
    >
      <div
        data-build-slot="nav"
        className="ea-pill-nav mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-6 rounded-full px-5 sm:px-8 lg:h-[64px] lg:px-10"
      >
        {/* Zone 1: Real Immszkyy Logo + Brand */}
        <a
          href={brand.href ?? '#hero'}
          onClick={(e) => handleLinkClick(e, brand.href ?? '#hero')}
          onMouseEnter={() => setLabel('HOME')}
          onMouseLeave={() => setLabel(null)}
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {brand.logoSrc && (
            <img
              src={brand.logoSrc}
              alt={brand.name}
              width={30}
              height={30}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-[28px] w-[28px] rounded-[6px] object-contain"
            />
          )}
          <span className="ea-display text-[15px] font-bold tracking-[-0.02em] text-white whitespace-nowrap">
            {brand.name}
          </span>
        </a>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-8 lg:gap-10"
        >
          {allLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.href)}
              onMouseEnter={() => setLabel('GO')}
              onMouseLeave={() => setLabel(null)}
              className={cn(
                'relative py-1 text-[14px] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
                item.active
                  ? 'font-semibold text-white'
                  : 'font-normal text-[#d8d8d8] hover:text-white'
              )}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-white"
                />
              )}
            </a>
          ))}
        </nav>

        {/* Zone 3: Signature White Pill Action + Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={navCta.href}
            onClick={(e) => handleLinkClick(e, navCta.href)}
            onMouseEnter={() => setLabel('ORDER')}
            onMouseLeave={() => setLabel(null)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-5 py-2 text-[13.5px] font-semibold text-[#111111] whitespace-nowrap shrink-0 transition-transform duration-200 hover:scale-[1.03] hover:bg-[#e8e8e8] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            <span>{navCta.label}</span>
            <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white md:hidden"
          >
            {mobileOpen ? (
              <XIcon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <MenuIcon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <m.nav
            aria-label="Navigasi mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            className="ea-pill-nav mx-auto mt-3 max-w-[1440px] overflow-hidden rounded-[24px] px-5 py-3 md:hidden"
          >
            <div className="flex flex-col">
              {allLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className={cn(
                    'flex min-h-11 items-center justify-between border-b border-white/10 text-[15px] last:border-b-0',
                    item.active ? 'font-semibold text-white' : 'text-[#d8d8d8]'
                  )}
                >
                  <span>{item.label}</span>
                  <ArrowUpRightIcon className="h-4 w-4 opacity-50" aria-hidden="true" />
                </a>
              ))}
            </div>
          </m.nav>
        )}
      </AnimatePresence>
    </m.header>
  )
}

/* ------------------------------ Giant Display Name ------------------------------ */

function DisplayWord({
  text,
  variant = 'solid',
  strokeColor,
  delayBase,
  started,
}: {
  text: string
  variant?: 'solid' | 'hollow' | 'outline'
  strokeColor?: string
  delayBase: number
  started: boolean
}) {
  const prefersReduced = useReducedMotion()
  const letters = Array.from(text)

  const cls =
    variant === 'outline'
      ? 'ea-wordmark-outline'
      : variant === 'hollow'
        ? 'ea-wordmark-hollow'
        : 'ea-wordmark-solid text-white'

  return (
    <span className="inline-flex overflow-y-clip">
      {letters.map((ch, idx) => (
        <m.span
          key={`${ch}-${idx}`}
          className={cn('inline-block', cls)}
          style={
            variant === 'outline' && strokeColor
              ? ({ '--ea-stroke-color': strokeColor } as React.CSSProperties)
              : undefined
          }
          initial={prefersReduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
          animate={
            started
              ? { y: '0%', opacity: 1 }
              : prefersReduced
                ? { opacity: 0 }
                : { y: '105%', opacity: 0 }
          }
          transition={{
            duration: prefersReduced ? 0.2 : 0.72,
            delay: prefersReduced ? 0 : delayBase + idx * 0.045,
            ease: EASE_OUT_EXPO,
          }}
        >
          {ch}
        </m.span>
      ))}
    </span>
  )
}

/* ------------------------------ Interactive 3D Dark Folio Showcase ------------------------------ */

function HardcoverBookCarousel({
  books,
  bookCard,
  started,
}: {
  books: EliasBook[]
  bookCard: {
    href?: string
    open?: string
    close?: string
    folio?: string
    ctaLabel?: string
  }
  started: boolean
}) {
  const { setLabel } = useContext(CursorContext)
  const prefersReduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const timerRef = useRef<number | null>(null)

  const current = books[index % books.length]

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleToggleBook = () => {
    if (!isOpen) {
      setIsOpen(true)
    } else {
      setIsOpen(false)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % books.length)
      }, prefersReduced ? 120 : 380)
    }
  }

  const handleStep = (dir: 1 | -1) => {
    setIsOpen(false)
    setIndex((prev) => (prev + dir + books.length) % books.length)
  }

  const folioStr = String((index % books.length) + 1).padStart(2, '0')
  const totalStr = String(books.length).padStart(2, '0')

  return (
    <m.div
      className="flex flex-col gap-3"
      initial={{ opacity: 0, y: 20 }}
      animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.62, delay: prefersReduced ? 0 : 0.08, ease: EASE_OUT_EXPO }}
    >
      {/* Top quiet metadata bar aligned to folio width */}
      <div className="flex w-full max-w-[276px] items-center justify-between gap-3">
        <span className="ea-mono text-[11px] tracking-[0.09em] uppercase text-[#a8a8a8]">
          LAYANAN · {folioStr}/{totalStr}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Layanan sebelumnya"
            onClick={() => handleStep(-1)}
            onMouseEnter={() => setLabel('PREV')}
            onMouseLeave={() => setLabel(null)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[12px] text-white transition-colors hover:border-white hover:bg-white hover:text-[#111111]"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Layanan berikutnya"
            onClick={() => handleStep(1)}
            onMouseEnter={() => setLabel('NEXT')}
            onMouseLeave={() => setLabel(null)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[12px] text-white transition-colors hover:border-white hover:bg-white hover:text-[#111111]"
          >
            →
          </button>
        </div>
      </div>

      {/* 3D Interactive Dark Studio Folio */}
      <div className="ea-book-scene w-full max-w-[276px]">
        <div className="ea-book-body relative h-[244px] w-full rounded-[20px]">
          {/* Inside Right Page (revealed when front cover swings open) */}
          <div className="ea-glass-card absolute inset-0 flex flex-col justify-between rounded-[20px] p-4.5 text-white">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between ea-mono text-[10px] tracking-[0.08em] text-[#a0a0a0] uppercase">
                <span>{current.year}</span>
                <span>{current.subtitle}</span>
              </div>
              <h3 className="ea-display text-[17px] font-bold leading-tight tracking-[-0.02em] text-white">
                {current.title}
              </h3>
              <p className="text-[12.5px] leading-[1.52] text-[#c8c8c8]">
                {current.excerpt}
              </p>
              {current.detail && (
                <p className="ea-mono text-[10.5px] leading-[1.4] text-white/80 pt-1">
                  {current.detail}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <a
                href={current.href ?? bookCard.href ?? '#portfolio'}
                onClick={(e) => {
                  const href = current.href ?? bookCard.href ?? '#portfolio'
                  if (smoothScrollIfHash(href)) e.preventDefault()
                }}
                onMouseEnter={() => setLabel('VIEW')}
                onMouseLeave={() => setLabel(null)}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-80"
              >
                <span>{bookCard.ctaLabel ?? 'Lihat Portofolio'}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleToggleBook}
                onMouseEnter={() => setLabel('NEXT')}
                onMouseLeave={() => setLabel(null)}
                className="ea-mono text-[10.5px] uppercase tracking-[0.06em] text-[#a8a8a8] underline-offset-4 hover:text-white hover:underline"
              >
                Tutup →
              </button>
            </div>
          </div>

          {/* Front Hardcover (rotates open in 3D on click) */}
          <button
            type="button"
            onClick={handleToggleBook}
            onMouseEnter={() => setLabel(isOpen ? 'NEXT' : 'OPEN')}
            onMouseLeave={() => setLabel(null)}
            aria-expanded={isOpen}
            aria-label={
              isOpen
                ? `${bookCard.close ?? 'Tutup & karya berikutnya'}: ${current.title}`
                : `${bookCard.open ?? 'Buka preview'}: ${current.title}`
            }
            data-open={isOpen ? 'true' : 'false'}
            className="ea-book-cover absolute inset-0 z-10 h-full w-full rounded-[20px] text-left focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white"
          >
            {/* Front face */}
            <div className="ea-book-face-front absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[20px] p-4 text-white">
              {/* Subtle metallic spine crease */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/55 via-white/10 to-transparent"
              />

              {/* Top edition header */}
              <div className="relative z-10 flex items-center justify-between pl-2 ea-mono text-[10px] tracking-[0.1em] uppercase text-[#bdbdbd]">
                <span>{current.year}</span>
                <span className="text-white/90">{current.subtitle}</span>
              </div>

              {/* Center real artwork preview */}
              {current.image && (
                <div className="relative z-10 my-2 ml-2 h-[108px] overflow-hidden rounded-[12px] border border-white/12 bg-black/40">
                  <img
                    src={current.image}
                    alt={current.title}
                    width={220}
                    height={108}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-105"
                  />
                </div>
              )}

              {/* Bottom cover title + cue */}
              <div className="relative z-10 flex items-end justify-between gap-2 pl-2">
                <span className="ea-display text-[17px] font-bold leading-tight tracking-[-0.02em] text-white">
                  {current.title}
                </span>
                <span className="ea-mono text-[10px] uppercase tracking-[0.06em] text-[#cfcfcf] whitespace-nowrap">
                  Buka ↗
                </span>
              </div>
            </div>

            {/* Inner cover back face */}
            <div className="ea-book-face-back absolute inset-0 flex flex-col justify-between rounded-[20px] p-4 text-white shadow-inner">
              <span className="ea-mono text-[10px] uppercase tracking-[0.1em] text-[#9d9d9d]">
                STUDIO FOLIO · IMMSZKYY
              </span>
              <span className="ea-display text-3xl font-extrabold tracking-[-0.04em] text-white/12">
                {folioStr}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Subtle caption hint */}
      <button
        type="button"
        onClick={handleToggleBook}
        onMouseEnter={() => setLabel(isOpen ? 'NEXT' : 'OPEN')}
        onMouseLeave={() => setLabel(null)}
        className="w-fit text-left ea-mono text-[11px] text-[#9d9d9d] transition-colors hover:text-white"
      >
        {isOpen
          ? bookCard.close ?? 'Tutup & lihat layanan berikutnya'
          : bookCard.open ?? 'Klik kartu untuk buka preview'}
      </button>
    </m.div>
  )
}

/* ------------------------------ Self-Writing Dark-Glass Studio Brief ------------------------------ */

function StudioLetterPad({
  letter,
  started,
}: {
  letter: NonNullable<EliasProps['letter']>
  started: boolean
}) {
  const { setLabel } = useContext(CursorContext)
  const prefersReduced = useReducedMotion()
  const [noteIdx, setNoteIdx] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const activeNote = letter.notes[noteIdx % letter.notes.length]
  const fullText = activeNote.body

  useEffect(() => {
    if (!started) return
    if (prefersReduced) {
      setCharCount(fullText.length)
      return
    }
    if (isPaused) return

    if (charCount < fullText.length) {
      const id = window.setTimeout(() => {
        setCharCount((c) => Math.min(fullText.length, c + 1))
      }, 24)
      return () => window.clearTimeout(id)
    }

    const holdId = window.setTimeout(() => {
      setNoteIdx((i) => (i + 1) % letter.notes.length)
      setCharCount(0)
    }, 4600)
    return () => window.clearTimeout(holdId)
  }, [started, prefersReduced, isPaused, charCount, fullText, letter.notes.length])

  const handleNextNote = () => {
    if (charCount < fullText.length) {
      setCharCount(fullText.length)
    } else {
      const next = (noteIdx + 1) % letter.notes.length
      setNoteIdx(next)
      setCharCount(prefersReduced ? letter.notes[next].body.length : 0)
    }
  }

  const counterStr = `${String((noteIdx % letter.notes.length) + 1).padStart(2, '0')}/${String(letter.notes.length).padStart(2, '0')}`
  const visibleBody = prefersReduced ? fullText : fullText.slice(0, charCount)
  const isComplete = charCount >= fullText.length

  return (
    <m.aside
      aria-label="Catatan Studio Immszkyy"
      onMouseEnter={() => {
        setIsPaused(true)
        setLabel('NEXT')
      }}
      onMouseLeave={() => {
        setIsPaused(false)
        setLabel(null)
      }}
      onClick={handleNextNote}
      initial={{ opacity: 0, y: 22 }}
      animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
      transition={{ duration: 0.62, delay: prefersReduced ? 0 : 0.08, ease: EASE_OUT_EXPO }}
      className="ea-letter-paper relative w-full max-w-[316px] rounded-[24px] p-5 text-white transition-transform duration-300 hover:-translate-y-0.5"
    >
      {/* Top letterhead + monochrome stamp */}
      <div className="mb-3 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p className="ea-mono text-[10px] tracking-[0.09em] uppercase text-[#9d9d9d]">
            {activeNote.date}
          </p>
          <p className="mt-1 text-[14.5px] font-semibold tracking-[-0.01em] text-white">
            {letter.heading}
          </p>
        </div>

        <div className="flex flex-col items-end shrink-0">
          <span className="ea-mono border border-white/30 px-1.5 py-0.5 text-[9px] font-medium tracking-[0.1em] uppercase text-white">
            {letter.stamp}
          </span>
          <span className="mt-1 ea-mono text-[9.5px] tracking-[0.08em] text-[#9d9d9d]">
            {letter.postmark}
          </span>
        </div>
      </div>

      {/* Self-writing body */}
      <div className="min-h-[112px] text-[13.5px] leading-[1.68] text-[#e0e0e0]">
        <span>{visibleBody}</span>
        {!isComplete && (
          <span
            aria-hidden="true"
            className="ea-caret ml-0.5 inline-block h-[14px] w-[1.5px] translate-y-[2px] bg-white"
          />
        )}
      </div>

      {/* Footer signature + Immszkyy monochrome emblem */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <div className="min-w-0">
          <p className="truncate text-[12px] font-medium text-white">
            {isComplete ? activeNote.signoff : letter.sealing}
          </p>
          <p className="ea-mono text-[10px] tracking-[0.06em] uppercase text-[#9d9d9d]">
            {letter.counterLabel} {counterStr}
          </p>
        </div>

        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/[0.06]"
        >
          {letter.sealLogoSrc ? (
            <img
              src={letter.sealLogoSrc}
              alt=""
              width={20}
              height={20}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-5 w-5 object-contain"
            />
          ) : (
            <span className="ea-display text-[11px] font-extrabold text-white">
              {letter.seal}
            </span>
          )}
        </div>
      </div>
    </m.aside>
  )
}

/* ------------------------------ Cohesive Monochrome Cursor ------------------------------ */

function InkCursor({
  containerRef,
  active,
  label,
  pressed,
  revealRadius = 0,
}: {
  containerRef: React.RefObject<HTMLElement | null>
  active: boolean
  label: string | null
  pressed: boolean
  revealRadius?: number
}) {
  const x = useMotionValue(-120)
  const y = useMotionValue(-120)
  const smoothX = useSpring(x, { stiffness: 420, damping: 32, mass: 0.4 })
  const smoothY = useSpring(y, { stiffness: 420, damping: 32, mass: 0.4 })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el || !active) return

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      if (!inside) {
        setVisible(false)
        return
      }
      x.set(e.clientX - rect.left)
      y.set(e.clientY - rect.top)
      setVisible(true)
    }
    const onLeave = () => setVisible(false)

    window.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [containerRef, active, x, y])

  if (!active) return null

  const expanded = Boolean(label)
  const isRevealing = revealRadius > 0 && !expanded
  const ringSize = isRevealing ? revealRadius * 2 : expanded ? 40 : 36

  return (
    <>
      {/* Trailing monochrome ring — enlarges into a lens around the Spider-Man reveal */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-50 hidden md:block rounded-full border border-white/75 -translate-x-1/2 -translate-y-1/2 mix-blend-difference"
        style={{ x: smoothX, y: smoothY }}
        animate={{
          opacity: visible ? 1 : 0,
          width: ringSize,
          height: ringSize,
          scale: pressed ? (isRevealing ? 0.96 : 0.85) : 1,
        }}
        transition={{
          duration: isRevealing ? 0.28 : 0.18,
          ease: EASE_OUT_EXPO,
        }}
      />

      {/* Crisp small black-and-white arrow cursor locked directly to pointer */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-[51] hidden md:block drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        style={{ x, y }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.9 : 1,
        }}
        transition={{ duration: 0.12, ease: EASE_OUT_EXPO }}
      >
        <svg
          width="16"
          height="18"
          viewBox="0 0 16 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ transform: 'translate(-1.5px, -1.5px)' }}
        >
          <path
            d="M1.5 1.5L13.5 8.8L7.6 10.2L5.2 15.8L1.5 1.5Z"
            fill="#FFFFFF"
            stroke="#0A0A0C"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      </m.div>
    </>
  )
}

/* ------------------------------ Main Component ------------------------------ */

export function Elias({
  brand = DEFAULT_BRAND,
  navLinks = DEFAULT_NAV_LINKS,
  navCta = DEFAULT_NAV_CTA,
  name = DEFAULT_NAME,
  portrait = DEFAULT_PORTRAIT,
  intro = DEFAULT_INTRO,
  books = DEFAULT_BOOKS,
  bookCard = DEFAULT_BOOK_CARD,
  letter = DEFAULT_LETTER,
  socialLinks = DEFAULT_SOCIAL,
  skipSplash = false,
  started: startedProp = true,
  enableCursorBuild = false,
  className,
}: EliasProps) {
  const prefersReduced = useReducedMotion()
  const isFinePointer = useFinePointer()
  const sectionRef = useRef<HTMLElement | null>(null)
  const nameBackdropRef = useRef<HTMLDivElement | null>(null)
  const styleId = useId()

  const [splashDone, setSplashDone] = useState(skipSplash)
  const [cursorLabel, setCursorLabel] = useState<string | null>(null)
  const [cursorPressed, setCursorPressed] = useState(false)
  const [portraitRevealRadius, setPortraitRevealRadius] = useState(0)
  const [buildStage, setBuildStage] = useState<number>(() =>
    enableCursorBuild ? 0 : 5
  )
  const [particleState, setParticleState] = useState<ParticleAgentState>('idle')
  const [particleBurst, setParticleBurst] = useState(0)
  const [subjectRevealed, setSubjectRevealed] = useState<boolean>(() =>
    Boolean(prefersReduced)
  )
  const [particleDone, setParticleDone] = useState<boolean>(() =>
    Boolean(prefersReduced)
  )
  const zoomStageRef = useRef<HTMLDivElement | null>(null)

  const started = skipSplash ? startedProp : splashDone && startedProp
  const useStagedBuild = enableCursorBuild && !prefersReduced
  const navReady = started && (!useStagedBuild || buildStage >= 1)
  const wordmarkReady = started && (!useStagedBuild || buildStage >= 2)
  const portraitReady = started && (!useStagedBuild || buildStage >= 3)
  const columnsReady = started && (!useStagedBuild || buildStage >= 4)

  const handleZoomChange = useCallback((zoom: number) => {
    const el = zoomStageRef.current
    if (!el) return
    el.style.transform = Math.abs(zoom - 1) < 0.001 ? '' : `scale(${zoom})`
  }, [])

  const handleSubjectReveal = useCallback(() => {
    setParticleBurst((c) => c + 1)
    setSubjectRevealed(true)
  }, [])

  // Fallback timer when cursor builder is disabled: still play ParticleAgent -> portrait reveal
  useEffect(() => {
    if (!portraitReady || useStagedBuild) return
    if (prefersReduced) {
      setSubjectRevealed(true)
      setParticleDone(true)
      return
    }

    const burstTimer = window.setTimeout(() => {
      setParticleBurst((c) => c + 1)
    }, 2250)
    const revealTimer = window.setTimeout(() => {
      setSubjectRevealed(true)
    }, 2400)

    return () => {
      window.clearTimeout(burstTimer)
      window.clearTimeout(revealTimer)
    }
  }, [portraitReady, useStagedBuild, prefersReduced])

  // Unmount WebGL ParticleAgent cleanly once the cross-morph fade finishes
  useEffect(() => {
    if (!subjectRevealed || particleDone) return
    const unmountTimer = window.setTimeout(() => {
      setParticleDone(true)
    }, prefersReduced ? 0 : 1050)

    return () => {
      window.clearTimeout(unmountTimer)
    }
  }, [subjectRevealed, particleDone, prefersReduced])

  // Subtle pointer parallax for the cut-out portrait
  const mouseNX = useMotionValue(0)
  const mouseNY = useMotionValue(0)
  const portraitX = useSpring(useTransform(mouseNX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 120,
    damping: 22,
  })
  const portraitY = useSpring(useTransform(mouseNY, [-0.5, 0.5], [-6, 6]), {
    stiffness: 120,
    damping: 22,
  })

  const updatePointer = useCallback(
    (clientX: number, clientY: number) => {
      if (prefersReduced || !isFinePointer) return
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const inside =
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom

      if (!inside) return

      mouseNX.set((clientX - rect.left) / rect.width - 0.5)
      mouseNY.set((clientY - rect.top) / rect.height - 0.5)
    },
    [prefersReduced, isFinePointer, mouseNX, mouseNY]
  )

  useEffect(() => {
    if (prefersReduced || !isFinePointer) return
    const onWinMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY)
    window.addEventListener('pointermove', onWinMove, { passive: true })
    return () => window.removeEventListener('pointermove', onWinMove)
  }, [prefersReduced, isFinePointer, updatePointer])

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      updatePointer(e.clientX, e.clientY)
    },
    [updatePointer]
  )

  const handlePointerLeave = useCallback(() => {
    mouseNX.set(0)
    mouseNY.set(0)
  }, [mouseNX, mouseNY])

  const revealTransition: Transition = {
    duration: prefersReduced ? 0.2 : 0.7,
    ease: EASE_OUT_EXPO,
  }

  return (
    <LazyMotion features={domAnimation}>
      <CursorContext.Provider
        value={{ setLabel: setCursorLabel, setPressed: setCursorPressed }}
      >
        <style id={`ea-styles-${styleId}`}>{BLOCK_CSS}</style>

        <AnimatePresence>
          {!skipSplash && !splashDone && (
            <InkSplash onDone={() => setSplashDone(true)} />
          )}
        </AnimatePresence>

        <section
          ref={sectionRef}
          data-slot="elias"
          data-custom-cursor={isFinePointer ? 'true' : 'false'}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={() => setCursorPressed(true)}
          onPointerUp={() => setCursorPressed(false)}
          className={cn(
            'relative flex min-h-svh w-full flex-col justify-between overflow-x-clip',
            className
          )}
        >
          {/* Scoped Monochrome Pointer Dot (Foreground, z-50 — sits in front of portrait) */}
          <InkCursor
            containerRef={sectionRef}
            active={isFinePointer}
            label={cursorLabel}
            pressed={cursorPressed}
            revealRadius={portraitRevealRadius}
          />

          {/* Smooth Real-DOM Collaborative Live Cursor Builder (role-divided team) */}
          {enableCursorBuild && (
            <LiveCursorPageBuilder
              active={started}
              containerRef={sectionRef}
              onStageChange={setBuildStage}
              onParticleStateChange={setParticleState}
              onZoomChange={handleZoomChange}
              onSubjectReveal={handleSubjectReveal}
            />
          )}

          {/* Floating Dark Pill Navigation (matches Immszkyy sticky navbar) */}
          <TopNav
            brand={brand}
            navLinks={navLinks}
            navCta={navCta}
            started={navReady}
          />

          {/* Main Editorial Stage */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pt-5 pb-8 sm:px-[5%] lg:pt-6 lg:pb-10">
            {/* Giant Editorial Name Backdrop: IMMS solid white + ZKYY hollow outline */}
            <div
              ref={nameBackdropRef}
              data-build-slot="wordmark"
              aria-label={`${name.first} ${name.last}`}
              className="pointer-events-none relative z-10 flex w-full flex-col items-center justify-center pt-1 sm:pt-2"
            >
              <h1 className="flex w-full flex-wrap items-baseline justify-center gap-x-[0.05em] text-center text-[clamp(4.1rem,15vw,13.2rem)] leading-[0.86]">
                <DisplayWord
                  text={name.first}
                  variant="solid"
                  delayBase={useStagedBuild ? 0.02 : 0.05}
                  started={wordmarkReady}
                />
                <DisplayWord
                  text={name.last}
                  variant="hollow"
                  delayBase={useStagedBuild ? 0.14 : 0.22}
                  started={wordmarkReady}
                />
              </h1>
            </div>

            {/* Cut-out Portrait Centerpiece — Overlapping giant type with soft dark rim fade */}
            <div className="pointer-events-none relative mx-auto -mt-5 flex w-full justify-center lg:absolute lg:inset-x-0 lg:bottom-0 lg:z-20 lg:mt-0">
              <m.div
                data-build-slot="portrait"
                style={
                  prefersReduced || !isFinePointer
                    ? undefined
                    : { x: portraitX, y: portraitY }
                }
                initial={
                  prefersReduced ? { opacity: 0 } : { opacity: 0, y: 42, scale: 0.97 }
                }
                animate={
                  portraitReady
                    ? { opacity: 1, y: 0, scale: 1 }
                    : prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: 42, scale: 0.97 }
                }
                transition={{
                  duration: prefersReduced ? 0.25 : 0.85,
                  delay: prefersReduced || useStagedBuild ? 0 : 0.24,
                  ease: EASE_OUT_EXPO,
                }}
                className="relative flex items-end justify-center"
              >
                <div
                  ref={zoomStageRef}
                  className="relative h-[clamp(330px,54vh,460px)] origin-[52%_38%] will-change-transform lg:h-[clamp(540px,81vh,780px)]"
                  style={{
                    aspectRatio: `${portrait.width ?? 733} / ${portrait.height ?? 1099}`,
                  }}
                >
                  {/* Real portrait subject (GPU-smooth reveal after particle bust, no eye overlay) */}
                  <m.div
                    initial={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.97, y: 14 }
                    }
                    animate={
                      subjectRevealed
                        ? { opacity: 1, scale: 1, y: 0 }
                        : prefersReduced
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.97, y: 14 }
                    }
                    transition={{
                      duration: prefersReduced ? 0.25 : 0.95,
                      ease: EASE_OUT_EXPO,
                    }}
                    className="relative h-full w-full will-change-transform"
                  >
                    <SpidermanPortraitReveal
                      src={portrait.src}
                      alt={portrait.alt}
                      width={portrait.width ?? 733}
                      height={portrait.height ?? 1099}
                      active={subjectRevealed}
                      disabled={Boolean(cursorLabel)}
                      reducedMotion={prefersReduced ?? false}
                      onRevealChange={setPortraitRevealRadius}
                    />
                  </m.div>

                  {/* Initial WebGL particle bust aligned directly to portrait head & shoulders */}
                  {portraitReady && !particleDone && !prefersReduced && (
                    <m.div
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={
                        subjectRevealed
                          ? { opacity: 0, scale: 1.05 }
                          : { opacity: 1, scale: 1 }
                      }
                      transition={{
                        duration: subjectRevealed ? 0.92 : 0.55,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="pointer-events-none absolute top-[1%] left-[52%] z-10 h-[96%] w-[240%] -translate-x-1/2 will-change-transform"
                    >
                      <ParticleAgent
                        state={particleState}
                        lite
                        transparent
                        trackWindowPointer
                        burstTrigger={particleBurst}
                        className="h-full w-full"
                      />
                    </m.div>
                  )}
                </div>
              </m.div>
            </div>

            {/* Foreground Outline Echo over Portrait (pixel-locked to backdrop wordmark) */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:flex lg:absolute lg:inset-x-0 lg:top-6 lg:z-30 lg:justify-center lg:px-[5%] lg:pt-2"
            >
              <div className="flex w-full max-w-[1440px] items-baseline justify-center gap-x-[0.05em] text-center text-[clamp(4.1rem,15vw,13.2rem)] leading-[0.86] opacity-55">
                <DisplayWord
                  text={name.first}
                  variant="outline"
                  strokeColor="rgba(255, 255, 255, 0.34)"
                  delayBase={useStagedBuild ? 0.02 : 0.05}
                  started={wordmarkReady}
                />
                <DisplayWord
                  text={name.last}
                  variant="outline"
                  strokeColor="rgba(255, 255, 255, 0.34)"
                  delayBase={useStagedBuild ? 0.14 : 0.22}
                  started={wordmarkReady}
                />
              </div>
            </div>

            {/* Bottom Split Editorial Columns (Left: Intro + 3D Folio | Right: Dark Glass Brief + Socials) */}
            <div className="relative z-30 mt-5 grid w-full grid-cols-1 items-end gap-8 lg:mt-auto lg:grid-cols-[minmax(280px,360px)_1fr_minmax(280px,330px)] lg:gap-6">
              {/* Left Column: Intro Copy + 3D Dark Folio Showcase */}
              <div data-build-slot="left-col" className="flex flex-col gap-6">
                <div className="space-y-3">
                  {/* Quiet unboxed roles metadata */}
                  <m.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={columnsReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                    transition={{ ...revealTransition, delay: prefersReduced || useStagedBuild ? 0 : 0.22 }}
                    className="flex flex-wrap items-center gap-2 ea-mono text-[11px] tracking-[0.09em] uppercase text-[#a8a8a8]"
                  >
                    {intro.roles.map((role, idx) => (
                      <Fragment key={role}>
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>{role}</span>
                      </Fragment>
                    ))}
                  </m.div>

                  {/* Masked Headline */}
                  <h2 className="ea-display text-[clamp(1.65rem,2.3vw,2.25rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white [text-wrap:balance]">
                    {intro.headline.map((line, idx) => (
                      <span key={line} className="block overflow-hidden">
                        <m.span
                          className="block"
                          initial={prefersReduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
                          animate={
                            columnsReady
                              ? { y: '0%', opacity: 1 }
                              : prefersReduced
                                ? { opacity: 0 }
                                : { y: '105%', opacity: 0 }
                          }
                          transition={{
                            duration: prefersReduced ? 0.2 : 0.62,
                            delay: prefersReduced ? 0 : (useStagedBuild ? 0.04 : 0.28) + idx * 0.05,
                            ease: EASE_OUT_EXPO,
                          }}
                        >
                          {line}
                        </m.span>
                      </span>
                    ))}
                  </h2>

                  <m.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={columnsReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                    transition={{ ...revealTransition, delay: prefersReduced ? 0 : useStagedBuild ? 0.12 : 0.38 }}
                    className="max-w-[34ch] text-[14px] leading-[1.65] text-[#bdbdbd]"
                  >
                    {intro.description}
                  </m.p>
                </div>

                {/* Interactive 3D Dark Portfolio Folio */}
                <HardcoverBookCarousel
                  books={books}
                  bookCard={bookCard}
                  started={columnsReady}
                />
              </div>

              {/* Center Spacer Column (occupied by cut-out portrait on desktop) */}
              <div className="hidden lg:block" aria-hidden="true" />

              {/* Right Column: Dark-Glass Studio Brief + Social Links */}
              <div data-build-slot="right-col" className="flex flex-col items-start gap-5 lg:items-end">
                <StudioLetterPad letter={letter} started={columnsReady} />

                {/* Action & Social Links */}
                <m.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={columnsReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                  transition={{ ...revealTransition, delay: prefersReduced ? 0 : useStagedBuild ? 0.16 : 0.56 }}
                  className="flex w-full max-w-[316px] items-center justify-between gap-2 border-t border-white/10 pt-3.5"
                >
                  <div className="flex items-center gap-3">
                    {socialLinks.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => setCursorLabel('OPEN')}
                        onMouseLeave={() => setCursorLabel(null)}
                        className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#d8d8d8] transition-colors hover:text-white whitespace-nowrap"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRightIcon className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </a>
                    ))}
                  </div>

                  <a
                    href="#portfolio"
                    onClick={(e) => {
                      if (smoothScrollIfHash('#portfolio')) e.preventDefault()
                    }}
                    onMouseEnter={() => setCursorLabel('SCROLL')}
                    onMouseLeave={() => setCursorLabel(null)}
                    className="inline-flex items-center gap-1 ea-mono text-[10.5px] uppercase tracking-[0.08em] text-white hover:opacity-80 whitespace-nowrap shrink-0"
                  >
                    <span>Karya</span>
                    <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
                  </a>
                </m.div>
              </div>
            </div>
          </div>

          {/* Subtle bottom hairline separator before #portfolio */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-30 mx-auto h-px w-[90%] max-w-[1440px] bg-gradient-to-r from-transparent via-white/12 to-transparent"
          />
        </section>
      </CursorContext.Provider>
    </LazyMotion>
  )
}

export default Elias
