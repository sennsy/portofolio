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
import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react'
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
  objectPosition?: string
  frameLayout?: 'portrait' | 'square' | 'wide'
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
  wordmarkZLogoSrc?: string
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
  mobileHero?: {
    subtitleTop: string
    subtitleBottom?: string
    aboutRibbonItems: string[]
    reviewsRibbonItems: string[]
    scrollLabel?: string
    editionLabel?: string
  }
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
  roles: ['CAPCUT & ALIGHT', 'VS CODE', 'VIDEOGRAPHER & PHOTOGRAPHER'],
  headline: ['Ngoding, ngopi,', 'motret, hingga', 'videografi cinematik.'],
  description:
    "Dari mengelola D' Alay Café, menulis kode di VS Code, memotret prewedding & jalur gunung, menyunting video cinematik, hingga siap jadi pahlawan hati.",
}
const DEFAULT_BOOKS: EliasBook[] = [
  {
    title: "D' Alay Café",
    subtitle: 'Bisnis Kopi',
    year: 'ED. 01',
    excerpt:
      'Bisnis kedai kopi dengan racikan rasa khas dan konsep branding yang santai dan berkarakter.',
    detail: 'Bisnis Kopi · Brand Owner',
    coverBg: '#1d1d1d',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    href: '#portfolio',
    objectPosition: '50% 50%',
    frameLayout: 'portrait',
  },
  {
    title: 'Coding & VS Code',
    subtitle: 'VS Code',
    year: 'ED. 02',
    excerpt:
      'Membangun website dan antarmuka interaktif melalui baris kode yang rapi di VS Code.',
    detail: 'VS Code · Web Development',
    coverBg: '#1a1a1a',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    href: '#portfolio',
    objectPosition: '50% 52%',
    frameLayout: 'portrait',
  },
  {
    title: 'Foto Prewedding',
    subtitle: 'Fotografi',
    year: 'ED. 03',
    excerpt:
      'Mengabadikan momen spesial dengan arahan pose, komposisi, dan pencahayaan yang hangat.',
    detail: 'Fotografi · Pose & Lighting',
    coverBg: '#202020',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: '/assets/aistudio/1798118953114_4d733fef.png',
    href: '#portfolio',
    objectPosition: '50% 62%',
    frameLayout: 'portrait',
  },
  {
    title: 'Foto Gunung',
    subtitle: 'Pendakian',
    year: 'ED. 04',
    excerpt:
      'Momen pendakian dan eksplorasi alam terbuka yang diabadikan langsung di jalur pegunungan.',
    detail: 'Pendakian · Alam & Outdoor',
    coverBg: '#1c1c1c',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: '/assets/aistudio/1798119656501_df0f42d0.png',
    href: '#portfolio',
    objectPosition: '50% 48%',
    frameLayout: 'portrait',
  },
  {
    title: 'Video Cinematik',
    subtitle: 'Videografi',
    year: 'ED. 05',
    excerpt:
      'Produksi dan penyuntingan video sinematik dengan transisi halus, warna hangat, dan ritme yang pas.',
    detail: 'Videografi · Editing & Grading',
    coverBg: '#191919',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: './assets/agustusan-thumb.jpg',
    href: '#portfolio',
    objectPosition: '50% 50%',
    frameLayout: 'wide',
  },
  {
    title: 'Pahlawan Hati',
    subtitle: 'Agak Alay Bucin',
    year: 'ED. 06',
    excerpt:
      'Walau tak memakai kostum superhero di dunia nyata, selalu siap hadir menjaga hati dengan tulus.',
    detail: 'Pahlawan Hati · Setia Tanpa Jeda',
    coverBg: '#222222',
    coverFg: '#ffffff',
    accent: '#d8d8d8',
    image: '/assets/aistudio/1798121248392_924f9e32.png',
    href: '#portfolio',
    objectPosition: '50% 48%',
    frameLayout: 'square',
  },
]
const DEFAULT_BOOK_CARD = {
  href: '#portfolio',
  open: 'Klik kartu untuk buka preview',
  close: 'Tutup & lihat karya berikutnya',
  folio: '01',
  ctaLabel: 'Lihat Portofolio',
}
const DEFAULT_LETTER = {
  heading: 'Halo Pengunjung,',
  stamp: 'MULTI TALENT',
  postmark: 'IMMSZKYY',
  seal: 'IZ',
  sealLogoSrc: './assets/Logo-navbar.webp',
  sealing: 'Siap berkarya',
  counterLabel: 'Profil',
  notes: [
    {
      date: 'CATATAN KARYA — 01',
      body: "Bukan cuma soal ngoding di VS Code, tapi juga turun langsung mengelola bisnis kopi D' Alay Café dan berkarya lewat lensa.",
      signoff: '— Immszkyy',
    },
    {
      date: 'CATATAN KARYA — 02',
      body: 'Dari sesi foto prewedding, mendaki gunung, hingga editing video cinematik di CapCut & Alight Motion—semua digarap totalitas.',
      signoff: '— Visual, Kode & Lapangan',
    },
    {
      date: 'CATATAN KARYA — 03',
      body: 'Soal hati yang pernah terluka pun sudah tamat—sekarang siap jadi pahlawan hati paling tulus dan setia. Yuk diskusi atau ngopi!',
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
const DEFAULT_MOBILE_HERO: NonNullable<EliasProps['mobileHero']> = {
  subtitleTop: 'BADUT YANG TAK TERANGGAP',
  aboutRibbonItems: [
    '2+ TAHUN PENGALAMAN',
    'DESAIN MODERN & BERKARAKTER',
    'MULAI RP20.000 / DESAIN',
    'ESTIMASI 1-2 HARI',
    'REVISI FLEKSIBEL',
  ],
  reviewsRibbonItems: [
    '★★★★★ "Desainnya keren banget, revisinya cepat." · eight.explorer',
    '★★★★★ "HOOLLYY SHII, thanks so much twin. berguna banget buat bazar nanti" · qil.frfr',
    '★★★★★ "responnya cepat, hasilnya sangat memuaskan." · Rafa Rizqi',
    '★★★★☆ "baguss hasilnyaa, pelayanannya juga ramah" · Ghina',
    '★★★★★ "Kelasss kinkk. keren parah gilaa" · Molfordan',
    '★★★★★ "okay, thank u so much yaa. u sgt berjasa today" · Nazifah',
    '★★★★★ "Design website nya bagus dan clean" · Chandra Hartono',
    '★★★★★ "Wow, bagus sekali. saya puas dengan hasil ini!" · cornercrocs',
  ],
  scrollLabel: 'SCROLL',
  editionLabel: '01 / 04 · 2026',
}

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
  --ea-desktop-portrait-h: clamp(560px, 85vh, 820px);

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
  --ea-stroke-w: 2px;
  font-family: var(--font-ea-display);
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.86;
  color: rgba(10, 10, 12, 0.28);
  -webkit-text-stroke: var(--ea-stroke-w) rgba(255, 255, 255, 0.88);
  text-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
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

/* Stationary base typography + brutal RGB/slice glitch effects strictly on overlay layers */
[data-slot="elias"] .ea-glitch-char {
  position: relative;
  display: inline-block;
  isolation: isolate;
}

[data-slot="elias"] .ea-glitch-char::after {
  content: attr(data-char);
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  user-select: none;
  color: rgba(255, 255, 255, 0.22);
  -webkit-text-stroke: var(--ea-stroke-w, 2px) rgba(255, 255, 255, 0.96);
  text-shadow: none !important;
  opacity: 0;
  animation: eaBrutalSliceWhite var(--ea-glitch-dur, 2.35s) steps(1, end) var(--ea-glitch-delay, 0s) infinite;
  will-change: transform, clip-path, opacity;
}

[data-slot="elias"] .ea-glitch-glyph {
  position: relative;
  display: inline-block;
  color: inherit;
  -webkit-text-stroke: inherit;
}

[data-slot="elias"] .ea-glitch-glyph::before,
[data-slot="elias"] .ea-glitch-glyph::after {
  content: attr(data-char);
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
  text-shadow: none !important;
  will-change: transform, clip-path, opacity;
}

[data-slot="elias"] .ea-glitch-glyph::before {
  z-index: -1;
  color: rgba(0, 240, 255, 0.16);
  -webkit-text-stroke: var(--ea-stroke-w, 2px) rgba(0, 240, 255, 0.95);
  animation: eaBrutalCyan var(--ea-glitch-dur, 2.35s) steps(1, end) var(--ea-glitch-delay, 0s) infinite;
}

[data-slot="elias"] .ea-glitch-glyph::after {
  z-index: 1;
  color: rgba(255, 30, 62, 0.14);
  -webkit-text-stroke: var(--ea-stroke-w, 2px) rgba(255, 30, 62, 0.94);
  animation: eaBrutalRed var(--ea-glitch-dur, 2.35s) steps(1, end) var(--ea-glitch-delay, 0s) infinite;
}

[data-slot="elias"] .ea-glitch-logo-cyan {
  animation: eaBrutalLogoCyan 2.2s steps(1, end) -0.45s infinite;
  will-change: transform, clip-path, opacity;
}

[data-slot="elias"] .ea-glitch-logo-red {
  animation: eaBrutalLogoRed 2.2s steps(1, end) -0.45s infinite;
  will-change: transform, clip-path, opacity;
}

[data-slot="elias"] .ea-glitch-logo-slice {
  animation: eaBrutalLogoSlice 2.2s steps(1, end) -0.45s infinite;
  will-change: transform, clip-path, opacity;
}

@keyframes eaBrutalSliceWhite {
  0%, 15%, 25%, 43%, 53%, 73%, 84%, 100% {
    transform: translate3d(0, 0, 0);
    clip-path: inset(100% 0 0 0);
    opacity: 0;
  }
  16.5% {
    transform: translate3d(0.085em, 0, 0) skewX(-6deg);
    clip-path: inset(34% 0 48% 0);
    opacity: 0.95;
  }
  19% {
    transform: translate3d(-0.075em, 0, 0) skewX(5deg);
    clip-path: inset(60% 0 22% 0);
    opacity: 0.9;
  }
  44.5% {
    transform: translate3d(-0.11em, 0, 0) skewX(8deg);
    clip-path: inset(22% 0 58% 0);
    opacity: 0.96;
  }
  47.5% {
    transform: translate3d(0.095em, 0, 0) skewX(-7deg);
    clip-path: inset(50% 0 30% 0);
    opacity: 0.92;
  }
  74.5% {
    transform: translate3d(0.115em, 0, 0) skewX(-9deg);
    clip-path: inset(40% 0 42% 0);
    opacity: 0.98;
  }
  78% {
    transform: translate3d(-0.085em, 0, 0);
    clip-path: inset(16% 0 66% 0);
    opacity: 0.88;
  }
}

@keyframes eaBrutalCyan {
  0%, 15%, 25%, 43%, 54%, 73%, 85%, 100% {
    transform: translate3d(-0.026em, 0, 0);
    clip-path: inset(0 0 0 0);
    opacity: 0.72;
  }
  16% {
    transform: translate3d(-0.092em, -0.016em, 0) skewX(-9deg);
    clip-path: inset(8% 0 58% 0);
    opacity: 0.98;
  }
  18% {
    transform: translate3d(-0.064em, 0.018em, 0);
    clip-path: inset(48% 0 18% 0);
    opacity: 0.94;
  }
  21% {
    transform: translate3d(-0.11em, 0, 0) skewX(6deg);
    clip-path: inset(24% 0 42% 0);
    opacity: 0.96;
  }
  44% {
    transform: translate3d(-0.125em, -0.014em, 0) skewX(-11deg);
    clip-path: inset(60% 0 6% 0);
    opacity: 1;
  }
  47% {
    transform: translate3d(-0.048em, 0.016em, 0);
    clip-path: inset(12% 0 52% 0);
    opacity: 0.92;
  }
  50% {
    transform: translate3d(-0.088em, 0, 0);
    clip-path: inset(34% 0 32% 0);
    opacity: 0.96;
  }
  74% {
    transform: translate3d(-0.135em, 0.012em, 0) skewX(-12deg);
    clip-path: inset(0 0 0 0);
    opacity: 0.98;
  }
  77% {
    transform: translate3d(-0.072em, -0.02em, 0);
    clip-path: inset(52% 0 14% 0);
    opacity: 0.95;
  }
  81% {
    transform: translate3d(-0.04em, 0, 0);
    clip-path: inset(18% 0 56% 0);
    opacity: 0.88;
  }
}

@keyframes eaBrutalRed {
  0%, 15%, 25%, 43%, 54%, 73%, 85%, 100% {
    transform: translate3d(0.026em, 0, 0);
    clip-path: inset(64% 0 8% 0);
    opacity: 0.72;
  }
  16.5% {
    transform: translate3d(0.095em, 0.015em, 0) skewX(9deg);
    clip-path: inset(46% 0 16% 0);
    opacity: 0.98;
  }
  19% {
    transform: translate3d(0.068em, -0.018em, 0);
    clip-path: inset(12% 0 56% 0);
    opacity: 0.94;
  }
  22% {
    transform: translate3d(0.112em, 0, 0) skewX(-7deg);
    clip-path: inset(30% 0 38% 0);
    opacity: 0.96;
  }
  44.5% {
    transform: translate3d(0.128em, 0.014em, 0) skewX(11deg);
    clip-path: inset(6% 0 60% 0);
    opacity: 1;
  }
  47.5% {
    transform: translate3d(0.052em, -0.016em, 0);
    clip-path: inset(54% 0 12% 0);
    opacity: 0.92;
  }
  50.5% {
    transform: translate3d(0.092em, 0, 0);
    clip-path: inset(26% 0 42% 0);
    opacity: 0.96;
  }
  74.5% {
    transform: translate3d(0.138em, -0.014em, 0) skewX(12deg);
    clip-path: inset(18% 0 44% 0);
    opacity: 0.98;
  }
  77.5% {
    transform: translate3d(0.074em, 0.02em, 0);
    clip-path: inset(8% 0 64% 0);
    opacity: 0.95;
  }
  81.5% {
    transform: translate3d(0.042em, 0, 0);
    clip-path: inset(58% 0 14% 0);
    opacity: 0.88;
  }
}

@keyframes eaBrutalLogoCyan {
  0%, 18%, 27%, 52%, 61%, 80%, 90%, 100% {
    transform: translate3d(-0.026em, 0.01em, 0);
    clip-path: inset(18% 0 48% 0);
    opacity: 0.55;
  }
  19%, 22% {
    transform: translate3d(-0.105em, -0.01em, 0) skewX(-10deg);
    clip-path: inset(12% 0 46% 0);
    opacity: 0.92;
  }
  53%, 57% {
    transform: translate3d(-0.125em, 0.02em, 0) skewX(-8deg);
    clip-path: inset(50% 0 12% 0);
    opacity: 0.96;
  }
  81%, 86% {
    transform: translate3d(-0.13em, -0.015em, 0) skewX(9deg);
    clip-path: inset(26% 0 34% 0);
    opacity: 0.94;
  }
}

@keyframes eaBrutalLogoRed {
  0%, 18%, 27%, 52%, 61%, 80%, 90%, 100% {
    transform: translate3d(0.026em, 0.01em, 0);
    clip-path: inset(54% 0 16% 0);
    opacity: 0.55;
  }
  19.5%, 23% {
    transform: translate3d(0.105em, 0.02em, 0) skewX(10deg);
    clip-path: inset(46% 0 14% 0);
    opacity: 0.92;
  }
  53.5%, 57.5% {
    transform: translate3d(0.125em, -0.015em, 0) skewX(8deg);
    clip-path: inset(10% 0 52% 0);
    opacity: 0.96;
  }
  81.5%, 86.5% {
    transform: translate3d(0.13em, 0.015em, 0) skewX(-9deg);
    clip-path: inset(34% 0 24% 0);
    opacity: 0.94;
  }
}

@keyframes eaBrutalLogoSlice {
  0%, 18%, 27%, 52%, 61%, 80%, 90%, 100% {
    transform: translate3d(0, 0.01em, 0);
    clip-path: inset(100% 0 0 0);
    opacity: 0;
  }
  20% {
    transform: translate3d(0.095em, 0.01em, 0) skewX(-8deg);
    clip-path: inset(36% 0 44% 0);
    opacity: 0.9;
  }
  54.5% {
    transform: translate3d(-0.105em, 0.01em, 0) skewX(7deg);
    clip-path: inset(20% 0 60% 0);
    opacity: 0.92;
  }
  82.5% {
    transform: translate3d(0.11em, 0.01em, 0) skewX(-9deg);
    clip-path: inset(60% 0 22% 0);
    opacity: 0.92;
  }
}

@keyframes eaRibbonScrollLeft {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(-50%, 0, 0);
  }
}

@keyframes eaRibbonScrollRight {
  0% {
    transform: translate3d(-50%, 0, 0);
  }
  100% {
    transform: translate3d(0, 0, 0);
  }
}

[data-slot="elias"] .ea-ribbon-track-left {
  display: inline-flex;
  align-items: center;
  width: max-content;
  will-change: transform;
  animation: eaRibbonScrollLeft 24s linear infinite;
}

[data-slot="elias"] .ea-ribbon-track-right {
  display: inline-flex;
  align-items: center;
  width: max-content;
  will-change: transform;
  animation: eaRibbonScrollRight 44s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  [data-slot="elias"] .ea-glitch-char::after,
  [data-slot="elias"] .ea-glitch-glyph::before,
  [data-slot="elias"] .ea-glitch-glyph::after,
  [data-slot="elias"] .ea-glitch-logo-cyan,
  [data-slot="elias"] .ea-glitch-logo-red,
  [data-slot="elias"] .ea-glitch-logo-slice,
  [data-slot="elias"] .ea-ribbon-track-left,
  [data-slot="elias"] .ea-ribbon-track-right {
    animation: none !important;
  }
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
  const v4GoTo = (window as unknown as { __v4GoTo?: (t: string) => boolean }).__v4GoTo
  if (typeof v4GoTo === 'function' && v4GoTo(href)) {
    onDone?.()
    return true
  }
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
  navCta,
  started,
}: {
  brand: { name: string; href?: string; logoSrc?: string }
  navLinks: { left: EliasNavItem[]; right: EliasNavItem[] }
  navCta: { label: string; href: string }
  started: boolean
}) {

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith('#')) {
      if (smoothScrollIfHash(href)) {
        e.preventDefault()
      }
    }
  }

  return (
    <m.header
      className="relative z-40 hidden md:block w-full px-4 pt-4 sm:px-[5%] md:pt-5"
      initial={{ opacity: 0, y: -12 }}
      animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
    >
      {/* Desktop spacer matching unified fixed Tubelight NavBar slot for intro cursor choreography */}
      <div
        data-build-slot="nav"
        aria-hidden="true"
        className="mx-auto h-[58px] max-w-[640px] lg:h-[62px]"
      />
    </m.header>
  )
}

/* ------------------------------ Giant Display Name ------------------------------ */

const GLITCH_TIMINGS = [
  { delay: '-0.15s', dur: '2.15s' },
  { delay: '-0.92s', dur: '2.55s' },
  { delay: '-0.48s', dur: '1.95s' },
  { delay: '-1.35s', dur: '2.35s' },
  { delay: '-0.72s', dur: '2.05s' },
  { delay: '-1.68s', dur: '2.45s' },
  { delay: '-0.32s', dur: '2.25s' },
]

function DisplayWord({
  text,
  variant = 'solid',
  strokeColor,
  glitchChar,
  glitchAll = false,
  glitchOffset = 0,
  delayBase,
  started,
}: {
  text: string
  variant?: 'solid' | 'hollow' | 'outline'
  strokeColor?: string
  glitchChar?: string
  glitchAll?: boolean
  glitchOffset?: number
  delayBase: number
  started: boolean
}) {
  const prefersReduced = useReducedMotion()
  const letters = Array.from(text)
  const targetGlitch = glitchChar?.toUpperCase()

  const cls =
    variant === 'outline'
      ? 'ea-wordmark-outline'
      : variant === 'hollow'
        ? 'ea-wordmark-hollow'
        : 'ea-wordmark-solid text-white'

  return (
    <span className="inline-flex overflow-y-clip py-[0.06em] -my-[0.06em] overflow-x-visible">
      {letters.map((ch, idx) => {
        const isGlitch = glitchAll || Boolean(targetGlitch && ch.toUpperCase() === targetGlitch)
        const timing = GLITCH_TIMINGS[(idx + glitchOffset) % GLITCH_TIMINGS.length]
        const glitchStyle = isGlitch
          ? ({
              '--ea-glitch-delay': timing.delay,
              '--ea-glitch-dur': timing.dur,
            } as React.CSSProperties)
          : undefined

        return (
          <m.span
            key={`${ch}-${idx}`}
            data-char={isGlitch ? ch : undefined}
            className={cn('inline-block', cls, isGlitch && 'ea-glitch-char')}
            style={{
              ...(variant === 'outline' && strokeColor
                ? ({ '--ea-stroke-color': strokeColor } as React.CSSProperties)
                : {}),
              ...glitchStyle,
            }}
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
            {isGlitch ? (
              <span data-char={ch} className="ea-glitch-glyph">
                {ch}
              </span>
            ) : (
              ch
            )}
          </m.span>
        )
      })}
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
      className="flex flex-col gap-2"
      initial={{ opacity: 0, y: 20 }}
      animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.62, delay: prefersReduced ? 0 : 0.08, ease: EASE_OUT_EXPO }}
    >
      {/* Top quiet metadata bar aligned to folio width */}
      <div className="flex w-full max-w-[316px] items-center justify-between gap-3">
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
      <div className="ea-book-scene w-full max-w-[316px]">
        <div className="ea-book-body relative h-[214px] w-full rounded-[20px]">
          {/* Inside Right Page (revealed when front cover swings open) */}
          <div className="ea-glass-card absolute inset-0 flex flex-col justify-between rounded-[20px] p-4 text-white">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between ea-mono text-[10px] tracking-[0.08em] text-[#a0a0a0] uppercase">
                <span>{current.year}</span>
                <span>{current.subtitle}</span>
              </div>
              <h3 className="ea-display text-[16px] font-bold leading-tight tracking-[-0.02em] text-white">
                {current.title}
              </h3>
              <p className="text-[11.5px] leading-[1.45] text-[#c8c8c8]">
                {current.excerpt}
              </p>
              {current.detail && (
                <p className="ea-mono text-[10px] leading-[1.35] text-white/80 pt-0.5">
                  {current.detail}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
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
            {/* Front face — adaptive full-bleed layout per photo orientation (zero blur bars) */}
            {current.frameLayout === 'wide' ? (
              <div className="ea-book-face-front absolute inset-0 flex flex-col justify-between gap-2 overflow-hidden rounded-[20px] p-2.5 pl-3.5 text-white">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/55 via-white/10 to-transparent"
                />

                {current.image && (
                  <div className="relative z-10 h-[142px] w-full shrink-0 overflow-hidden rounded-[12px] border border-white/12 bg-[#101012]">
                    <img
                      src={current.image}
                      alt={current.title}
                      width={290}
                      height={142}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: current.objectPosition ?? '50% 50%' }}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="relative z-10 flex min-w-0 items-end justify-between gap-2 px-1 pb-0.5">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="ea-mono text-[9.5px] tracking-[0.1em] uppercase text-[#a8a8a8]">
                      {current.year} · {current.subtitle}
                    </span>
                    <span className="ea-display text-[16.5px] font-bold leading-tight tracking-[-0.02em] text-white">
                      {current.title}
                    </span>
                  </div>
                  <span className="ea-mono shrink-0 text-[10px] uppercase tracking-[0.08em] text-[#d4d4d4] whitespace-nowrap">
                    Buka ↗
                  </span>
                </div>
              </div>
            ) : (
              <div
                className={`ea-book-face-front absolute inset-0 flex items-stretch overflow-hidden rounded-[20px] text-white ${
                  current.frameLayout === 'square'
                    ? 'gap-2.5 p-3 pl-3.5'
                    : 'gap-3 p-3.5 pl-4'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/55 via-white/10 to-transparent"
                />

                {current.image && (
                  <div
                    className={`relative z-10 shrink-0 self-stretch overflow-hidden rounded-[12px] border border-white/12 bg-[#101012] ${
                      current.frameLayout === 'square' ? 'w-[178px]' : 'w-[128px]'
                    }`}
                  >
                    <img
                      src={current.image}
                      alt={current.title}
                      width={current.frameLayout === 'square' ? 178 : 128}
                      height={190}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: current.objectPosition ?? '50% 50%' }}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div className="flex flex-col gap-1">
                    <span className="ea-mono text-[10px] tracking-[0.1em] uppercase text-[#a8a8a8]">
                      {current.year}
                    </span>
                    <span className="ea-mono text-[9px] leading-[1.3] tracking-[0.06em] uppercase text-white/85">
                      {current.subtitle}
                    </span>
                  </div>

                  <span
                    className={`ea-display font-bold leading-[1.15] tracking-[-0.02em] text-white ${
                      current.frameLayout === 'square' ? 'text-[15px]' : 'text-[17px]'
                    }`}
                  >
                    {current.title}
                  </span>

                  <div className="flex items-center justify-end border-t border-white/10 pt-2">
                    <span className="ea-mono text-[10px] uppercase tracking-[0.08em] text-[#d4d4d4] whitespace-nowrap">
                      Buka ↗
                    </span>
                  </div>
                </div>
              </div>
            )}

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
      const targetEl = e.target instanceof Element ? e.target : null
      if (targetEl?.closest('#tubelight-nav-root, .v4-indicator, .v3-intro-overlay')) {
        setVisible(false)
        return
      }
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
  wordmarkZLogoSrc,
  portrait = DEFAULT_PORTRAIT,
  intro = DEFAULT_INTRO,
  books = DEFAULT_BOOKS,
  bookCard = DEFAULT_BOOK_CARD,
  letter = DEFAULT_LETTER,
  socialLinks = DEFAULT_SOCIAL,
  mobileHero = DEFAULT_MOBILE_HERO,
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
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pt-5 pb-8 sm:px-[5%] lg:pt-4 lg:pb-6">
            {/* Giant Editorial Name Backdrop: unified hollow outline IMMS + transparent Z logo + KYY with full brutal RGB glitch */}
            <div
              ref={nameBackdropRef}
              data-build-slot="wordmark"
              aria-label={`${name.first} ${name.last}`}
              className="pointer-events-none relative z-10 flex w-full flex-col items-center justify-center pt-1 sm:pt-2 lg:absolute lg:inset-x-0 lg:bottom-[calc(var(--ea-desktop-portrait-h)*0.80)] lg:px-[5%] lg:pt-0"
            >
              <h1 className="flex w-full flex-nowrap items-center justify-center gap-x-[0.04em] whitespace-nowrap text-center text-[clamp(3.6rem,11.2vw,10.2rem)] leading-[0.86]">
                <DisplayWord
                  text={name.first}
                  variant="hollow"
                  glitchAll
                  glitchOffset={0}
                  delayBase={useStagedBuild ? 0.02 : 0.05}
                  started={wordmarkReady}
                />
                {wordmarkZLogoSrc && name.last.toUpperCase().startsWith('Z') ? (
                  <>
                    <span className="relative inline-flex h-[0.84em] w-[0.88em] shrink-0 items-center justify-center overflow-visible">
                      <m.span
                        className="relative inline-flex h-full w-full items-center justify-center"
                        initial={prefersReduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
                        animate={
                          wordmarkReady
                            ? { y: '0%', opacity: 1 }
                            : prefersReduced
                              ? { opacity: 0 }
                              : { y: '105%', opacity: 0 }
                        }
                        transition={{
                          duration: prefersReduced ? 0.2 : 0.72,
                          delay: prefersReduced ? 0 : useStagedBuild ? 0.14 : 0.22,
                          ease: EASE_OUT_EXPO,
                        }}
                      >
                        <img
                          src={wordmarkZLogoSrc}
                          alt=""
                          aria-hidden="true"
                          decoding="async"
                          className="ea-glitch-logo-cyan pointer-events-none absolute h-[1.08em] w-[1.08em] max-w-none select-none object-contain drop-shadow-[-4px_0_0_rgba(0,240,255,0.9)]"
                        />
                        <img
                          src={wordmarkZLogoSrc}
                          alt="Z"
                          decoding="async"
                          fetchPriority="high"
                          className="relative h-[1.08em] w-[1.08em] max-w-none shrink-0 translate-y-[0.01em] object-contain pointer-events-none select-none drop-shadow-[0_12px_32px_rgba(0,0,0,0.48)]"
                        />
                        <img
                          src={wordmarkZLogoSrc}
                          alt=""
                          aria-hidden="true"
                          decoding="async"
                          className="ea-glitch-logo-red pointer-events-none absolute h-[1.08em] w-[1.08em] max-w-none select-none object-contain drop-shadow-[4px_0_0_rgba(255,30,62,0.9)]"
                        />
                        <img
                          src={wordmarkZLogoSrc}
                          alt=""
                          aria-hidden="true"
                          decoding="async"
                          className="ea-glitch-logo-slice pointer-events-none absolute h-[1.08em] w-[1.08em] max-w-none select-none object-contain drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                        />
                      </m.span>
                    </span>
                    <DisplayWord
                      text={name.last.slice(1)}
                      variant="hollow"
                      glitchAll
                      glitchOffset={4}
                      delayBase={useStagedBuild ? 0.185 : 0.265}
                      started={wordmarkReady}
                    />
                  </>
                ) : (
                  <DisplayWord
                    text={name.last}
                    variant="hollow"
                    glitchAll
                    glitchOffset={4}
                    delayBase={useStagedBuild ? 0.14 : 0.22}
                    started={wordmarkReady}
                  />
                )}
              </h1>

              {/* Mobile-only concise single-line subtitle right beneath IMMSZKYY */}
              <m.p
                data-build-slot="mobile-subtitle"
                initial={{ opacity: 0, y: 8 }}
                animate={columnsReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                transition={{
                  duration: prefersReduced ? 0.2 : 0.55,
                  delay: prefersReduced ? 0 : 0.14,
                  ease: EASE_OUT_EXPO,
                }}
                className="mt-2.5 whitespace-nowrap text-center ea-mono text-[clamp(9.5px,2.75vw,11.5px)] leading-none tracking-[0.15em] uppercase text-white/75 md:hidden"
              >
                <span>{mobileHero.subtitleTop}</span>
                {mobileHero.subtitleBottom && (
                  <span className="mt-1 block text-white/60">
                    {mobileHero.subtitleBottom}
                  </span>
                )}
              </m.p>
            </div>

            {/* Cut-out Portrait Centerpiece — Overlapping giant type on desktop, airy centerpiece on mobile */}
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
                  className="relative h-[clamp(330px,54vh,460px)] origin-[52%_38%] will-change-transform lg:h-[var(--ea-desktop-portrait-h)]"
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
              className="pointer-events-none hidden lg:flex lg:absolute lg:inset-x-0 lg:bottom-[calc(var(--ea-desktop-portrait-h)*0.80)] lg:z-30 lg:justify-center lg:px-[5%]"
            >
              <div className="flex w-full max-w-[1440px] flex-nowrap items-center justify-center gap-x-[0.04em] whitespace-nowrap text-center text-[clamp(3.6rem,11.2vw,10.2rem)] leading-[0.86] opacity-32">
                <DisplayWord
                  text={name.first}
                  variant="outline"
                  strokeColor="rgba(255, 255, 255, 0.36)"
                  delayBase={useStagedBuild ? 0.02 : 0.05}
                  started={wordmarkReady}
                />
                {wordmarkZLogoSrc && name.last.toUpperCase().startsWith('Z') ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-block h-[0.84em] w-[0.88em] shrink-0"
                    />
                    <DisplayWord
                      text={name.last.slice(1)}
                      variant="outline"
                      strokeColor="rgba(255, 255, 255, 0.36)"
                      delayBase={useStagedBuild ? 0.185 : 0.265}
                      started={wordmarkReady}
                    />
                  </>
                ) : (
                  <DisplayWord
                    text={name.last}
                    variant="outline"
                    strokeColor="rgba(255, 255, 255, 0.36)"
                    delayBase={useStagedBuild ? 0.14 : 0.22}
                    started={wordmarkReady}
                  />
                )}
              </div>
            </div>

            {/* Desktop & Tablet Split Editorial Columns (hidden on mobile <768px for clean airy composition) */}
            <div className="relative z-30 mt-5 hidden md:grid w-full grid-cols-1 items-end gap-8 lg:mt-auto lg:grid-cols-[minmax(280px,360px)_1fr_minmax(280px,330px)] lg:gap-6">
              {/* Left Column: Intro Copy + 3D Dark Folio Showcase */}
              <div data-build-slot="left-col" className="flex flex-col gap-3.5 lg:gap-3.5">
                <div className="space-y-2">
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
                  <h2 className="ea-display text-[clamp(1.38rem,1.95vw,2rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-white [text-wrap:balance]">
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
                    className="max-w-[34ch] text-[12.5px] leading-[1.52] text-[#bdbdbd] xl:text-[13.5px]"
                  >
                    {intro.description}
                  </m.p>
                </div>

                {/* Interactive 3D Dark Portfolio Folio (desktop only) */}
                <div className="hidden lg:block">
                  <HardcoverBookCarousel
                    books={books}
                    bookCard={bookCard}
                    started={columnsReady}
                  />
                </div>
              </div>

              {/* Center Spacer Column (occupied by cut-out portrait on desktop) */}
              <div className="hidden lg:block" aria-hidden="true" />

              {/* Right Column: Dark-Glass Studio Brief + Social Links */}
              <div data-build-slot="right-col" className="flex flex-col items-start gap-5 lg:items-end">
                <div className="hidden lg:block">
                  <StudioLetterPad letter={letter} started={columnsReady} />
                </div>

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

            {/* Mobile-only (<768px) Dual Crossed Marquee Ribbons + Bottom Scroll Cue */}
            <m.div
              data-mobile-hero-footer
              data-build-slot="mobile-ribbons"
              initial={{ opacity: 0, y: 14 }}
              animate={columnsReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{
                duration: prefersReduced ? 0.2 : 0.55,
                delay: prefersReduced ? 0 : 0.18,
                ease: EASE_OUT_EXPO,
              }}
              className="relative z-30 -mx-5 sm:-mx-[5.5%] mt-auto flex flex-col pt-1 md:hidden"
            >
              {/* Purple-circle zone: Upper dark tilted ribbon — concise "about me" craft summary */}
              <div
                aria-label="Tentang layanan Immszkyy"
                className="relative z-20 w-[108%] -ml-[4%] -rotate-[2.4deg] overflow-hidden border-y border-white/28 bg-[#151519]/95 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
              >
                <div className="ea-ribbon-track-left">
                  {[0, 1].map((dupIdx) => (
                    <div
                      key={dupIdx}
                      aria-hidden={dupIdx === 1}
                      className="flex shrink-0 items-center"
                    >
                      {mobileHero.aboutRibbonItems.map((item, itemIdx) => (
                        <Fragment key={`${dupIdx}-${itemIdx}`}>
                          <span className="ea-display whitespace-nowrap px-3 text-[15px] font-extrabold uppercase tracking-[0.04em] text-white">
                            {item}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[11px] text-white/55 select-none"
                          >
                            ✦
                          </span>
                        </Fragment>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Blue-circle zone: Lower counter-tilted high-contrast ribbon — real client reviews */}
              <div
                aria-label="Testimoni klien yang telah order"
                className="relative z-10 -mt-1.5 w-[108%] -ml-[4%] rotate-[1.7deg] overflow-hidden border-y border-black/15 bg-[#f4f4f6] py-1.5 text-[#0d0d10] shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
              >
                <div className="ea-ribbon-track-right">
                  {[0, 1].map((dupIdx) => (
                    <div
                      key={dupIdx}
                      aria-hidden={dupIdx === 1}
                      className="flex shrink-0 items-center"
                    >
                      {mobileHero.reviewsRibbonItems.map((review, reviewIdx) => (
                        <Fragment key={`${dupIdx}-${reviewIdx}`}>
                          <span className="ea-mono whitespace-nowrap px-3.5 text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#0d0d10]">
                            {review}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[10px] text-black/40 select-none"
                          >
                            ✦
                          </span>
                        </Fragment>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean bottom row matching Omnivalle footer cue */}
              <div className="flex items-center justify-between px-5 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))]">
                <a
                  href="#portfolio"
                  onClick={(e) => {
                    if (smoothScrollIfHash('#portfolio')) e.preventDefault()
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 ea-mono text-[10.5px] font-medium tracking-[0.14em] uppercase text-white/90 hover:text-white touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden="true">↓</span>
                  <span>{mobileHero.scrollLabel ?? 'SCROLL'}</span>
                </a>
                <span className="ea-mono text-[10px] tracking-[0.12em] uppercase text-white/60">
                  {mobileHero.editionLabel ?? '01 / 04 · 2026'}
                </span>
              </div>
            </m.div>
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
