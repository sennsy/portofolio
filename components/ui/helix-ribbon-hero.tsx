'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'

/**
 * HelixRibbonHero — 3D helix scroll showcase yang mendarat di grid 6 karya
 * pilihan bergaya kartu gelap matte (#19191b) dengan pratinjau penuh & lightbox.
 */

export type HelixProject = {
  /** Artwork still image / video poster path */
  src: string
  /** Optional video source for videography showcase */
  videoSrc?: string
  /** Caption under the card in the closing grid */
  title: string
  /** Optional category tag shown next to index */
  category?: string
  /** Short story / context displayed inside lightbox */
  description?: string
  /** CSS object-position focal point for full-bleed framing */
  objectPosition?: string
  /** Preferred desktop row width weight matching natural photo orientation */
  aspectWeight?: number
}

export interface HelixRibbonHeroProps {
  /** Stage height. Must be a definite length. */
  height?: string
  /** Screen heights of scroll the story takes. */
  screens?: number
  /** First line of the headline (solid white). */
  greeting?: string
  /** Second line, set under the first (outlined stroke). */
  name?: string
  /** Emblem or studio preview shown beside line 1. */
  portrait?: string
  portraitAlt?: string
  /** Up to twelve ride the ribbon; the first six fill the closing gallery. */
  projects?: HelixProject[]
  brand?: string
  links?: { label: string; href: string }[]
  cta?: { label: string; href: string }
  /** Whether to render the built-in top nav bar (off when embedded under site navbar). */
  showNav?: boolean
  /** Small label beside the headline. */
  count?: string
  bio?: string
  note?: { prefix: string; linkLabel: string; href: string }
  scrollHint?: string
  /** Field colour — defaults to transparent so #121215 + aurora glow flow seamlessly. */
  background?: string
  /** Type colour. */
  foreground?: string
  autoPlay?: boolean
  /** Optional extra Google Fonts stylesheet (null uses existing site Poppins & IBM Plex Mono). */
  fontHref?: string | null
  className?: string
}

const DEFAULT_PROJECTS: HelixProject[] = [
  {
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    title: "D' Alay Café",
    category: 'Bisnis kopi',
    description:
      'Bisnis kedai kopi dengan racikan rasa khas dan konsep branding yang santai dan berkarakter.',
    objectPosition: '50% 48%',
    aspectWeight: 0.56,
  },
  {
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    title: 'Coding & VS Code',
    category: 'VS Code',
    description:
      'Membangun website dan antarmuka interaktif melalui baris kode yang rapi di VS Code.',
    objectPosition: '52% 46%',
    aspectWeight: 0.75,
  },
  {
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    description:
      'Mengabadikan momen spesial dengan arahan pose, komposisi, dan pencahayaan yang hangat.',
    objectPosition: '50% 58%',
    aspectWeight: 0.75,
  },
  {
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    title: 'Foto Gunung',
    category: 'Pendakian',
    description:
      'Momen pendakian dan eksplorasi alam terbuka yang diabadikan langsung di jalur pegunungan.',
    objectPosition: '52% 44%',
    aspectWeight: 0.56,
  },
  {
    src: './assets/agustusan-thumb.jpg',
    videoSrc: '/assets/aistudio/AGUSTUSAN_2026__2__bfcfc2f5.mp4',
    title: 'Video Cinematik',
    category: 'Videografi',
    description:
      'Produksi dan penyuntingan video sinematik dengan transisi halus, warna hangat, dan ritme yang pas.',
    objectPosition: '50% 50%',
    aspectWeight: 1.78,
  },
  {
    src: '/assets/aistudio/1798121248392_924f9e32.png',
    title: 'Pahlawan Hati',
    category: 'Pahlawan Hati',
    description:
      'Walau tak memakai kostum superhero di dunia nyata, selalu siap hadir menjaga hati dengan tulus.',
    objectPosition: '50% 45%',
    aspectWeight: 1.11,
  },
]

const DEFAULT_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'Portofolio', href: '#portfolio' },
  { label: 'Kontak', href: '#kontak' },
]

// #region motion
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
/** 0 before a, 1 after b, linear between. */
export const seg = (p: number, a: number, b: number) =>
  clamp01((p - a) / (b - a))
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)

/** Scroll windows of the story, 0 to 1 over the pin. */
export const PHASE = {
  bio: [0, 0.08],
  split: [0.06, 0.34],
  helix: [0.02, 0.6],
  grid: [0.52, 0.66],
  gridStagger: 0.02,
  gridScroll: [0.8, 1],
  /** reduced motion: fades in place instead */
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
}

/** Cards per helix turn, and the turn's rise in card heights. */
export const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 }

/** Headline lines slide apart: line one right, line two left, by this fraction of the width. */
export function headline(p: number) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]))
  return { l1: t, l2: -t, gone: t >= 1 }
}

/** Where the ribbon is: rise 0 = hidden below, 1 = gone above; spin in radians. */
export function helix(p: number) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1])
  return {
    rise: easeSine(t) * 0.35 + t * 0.65,
    spin: -0.85 * Math.PI + t * 2.1 * Math.PI,
    t,
  }
}

/** Landing progress of grid card i. */
export function gridCard(p: number, i: number) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])))
}

export function gridScroll(p: number) {
  return easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]))
}

/** Autoplay: play forward, hold on the grid, rewind, rest on the hero, repeat. */
export const AUTO = { play: 10000, hold: 2400, rewind: 3400, rest: 1600 }
export function autoProgress(ms: number) {
  const cycle = AUTO.play + AUTO.hold + AUTO.rewind + AUTO.rest
  const m = ((ms % cycle) + cycle) % cycle
  if (m < AUTO.play) return easeSine(m / AUTO.play)
  if (m < AUTO.play + AUTO.hold) return 1
  if (m < AUTO.play + AUTO.hold + AUTO.rewind) {
    return 1 - easeSine((m - AUTO.play - AUTO.hold) / AUTO.rewind)
  }
  return 0
}
// #endregion

const CSS = [
  '.hrh-root{position:relative;width:100%;isolation:isolate;overflow:visible}',
  '.hrh-root *,.hrh-root *::before,.hrh-root *::after{box-sizing:border-box}',
  '.hrh-root img{max-width:none;display:block}',
  ".hrh-stage{position:sticky;top:0;overflow:hidden;color:var(--hrh-fg);background:var(--hrh-bg);--hrh-g:clamp(24px,4vw,56px);font-family:'Poppins','Figtree',ui-sans-serif,system-ui,sans-serif}",
  '.hrh-stage::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:none}',
  '.hrh-divider-wrap{width:100%;max-width:1080px;margin:0 auto;padding:0 clamp(24px,5vw,64px);box-sizing:border-box}',
  '.hrh-divider{width:100%;height:1px;background:rgba(237,237,237,.08);border:0;margin:0}',
  '.hrh-view{position:absolute;inset:0;z-index:2;perspective-origin:50% 50%}',
  '.hrh-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}',
  '.hrh-screw,.hrh-group{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}',
  '.hrh-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden}',
  ".hrh-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:'Poppins','Inter',system-ui,sans-serif;font-weight:800;line-height:.94;letter-spacing:-0.04em;text-transform:uppercase}",
  '.hrh-line-outline{color:transparent;-webkit-text-stroke:1.6px rgba(237,237,237,.52)}',
  '.hrh-ch{display:inline-block}',
  '.hrh-port{position:absolute;left:0;top:0;overflow:hidden;border-radius:16px;background:#19191b;border:1px solid rgba(237,237,237,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;padding:12%}',
  '.hrh-port img{width:100%;height:100%;object-fit:contain}',
  '.hrh-root:not([data-ready=true]) .hrh-view,.hrh-root:not([data-ready=true]) .hrh-count,.hrh-root:not([data-ready=true]) .hrh-fade{visibility:hidden}',
  '.hrh-root[data-ready=true] .hrh-ch{animation:hrh-rise .7s cubic-bezier(.22,1,.36,1) both}',
  '.hrh-root[data-ready=true] .hrh-port{animation:hrh-port .8s cubic-bezier(.22,1,.36,1) .32s both}',
  '.hrh-root[data-ready=true] .hrh-fade{animation:hrh-fade .5s ease-out .4s both}',
  '.hrh-nav{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;justify-content:space-between;padding:var(--hrh-g);padding-top:calc(var(--hrh-g) * .7);padding-bottom:calc(var(--hrh-g) * .7);font-size:13px;font-weight:500;line-height:1}',
  '.hrh-nav a{color:inherit;text-decoration:none}',
  '.hrh-nav a:hover{opacity:.75}',
  '.hrh-links{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:.7em;white-space:nowrap}',
  '.hrh-links span{opacity:.75}',
  '.hrh-eyebrow{position:absolute;left:max(28px,calc(50% - 580px));top:clamp(92px,10.5vh,112px);z-index:4;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:12px;font-weight:400;letter-spacing:.02em;color:#85858b}',
  '.hrh-foot{position:absolute;left:max(28px,calc(50% - 580px));right:max(28px,calc(50% - 580px));bottom:clamp(24px,4vh,40px);z-index:4;display:flex;align-items:flex-end;justify-content:space-between;gap:24px}',
  '.hrh-foot-left{display:flex;flex-direction:column;gap:8px;max-width:34em}',
  '.hrh-bio{margin:0;font-size:clamp(14px,1.08vw,16px);font-weight:400;line-height:1.5;letter-spacing:0;color:#a1a1a6}',
  '.hrh-note{margin:0;font-size:13px;font-weight:400;line-height:1.4;color:#85858b}',
  '.hrh-note a{color:#ededed;font-weight:500;text-decoration:none;border-bottom:1px solid rgba(237,237,237,.32);padding-bottom:1px;transition:border-color .16s ease,opacity .16s ease}',
  '.hrh-note a:hover{border-color:#ededed;opacity:.85}',
  '.hrh-hint{font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:12px;font-weight:400;letter-spacing:.02em;line-height:1;white-space:nowrap;color:#85858b}',
  '.hrh-count{position:absolute;left:0;top:0;z-index:3;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:12px;font-weight:400;letter-spacing:.02em;font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap;color:#85858b}',

  /* =========================================================
     CLOSING PORTFOLIO GRID (6 matte cards with full-frame media)
     ========================================================= */
  '.hrh-grid-wrap{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;justify-content:center;padding:clamp(84px,10.5vh,108px) clamp(20px,4vw,56px) clamp(20px,3vh,36px);pointer-events:none;overflow-y:auto;overscroll-behavior:contain}',
  '.hrh-grid-inner{width:100%;max-width:1220px;margin:0 auto;display:flex;flex-direction:column;gap:clamp(14px,1.8vh,20px)}',
  '.hrh-grid-head{display:flex;align-items:center;justify-content:space-between;gap:16px;opacity:0;transform:translateY(14px);will-change:opacity,transform}',
  '.hrh-grid-eyebrow{font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:11.5px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;color:#85858b;line-height:1.4}',
  '.hrh-grid-eyebrow b{color:#ededed;font-weight:600}',
  '.hrh-grid-ig{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid rgba(237,237,237,.14);background:rgba(25,25,27,.82);color:#ededed;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:10.5px;font-weight:500;letter-spacing:.07em;text-transform:uppercase;text-decoration:none;white-space:nowrap;transition:border-color .18s ease,background-color .18s ease,color .18s ease}',
  '.hrh-grid-ig:hover{border-color:rgba(237,237,237,.36);background:#222226;color:#ffffff}',
  '.hrh-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(12px,1.6vw,20px)}',
  '.hrh-card{position:relative;display:flex;flex-direction:column;width:100%;padding:10px 10px 14px;margin:0;border-radius:16px;background:#19191b;border:1px solid rgba(237,237,237,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.06);color:#ededed;text-align:left;font:inherit;cursor:pointer;opacity:0;transform:translateY(24px);will-change:opacity,transform;transition:border-color .2s ease,background-color .2s ease,box-shadow .2s ease}',
  '.hrh-card:hover{border-color:rgba(237,237,237,.22);background:#1d1d20;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 18px 36px rgba(0,0,0,.38)}',
  '.hrh-card:focus-visible{outline:2px solid #ffffff;outline-offset:2px}',
  '.hrh-card-img{position:relative;width:100%;aspect-ratio:16/10;border-radius:8px;overflow:hidden;background:#101012}',
  '.hrh-card-bg{position:absolute;inset:-14%;width:128%;height:128%;object-fit:cover;filter:blur(18px) brightness(.44) saturate(1.08);transform:scale(1.05);pointer-events:none;z-index:0}',
  '.hrh-card-fg{position:relative;z-index:1;width:100%;height:100%;object-fit:contain;display:block;transition:transform .45s cubic-bezier(.22,1,.36,1)}',
  '.hrh-card:hover .hrh-card-fg{transform:scale(1.025)}',
  '.hrh-video-badge{position:absolute;top:8px;right:8px;z-index:2;padding:3px 8px;border-radius:6px;background:rgba(12,12,14,.88);border:1px solid rgba(255,255,255,.16);color:#ededed;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:9.5px;font-weight:500;letter-spacing:.1em;text-transform:uppercase;pointer-events:none}',
  '.hrh-card-cap{padding:11px 4px 1px;min-width:0}',
  '.hrh-card-title{display:block;font-family:"Poppins",sans-serif;font-size:clamp(13px,1.05vw,15px);font-weight:600;line-height:1.25;letter-spacing:-0.01em;color:#ededed;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.hrh-card-sub{display:block;margin-top:3px;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:10.5px;font-weight:400;letter-spacing:.06em;text-transform:uppercase;color:#85858b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

  /* Lightbox */
  '.hrh-lightbox{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(9,9,11,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}',
  '.hrh-lightbox-inner{position:relative;max-width:min(92vw,720px);max-height:90vh;display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:#121215}',
  '.hrh-lightbox-img{max-width:100%;max-height:66vh;width:auto;height:auto;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:#09090b;object-fit:contain}',
  '.hrh-lightbox-meta{width:100%;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:0 2px}',
  '.hrh-lightbox-title{font-family:"Poppins",sans-serif;font-size:18px;font-weight:700;letter-spacing:-0.015em;color:#ffffff}',
  '.hrh-lightbox-desc{margin:4px 0 0;font-family:"Poppins",sans-serif;font-size:13px;line-height:1.5;color:#a1a1a6}',
  '.hrh-lightbox-cat{font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#85858b;font-variant-numeric:tabular-nums}',
  '.hrh-lightbox-nav{display:flex;align-items:center;gap:8px;flex-shrink:0}',
  '.hrh-lightbox-btn{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:transparent;color:#ffffff;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .16s ease,color .16s ease,border-color .16s ease}',
  '.hrh-lightbox-btn:hover{background:#ffffff;color:#09090b;border-color:#ffffff}',
  '.hrh-lightbox-close{position:fixed;top:20px;right:24px;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.24);background:rgba(9,9,11,.8);color:#ffffff;font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .16s ease,color .16s ease}',
  '.hrh-lightbox-close:hover{background:#ffffff;color:#09090b}',

  '@keyframes hrh-rise{from{transform:translateY(60%);filter:blur(12px);opacity:0}60%{opacity:1}to{transform:none;filter:blur(0);opacity:1}}',
  '@keyframes hrh-port{from{clip-path:inset(0 0 100% 0);filter:blur(8px)}to{clip-path:inset(0 0 0 0);filter:blur(0)}}',
  '@keyframes hrh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',

  /* Tablet tweak (720-1023px) */
  '@media (max-width:1023px) and (min-width:720px){.hrh-grid-wrap{padding:88px 24px 28px}.hrh-card{padding:8px 8px 12px;border-radius:14px}.hrh-card-img{aspect-ratio:4/3}}',

  /* Mobile (<720px): crisp 2x3 grid clearing navbar and bottom-right counter */
  '@media (max-width:719px){.hrh-links{display:none}.hrh-eyebrow{left:24px;top:80px}.hrh-foot{left:24px;right:24px;bottom:24px;flex-direction:column;align-items:flex-start;gap:12px}.hrh-grid-wrap{justify-content:flex-start;padding:70px 14px 54px}.hrh-grid-inner{gap:10px}.hrh-grid-head{flex-direction:column;align-items:flex-start;gap:8px}.hrh-grid-eyebrow{font-size:10px}.hrh-grid-ig{padding:5px 11px;font-size:9.5px}.hrh-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.hrh-card{padding:7px 7px 10px;border-radius:12px}.hrh-card-img{aspect-ratio:4/3;border-radius:7px}.hrh-card-cap{padding:8px 2px 0}.hrh-card-title{font-size:12px}.hrh-card-sub{font-size:9px;margin-top:2px}.hrh-video-badge{top:5px;right:5px;font-size:8.5px;padding:2px 6px}.hrh-lightbox-desc{font-size:12px}}',

  '@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}.hrh-card-fg{transition:none}}',
].join('\n')

const px = (v: number) => v.toFixed(2) + 'px'

function prefersReduced() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function HelixRibbonHero({
  height = '100svh',
  screens = 2.6,
  greeting = 'PORTOFOLIO',
  name = 'KARYA.',
  portrait,
  portraitAlt = 'Logo Immszkyy',
  projects = DEFAULT_PROJECTS,
  brand = 'IMMSZKYY',
  links = DEFAULT_LINKS,
  cta = { label: 'Kontak', href: '#kontak' },
  showNav = false,
  count,
  bio = "Bisnis kopi D' Alay Café, coding VS Code, fotografi prewedding, pendakian gunung, video cinematik, hingga kepahlawanan hati.",
  note = {
    prefix: 'Koleksi lengkap tersedia di Instagram',
    linkLabel: '@immszkyy',
    href: 'https://www.instagram.com/izmedtzz/',
  },
  scrollHint = 'Scroll ↓',
  background = 'transparent',
  foreground = '#ffffff',
  autoPlay = false,
  fontHref = null,
  className,
}: HelixRibbonHeroProps) {
  const rootRef = React.useRef<HTMLElement | null>(null)
  const stageRef = React.useRef<HTMLDivElement | null>(null)
  const viewRef = React.useRef<HTMLDivElement | null>(null)
  const groupRef = React.useRef<HTMLDivElement | null>(null)
  const screwRef = React.useRef<HTMLDivElement | null>(null)
  const l1Ref = React.useRef<HTMLDivElement | null>(null)
  const l2Ref = React.useRef<HTMLDivElement | null>(null)
  const portRef = React.useRef<HTMLDivElement | null>(null)
  const countRef = React.useRef<HTMLDivElement | null>(null)
  const footRef = React.useRef<HTMLDivElement | null>(null)
  const gridWrapRef = React.useRef<HTMLDivElement | null>(null)
  const gridHeadRef = React.useRef<HTMLDivElement | null>(null)
  const gridRef = React.useRef<HTMLDivElement | null>(null)
  const eyebrowRef = React.useRef<HTMLDivElement | null>(null)

  const ribbon = React.useMemo(() => {
    if (projects.length === 0) return []
    const filled: HelixProject[] = []
    while (filled.length < 12) {
      filled.push(...projects)
    }
    return filled.slice(0, 12).reverse()
  }, [projects])
  const tiles = React.useMemo(() => projects.slice(0, 6), [projects])
  const resolvedCount = count ?? `${String(tiles.length).padStart(2, '0')} karya pilihan`

  const [ready, setReady] = React.useState(false)
  const [reduced, setReduced] = React.useState(false)
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null)

  React.useEffect(() => {
    setReduced(prefersReduced())
    let live = true
    const go = () => live && setReady(true)
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    const t = window.setTimeout(go, 1800)
    if (fonts) {
      Promise.all([
        fonts.load('300 40px Poppins'),
        fonts.load('700 18px Poppins'),
        fonts.load('800 100px Poppins'),
        fonts.load("500 12px 'IBM Plex Mono'"),
      ])
        .catch(() => undefined)
        .then(go)
    } else {
      go()
    }
    return () => {
      live = false
      window.clearTimeout(t)
    }
  }, [])

  React.useEffect(() => {
    if (lightboxIdx === null || tiles.length === 0) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      else if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % tiles.length
        )
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + tiles.length) % tiles.length
        )
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [lightboxIdx, tiles.length])

  React.useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const view = viewRef.current
    const group = groupRef.current
    const screw = screwRef.current
    const l1 = l1Ref.current
    const l2 = l2Ref.current
    const port = portRef.current
    const countEl = countRef.current
    const foot = footRef.current
    const gridWrap = gridWrapRef.current
    const gridHead = gridHeadRef.current
    const gridEl = gridRef.current
    const eyebrowEl = eyebrowRef.current
    if (
      !ready ||
      !root ||
      !stage ||
      !view ||
      !group ||
      !screw ||
      !l1 ||
      !l2 ||
      !countEl ||
      !foot ||
      !gridWrap ||
      !gridEl
    ) {
      return
    }

    const slices = Array.from(screw.children) as HTMLDivElement[]
    const n = ribbon.length
    const S = HELIX.slices

    const L = {
      W: 0,
      H: 0,
      R: 0,
      cw: 0,
      ch: 0,
      pitch: 0,
      dTheta: 0,
      persp: 0,
      zHead: 0,
      l1x: 0,
      l2x: 0,
    }

    const layout = () => {
      const W = stage.clientWidth
      const H = stage.clientHeight
      if (!W || !H) return
      L.W = W
      L.H = H
      const mobile = W < 720

      // 3D helix sized cleanly for vertical design posters (0.8 aspect)
      const U = Math.max(Math.min(W, H * 1.5), H * 0.6)
      L.cw = U * (mobile ? 0.33 : 0.26)
      L.ch = L.cw / 0.8
      L.dTheta = (Math.PI * 2) / HELIX.perTurn
      L.R = L.cw / L.dTheta
      L.pitch = L.ch * 1.18
      L.persp = U * 1.08
      view.style.perspective = px(L.persp)
      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2)
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2)
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI

      for (let k = 0; k < slices.length; k++) {
        const back = k % 2
        const i = Math.floor(k / (2 * S))
        const j = Math.floor(k / 2) % S
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S)
        const y = -(L.pitch * a) / (Math.PI * 2)
        const el = slices[k]
        el.style.width = px(sw + 2)
        el.style.height = px(L.ch)
        el.style.backgroundSize = px(sw * S) + ' ' + px(L.ch)
        el.style.backgroundPosition =
          px(1 - (back ? S - 1 - j : j) * sw) + ' 0px'
        el.style.transform =
          'rotateY(' +
          ((a * 180) / Math.PI).toFixed(3) +
          'deg) translate3d(' +
          px(-sw / 2 - 1) +
          ',' +
          px(y - L.ch / 2 + dy / 2) +
          ',' +
          px(L.R) +
          ') skewY(' +
          (-skew).toFixed(3) +
          'deg)' +
          (back ? ' translateX(' + px(sw + 2) + ') rotateY(180deg)' : '')
      }

      // Poppins 800 headline measured at 100px, matching #hero and marquee
      L.zHead = -L.R * 0.44
      const s = L.persp / (L.persp - L.zHead)
      l1.style.fontSize = '100px'
      l2.style.fontSize = '100px'
      const w1 = l1.offsetWidth
      const w2 = l2.offsetWidth
      const cap = 0.78
      const base = 0.88
      const lead1 = l1.querySelector('[data-lead]') as HTMLElement | null
      const hasSecondWord = greeting.trim().includes(' ')
      const o2 =
        hasSecondWord && lead1 ? lead1.offsetWidth / 100 : (w1 / 100) * 0.22
      const hasPortrait = Boolean(port && portrait)
      const pw = hasPortrait ? cap * 0.92 : 0
      const gap = hasPortrait ? 0.08 : 0
      const lg = cap * 0.14
      const bw = Math.max(w1 / 100 + gap + pw, o2 + w2 / 100)
      const bh = cap * 2 + lg
      const f = Math.min(
        ((mobile ? 0.86 : 0.72) * W) / bw,
        ((mobile ? 0.3 : 0.38) * H) / bh
      )
      const capH = cap * f
      const left = -(bw * f) / 2 + (mobile ? 0 : W * 0.01)
      const topY = H * (mobile ? -0.09 : -0.07) - (bh * f) / 2
      const place = (el: HTMLElement, x: number, capTop: number) => {
        el.style.fontSize = px(f / s)
        el.dataset.x = String(x / s)
        el.dataset.y = String((capTop - base * f + capH) / s)
      }
      place(l1, left, topY)
      place(l2, left + o2 * f, topY + capH + lg * f)
      L.l1x = left
      L.l2x = left + o2 * f
      if (port) {
        port.style.width = px((pw * f) / s)
        port.style.height = px(capH / s)
        port.dataset.x = String((left + (w1 / 100 + gap) * f) / s)
        port.dataset.y = String(topY / s)
      }

      const ch = countEl.offsetHeight
      const baseline2 = topY + capH * 2 + lg * f
      if (mobile) {
        countEl.style.left = px(W / 2 + left)
        countEl.style.top = px(H / 2 + baseline2 + 16)
      } else {
        countEl.style.left = px(W / 2 + left)
        countEl.style.top = px(H / 2 + baseline2 - ch * 0.65)
      }
      draw(true)
    }

    let cur = 0
    let goal = 0
    const shade = new Float32Array(slices.length).fill(-1)

    const draw = (force?: boolean) => {
      const p = cur
      const { W, H } = L
      if (!W) return
      const calm = reduced

      const hd = headline(p)
      const out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1
      const shift = W * 0.95
      const z = L.zHead
      const s = L.persp / (L.persp - z)
      const setHead = (el: HTMLElement, dx: number) => {
        const x = Number(el.dataset.x) + dx / s
        const y = Number(el.dataset.y)
        el.style.transform =
          'translate3d(' + px(x) + ',' + px(y) + ',' + px(z) + ')'
        el.style.opacity = calm ? String(out) : hd.gone ? '0' : '1'
      }
      setHead(l1, calm ? 0 : hd.l1 * shift)
      if (port) setHead(port, calm ? 0 : hd.l1 * shift)
      setHead(l2, calm ? 0 : hd.l2 * shift)

      const bioT = calm ? 1 - out : seg(p, PHASE.bio[0], PHASE.bio[1])
      foot.style.opacity = String(1 - bioT)
      foot.style.transform = 'translateY(' + px(bioT * 36) + ')'
      foot.style.pointerEvents = bioT > 0.7 ? 'none' : 'auto'

      if (eyebrowEl) {
        eyebrowEl.style.opacity = String(1 - bioT)
        eyebrowEl.style.visibility = bioT > 0.96 ? 'hidden' : 'visible'
      }

      const cT = calm ? 1 - out : seg(p, PHASE.split[0], PHASE.split[0] + 0.08)
      countEl.style.opacity = String(1 - cT)
      countEl.style.transform = 'translateX(' + px(-cT * 28) + ')'

      // Helix
      const hx = helix(p)
      if (calm || hx.t <= 0 || hx.t >= 1) {
        group.style.visibility = 'hidden'
      } else {
        group.style.visibility = 'visible'
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2)
        const reach = H / 2 + span / 2 + L.ch * 1.6
        const rise = reach - hx.rise * 2 * reach
        const phi = hx.spin
        const screwY = -(L.pitch * phi) / (Math.PI * 2)
        const centre = -(span / 2) + screwY
        group.style.transform =
          'translate3d(' +
          px(-W * 0.04) +
          ',' +
          px(rise - centre) +
          ',' +
          px(-L.R) +
          ') rotateZ(' +
          HELIX.tiltZ +
          'deg) rotateX(' +
          HELIX.tiltX +
          'deg)'
        screw.style.transform =
          'rotateY(' +
          ((phi * 180) / Math.PI).toFixed(3) +
          'deg) translateY(' +
          px(screwY) +
          ')'
        for (let k = 0; k < slices.length; k++) {
          const i = Math.floor(k / (2 * S))
          const j = Math.floor(k / 2) % S
          const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi
          const c = k % 2 ? -Math.cos(a) : Math.cos(a)
          if (c < -0.05) continue
          const b = 0.66 + 0.34 * Math.max(0, c)
          if (force || Math.abs(b - shade[k]) > 0.015) {
            shade[k] = b
            slices[k].style.filter = 'brightness(' + b.toFixed(3) + ')'
          }
        }
      }

      // Closing 6-card portfolio grid reveal
      const cards = Array.from(gridEl.children) as HTMLElement[]
      let maxT = 0
      for (let i = 0; i < cards.length; i++) {
        const gT = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : gridCard(p, i)
        if (gT > maxT) maxT = gT
        cards[i].style.opacity = String(gT)
        cards[i].style.transform = calm
          ? 'none'
          : 'translateY(' + px((1 - gT) * 28) + ')'
      }
      if (gridHead) {
        const hT = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : gridCard(p, 0)
        gridHead.style.opacity = String(hT)
        gridHead.style.transform = calm
          ? 'none'
          : 'translateY(' + px((1 - hT) * 16) + ')'
      }
      gridWrap.style.pointerEvents = maxT > 0.72 ? 'auto' : 'none'
    }

    const target = () => {
      const r = root.getBoundingClientRect()
      const run = r.height - stage.offsetHeight
      return run > 0 ? clamp01(-r.top / run) : 0
    }

    let auto = autoPlay && !reduced && target() < 0.002
    let autoT0 = -1
    const INTRO = 1400
    const stop = () => {
      if (!auto) return
      auto = false
      goal = target()
    }
    let raf = 0
    let last = performance.now()
    const start = last
    const tick = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      if (auto) {
        if (now - start > INTRO) {
          if (autoT0 < 0) autoT0 = now
          goal = autoProgress(now - autoT0)
        } else {
          goal = 0
        }
      } else {
        goal = target()
      }
      if (reduced) cur = goal
      else {
        const k = 1 - Math.exp(-dt / (auto ? 40 : 110))
        cur += (goal - cur) * k
        if (Math.abs(goal - cur) < 0.00005) cur = goal
      }
      draw()
      raf = visible ? requestAnimationFrame(tick) : 0
    }

    let visible = true
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(root)
    const onUser = () => stop()
    const onScroll = () => {
      if (auto && Math.abs(target() - 0) > 0.002) stop()
    }
    window.addEventListener('wheel', onUser, { passive: true })
    window.addEventListener('touchstart', onUser, { passive: true })
    window.addEventListener('keydown', onUser)
    window.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(() => layout())
    ro.observe(stage)
    layout()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        layout()
        window.dispatchEvent(new Event('resize'))
      })
    }
    cur = auto ? 0 : target()
    draw(true)
    root.setAttribute('data-ready', 'true')
    window.dispatchEvent(new Event('resize'))
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('wheel', onUser)
      window.removeEventListener('touchstart', onUser)
      window.removeEventListener('keydown', onUser)
      window.removeEventListener('scroll', onScroll)
    }
  }, [ready, reduced, autoPlay, greeting, name, portrait, ribbon.length, tiles.length])

  const letters = (text: string, delay0: number) =>
    Array.from(text).map((c, i) => (
      <span
        key={i}
        className="hrh-ch"
        style={{ animationDelay: delay0 + i * 0.045 + 's' }}
      >
        {c === ' ' ? (
          <span style={{ display: 'inline-block', width: '0.12em' }} />
        ) : (
          c
        )}
      </span>
    ))
  const firstWord = greeting.split(' ')[0]
  const restWords = greeting.slice(firstWord.length)
  const lightboxItem =
    lightboxIdx !== null ? tiles[lightboxIdx] ?? null : null

  return (
    <div
      ref={(el) => {
        rootRef.current = el
      }}
      className={'hrh-root' + (className ? ' ' + className : '')}
      style={{
        height: 'calc(' + height + ' * ' + (screens + 1) + ')',
        ['--hrh-bg' as string]: background,
        ['--hrh-fg' as string]: foreground,
      }}
      aria-label={greeting + ' ' + name}
    >
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <style>{CSS}</style>

      <div className="hrh-divider-wrap" aria-hidden="true">
        <hr className="hrh-divider" />
      </div>

      <div ref={stageRef} className="hrh-stage" style={{ height, width: '100%' }}>
        <div ref={eyebrowRef} className="hrh-eyebrow">
          <span className="hrh-fade" style={{ display: 'inline-block' }}>
            Portofolio
          </span>
        </div>

        <div ref={viewRef} className="hrh-view">
          <div className="hrh-scene">
            <h2
              ref={l1Ref}
              className="hrh-line"
              style={{ margin: 0 }}
              aria-label={greeting + ' ' + name}
            >
              <span data-lead="" style={{ display: 'inline-block' }}>
                {letters(firstWord + (restWords ? ' ' : ''), 0.08)}
              </span>
              {restWords &&
                letters(
                  restWords.trimStart(),
                  0.08 + (firstWord.length + 1) * 0.045
                )}
            </h2>
            {portrait && (
              <div ref={portRef} className="hrh-port">
                <img
                  src={portrait}
                  alt={portraitAlt}
                  width={180}
                  height={180}
                  style={{ maxWidth: 'none' }}
                  draggable={false}
                />
              </div>
            )}
            <div
              ref={l2Ref}
              className="hrh-line hrh-line-outline"
              aria-hidden="true"
            >
              {letters(name, 0.28)}
            </div>
            <div
              ref={groupRef}
              className="hrh-group"
              aria-hidden="true"
              style={{ visibility: 'hidden' }}
            >
              <div ref={screwRef} className="hrh-screw">
                {ribbon.flatMap((pr, i) =>
                  Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                    <div
                      key={i + '-' + j}
                      className="hrh-slice"
                      style={{
                        backgroundImage: 'url(' + JSON.stringify(pr.src) + ')',
                      }}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div ref={countRef} className="hrh-count">
          <span className="hrh-fade" style={{ display: 'block' }}>
            {resolvedCount}
          </span>
        </div>

        {/* CLOSING 6-CARD PORTFOLIO GRID */}
        <div
          ref={gridWrapRef}
          className="hrh-grid-wrap"
          aria-label="Karya pilihan Immszkyy"
        >
          <div className="hrh-grid-inner">
            <div ref={gridHeadRef} className="hrh-grid-head">
              <div className="hrh-grid-eyebrow">
                <b>Karya Pilihan</b> — Klik kartu untuk detail
              </div>
              {note && (
                <a
                  href={note.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hrh-grid-ig"
                >
                  Selengkapnya {note.linkLabel} ↗
                </a>
              )}
            </div>

            <div ref={gridRef} className="hrh-grid">
              {tiles.map((pr, i) => (
                <button
                  key={pr.title + i}
                  type="button"
                  className="hrh-card"
                  onClick={() => setLightboxIdx(i)}
                  aria-label={`Buka pratinjau ${pr.title}`}
                >
                  <div className="hrh-card-img">
                    <img
                      src={pr.src}
                      alt=""
                      aria-hidden="true"
                      className="hrh-card-bg"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    {pr.videoSrc ? (
                      <video
                        src={pr.videoSrc}
                        poster={pr.src}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        draggable={false}
                        aria-label={pr.title}
                        className="hrh-card-fg"
                      />
                    ) : (
                      <img
                        src={pr.src}
                        alt={pr.title}
                        width={760}
                        height={991}
                        className="hrh-card-fg"
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    )}
                    {pr.videoSrc && (
                      <span className="hrh-video-badge" aria-hidden="true">
                        ▶ Video
                      </span>
                    )}
                  </div>
                  <div className="hrh-card-cap">
                    <span className="hrh-card-title">{pr.title}</span>
                    <span className="hrh-card-sub">
                      {pr.category ? `${pr.category} · ` : ''}
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div ref={footRef} className="hrh-foot">
          <div className="hrh-foot-left">
            <p className="hrh-bio hrh-fade">{bio}</p>
            {note && (
              <p className="hrh-note hrh-fade">
                {note.prefix}{' '}
                <a
                  href={note.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {note.linkLabel}
                </a>
              </p>
            )}
          </div>
          <span className="hrh-hint hrh-fade">{scrollHint}</span>
        </div>

        {showNav && (
          <nav className="hrh-nav hrh-fade" aria-label="Main">
            <a href="#hero">{brand}</a>
            <div className="hrh-links">
              {links.map((l, i) => (
                <React.Fragment key={l.label}>
                  {i > 0 && <span aria-hidden="true">/</span>}
                  <a href={l.href}>{l.label}</a>
                </React.Fragment>
              ))}
            </div>
            <a href={cta.href}>{cta.label}</a>
          </nav>
        )}
      </div>

      <div className="hrh-divider-wrap" aria-hidden="true">
        <hr className="hrh-divider" />
      </div>

      {lightboxItem && lightboxIdx !== null && typeof document !== 'undefined' && createPortal(
        <div
          className="hrh-lightbox"
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            className="hrh-lightbox-close"
            aria-label="Tutup pratinjau"
            onClick={() => setLightboxIdx(null)}
          >
            &times;
          </button>
          <div
            className="hrh-lightbox-inner"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxItem.videoSrc ? (
              <video
                src={lightboxItem.videoSrc}
                poster={lightboxItem.src}
                controls
                autoPlay
                playsInline
                className="hrh-lightbox-img"
              />
            ) : (
              <img
                src={lightboxItem.src}
                alt={lightboxItem.title}
                className="hrh-lightbox-img"
                width={760}
                height={991}
              />
            )}
            <div className="hrh-lightbox-meta">
              <div>
                <div className="hrh-lightbox-cat">
                  {lightboxItem.category ?? 'Karya'} ·{' '}
                  {String(lightboxIdx + 1).padStart(2, '0')}/
                  {String(tiles.length).padStart(2, '0')}
                </div>
                <div className="hrh-lightbox-title">{lightboxItem.title}</div>
                {lightboxItem.description && (
                  <p className="hrh-lightbox-desc">{lightboxItem.description}</p>
                )}
              </div>
              <div className="hrh-lightbox-nav">
                <button
                  type="button"
                  className="hrh-lightbox-btn"
                  aria-label="Karya sebelumnya"
                  onClick={() =>
                    setLightboxIdx((prev) =>
                      prev === null ? null : (prev - 1 + tiles.length) % tiles.length
                    )
                  }
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="hrh-lightbox-btn"
                  aria-label="Karya berikutnya"
                  onClick={() =>
                    setLightboxIdx((prev) =>
                      prev === null ? null : (prev + 1) % tiles.length
                    )
                  }
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
