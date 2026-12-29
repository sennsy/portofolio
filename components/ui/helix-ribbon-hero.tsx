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
  /** Optional caption subtitle used in the v3 rooms layout */
  roomSubtitle?: string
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
    src: '/assets/aistudio/1798121411459_fbc5ceaf.webp',
    title: "D' Alay Café",
    category: 'Bisnis kopi',
    roomSubtitle: 'Bisnis kopi & branding',
    description:
      'Bisnis kedai kopi dengan racikan rasa khas dan konsep branding yang santai dan berkarakter.',
    objectPosition: '50% 50%',
    aspectWeight: 0.56,
  },
  {
    src: '/assets/aistudio/1798119049538__1__e746cab5.webp',
    title: 'Coding & VS Code',
    category: 'VS Code',
    roomSubtitle: 'Antarmuka web & kode',
    description:
      'Membangun website dan antarmuka interaktif melalui baris kode yang rapi di VS Code.',
    objectPosition: '50% 50%',
    aspectWeight: 0.75,
  },
  {
    src: '/assets/aistudio/1798118953114_4d733fef.webp',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    roomSubtitle: 'Arahan pose & cahaya',
    description:
      'Mengabadikan momen spesial dengan arahan pose, komposisi, dan pencahayaan yang hangat.',
    objectPosition: '50% 50%',
    aspectWeight: 0.75,
  },
  {
    src: '/assets/aistudio/1798119656501_df0f42d0.webp',
    title: 'Foto Gunung',
    category: 'Pendakian',
    roomSubtitle: 'Jalur pendakian alam',
    description:
      'Momen pendakian dan eksplorasi alam terbuka yang diabadikan langsung di jalur pegunungan.',
    objectPosition: '50% 50%',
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
    src: '/assets/aistudio/1798121248392_924f9e32.webp',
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
  "@font-face{font-family:'Host Grotesk';font-style:normal;font-weight:400 600;font-display:swap;src:url(https://fonts.gstatic.com/s/hostgrotesk/v5/co3BmWBnlCJ3U42vbbfdwMjZpFjm.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}",
  "@font-face{font-family:'Pliant';font-style:normal;font-weight:200 900;font-stretch:110%;font-display:swap;src:url(https://fonts.gstatic.com/s/pliant/v1/R70bjyYdl_WLNKbQM1u9.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}",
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
     CLOSING V3 ROOMS STAGE ("Empat ruang, satu malam panjang")
     Duplicate of /v3/index.html #rooms
     ========================================================= */
  '.hrh-rooms-wrap{position:absolute;inset:0;z-index:5;padding:0;margin:0;pointer-events:none;overflow:hidden;opacity:0;will-change:opacity;background:#101014}',
  ".hrh-rm-stage{--rm-c1:#ffffff;--rm-c2:#101014;--rm-c4:#f0654a;--rm-c6:#a9abb6;--rm-line:color-mix(in srgb,var(--rm-c1) 24%,transparent);--rm-f1:'Pliant','Poppins',Arial,sans-serif;--rm-f2:'Host Grotesk','Poppins',Arial,sans-serif;position:relative;display:grid;grid-template-columns:35.75vw 1fr;width:100%;height:100%;background:var(--rm-c2);color:var(--rm-c1);overflow:hidden}",
  '.hrh-rm-intro{position:relative;z-index:4;display:flex;flex-direction:column;justify-content:flex-end;gap:22px;padding:12svh 2.6vw 8svh;border-right:1px solid var(--rm-line);background:var(--rm-c2)}',
  '.hrh-rm-title{margin:0;font-family:var(--rm-f1);font-size:clamp(40px,5.4vw,92px);font-weight:230;font-stretch:110%;line-height:1;letter-spacing:-0.03em;color:var(--rm-c1)}',
  '.hrh-rm-ln{display:block}',
  '.hrh-rm-b{font-weight:760}',
  '.hrh-rm-desc{margin:0;font-family:var(--rm-f2);font-size:14px;font-weight:400;line-height:1.55;letter-spacing:0;color:var(--rm-c6);max-width:46ch}',
  '.hrh-rm-btn{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:50px;padding:0 24px;border:0;border-radius:0;background:var(--rm-c1);color:var(--rm-c2);font-family:var(--rm-f2);font-size:12px;font-weight:600;line-height:1;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:color .35s ease}',
  '.hrh-rm-btn::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--rm-c4);clip-path:inset(0 0 0 100%);transition:clip-path .55s cubic-bezier(.7,0,.2,1)}',
  '.hrh-rm-btn:focus-visible{outline:2px solid var(--rm-c1);outline-offset:3px}',
  '@media (hover:hover){.hrh-rm-btn:hover{color:var(--rm-c2)}.hrh-rm-btn:hover::before{clip-path:inset(0 0 0 0)}}',
  '.hrh-rm-plan{position:relative;overflow:hidden;display:grid;grid-template-columns:1.15fr 1fr 1fr;grid-template-rows:1fr 1fr;gap:1px;background:var(--rm-line)}',
  '.hrh-rm-room{position:relative;display:block;width:100%;height:100%;padding:0;margin:0;border:0;border-radius:0;overflow:hidden;background:var(--rm-c2);color:inherit;font:inherit;text-align:left;cursor:pointer;appearance:none;-webkit-appearance:none}',
  '.hrh-rm-room:nth-child(1){grid-column:1;grid-row:1 / span 2}',
  '.hrh-rm-room:nth-child(2){grid-column:2;grid-row:1}',
  '.hrh-rm-room:nth-child(3){grid-column:3;grid-row:1}',
  '.hrh-rm-room:nth-child(4){grid-column:2 / span 2;grid-row:2}',
  '.hrh-rm-room img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .65s cubic-bezier(.22,1,.36,1)}',
  '.hrh-rm-room:hover img{transform:scale(1.035)}',
  '.hrh-rm-room:focus-visible{outline:2px solid var(--rm-c4);outline-offset:-2px;z-index:5}',
  '.hrh-rm-veil{position:absolute;inset:0;z-index:1;background:var(--rm-c2);opacity:.9;pointer-events:none;will-change:opacity}',
  '.hrh-rm-cap{position:absolute;left:0;bottom:0;z-index:3;display:grid;gap:4px;max-width:92%;padding:14px 18px 16px;background:var(--rm-c2);transition:background-color .25s ease}',
  '.hrh-rm-room:hover .hrh-rm-cap{background:#18181f}',
  '.hrh-rm-name{font-family:var(--rm-f1);font-size:22px;font-weight:600;font-stretch:110%;line-height:1.15;letter-spacing:-0.01em;color:var(--rm-c1)}',
  '.hrh-rm-sub{font-family:var(--rm-f2);font-size:14px;font-weight:400;line-height:1.55;letter-spacing:0;color:var(--rm-c6)}',
  '.hrh-rm-lamp{position:absolute;left:18.254%;top:50%;z-index:2;width:46vw;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--rm-c4) 72%,transparent),color-mix(in srgb,var(--rm-c4) 26%,transparent) 50%,transparent);mix-blend-mode:screen;opacity:0;pointer-events:none;transform:translate(-50%,-50%);will-change:left,top,opacity}',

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

  /* Responsive v3 rooms stage matching /v3/index.html */
  '@media (max-width:899px){.hrh-rm-stage{grid-template-columns:1fr;grid-template-rows:auto 1fr}.hrh-rm-intro{padding:max(68px,calc(env(safe-area-inset-top,0px) + 56px)) 18px 22px;border-right:0;border-bottom:1px solid var(--rm-line);gap:14px}.hrh-rm-title{font-size:clamp(34px,10vw,48px)}.hrh-rm-desc{font-size:13px;line-height:1.45}.hrh-rm-btn{min-height:46px;font-size:11.5px}.hrh-rm-plan{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;min-height:0}.hrh-rm-room:nth-child(n){grid-column:auto;grid-row:auto}.hrh-rm-cap{padding:10px 12px 12px}.hrh-rm-name{font-size:16px}.hrh-rm-sub{font-size:12px;line-height:1.35}.hrh-rm-lamp{width:90vw}}',

  /* Mobile (<720px): keep opening hero spacing clean */
  '@media (max-width:719px){.hrh-links{display:none}.hrh-eyebrow{left:24px;top:80px}.hrh-foot{left:24px;right:24px;bottom:24px;flex-direction:column;align-items:flex-start;gap:12px}.hrh-lightbox-desc{font-size:12px}}',

  '@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}.hrh-rm-room img,.hrh-rm-btn::before{transition:none}}',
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
  const roomPlanRef = React.useRef<HTMLDivElement | null>(null)
  const roomLampRef = React.useRef<HTMLDivElement | null>(null)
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
  const rooms = React.useMemo(() => projects.slice(0, 4), [projects])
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
    const roomPlan = roomPlanRef.current
    const roomLamp = roomLampRef.current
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
      !roomPlan
    ) {
      return
    }

    const slices = Array.from(screw.children) as HTMLDivElement[]
    const veils = Array.from(roomPlan.querySelectorAll<HTMLElement>('.hrh-rm-veil'))
    const n = ribbon.length
    const S = HELIX.slices
    const sliceAngles = new Float32Array(slices.length)
    const sliceBack = new Uint8Array(slices.length)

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
        sliceAngles[k] = a
        sliceBack[k] = back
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
    let lastDrawn = -1
    const shade = new Float32Array(slices.length).fill(-1)

    const draw = (force?: boolean) => {
      const p = cur
      const { W, H } = L
      if (!W) return
      if (!force && Math.abs(p - lastDrawn) < 0.0001) return
      lastDrawn = p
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
          const a = sliceAngles[k] + phi
          const c = sliceBack[k] ? -Math.cos(a) : Math.cos(a)
          if (c < -0.05) continue
          const b = 0.66 + 0.34 * Math.max(0, c)
          if (force || Math.abs(b - shade[k]) > 0.025) {
            shade[k] = b
            slices[k].style.filter = 'brightness(' + b.toFixed(2) + ')'
          }
        }
      }

      // Closing v3 rooms stage reveal + coral lamp + sequential veil choreography
      const rmReveal = calm ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1]) : easeOut(seg(p, 0.49, 0.6))
      gridWrap.style.opacity = String(rmReveal)
      gridWrap.style.visibility = rmReveal > 0.01 ? 'visible' : 'hidden'
      gridWrap.style.pointerEvents = rmReveal > 0.72 ? 'auto' : 'none'

      const rmP = calm ? 1 : seg(p, 0.56, 0.96)
      for (let i = 0; i < veils.length; i++) {
        const vStart = i * 0.19
        const vEnd = vStart + 0.25
        const vClear = calm ? 1 : easeOut(seg(rmP, vStart, vEnd))
        const vOpacity = 0.9 * (1 - vClear)
        veils[i].style.opacity = vOpacity.toFixed(3)
        veils[i].style.visibility = vOpacity > 0.005 ? 'visible' : 'hidden'
      }

      if (roomLamp) {
        if (calm || rmP <= 0 || rmP >= 1) {
          roomLamp.style.opacity = '0'
          roomLamp.style.visibility = 'hidden'
        } else {
          const isNarrow = W < 900
          const pts: [number, number][] = isNarrow
            ? [
                [0, 25],
                [25, 25],
                [75, 25],
                [25, 75],
                [75, 75],
              ]
            : [
                [-6.746, 50],
                [18.254, 50],
                [52.381, 25],
                [84.127, 25],
                [68.254, 75],
              ]
          const segStops = [0, 0.21, 0.47, 0.73, 1]
          let lx = pts[0][0]
          let ly = pts[0][1]
          for (let sIdx = 0; sIdx < segStops.length - 1; sIdx++) {
            if (rmP >= segStops[sIdx] && rmP <= segStops[sIdx + 1]) {
              const localT = easeInOut(seg(rmP, segStops[sIdx], segStops[sIdx + 1]))
              lx = pts[sIdx][0] + (pts[sIdx + 1][0] - pts[sIdx][0]) * localT
              ly = pts[sIdx][1] + (pts[sIdx + 1][1] - pts[sIdx][1]) * localT
              break
            }
          }
          const lampFadeIn = seg(rmP, 0, 0.14)
          const lampFadeOut = 1 - seg(rmP, 0.86, 1)
          const lampOp = Math.min(lampFadeIn, lampFadeOut)
          roomLamp.style.left = lx.toFixed(2) + '%'
          roomLamp.style.top = ly.toFixed(2) + '%'
          roomLamp.style.opacity = lampOp.toFixed(3)
          roomLamp.style.visibility = lampOp > 0.005 ? 'visible' : 'hidden'
        }
      }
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
    const wake = () => {
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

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
        if (Math.abs(goal - cur) < 0.0002) cur = goal
      }
      draw()
      // Sleep rAF when idle so low-end phones/desktops spend 0% CPU when not scrolling
      if (visible && (auto || Math.abs(goal - cur) > 0.0002)) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
      }
    }

    let visible = true
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting
      if (visible) wake()
    })
    io.observe(root)
    const onUser = () => {
      stop()
      wake()
    }
    const onScroll = () => {
      if (auto && Math.abs(target() - 0) > 0.002) stop()
      wake()
    }
    window.addEventListener('wheel', onUser, { passive: true })
    window.addEventListener('touchstart', onUser, { passive: true })
    window.addEventListener('touchmove', wake, { passive: true })
    window.addEventListener('keydown', onUser)
    window.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(() => {
      layout()
      wake()
    })
    ro.observe(stage)
    layout()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        layout()
        wake()
      })
    }
    cur = auto ? 0 : target()
    draw(true)
    root.setAttribute('data-ready', 'true')
    if (auto) wake()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('wheel', onUser)
      window.removeEventListener('touchstart', onUser)
      window.removeEventListener('touchmove', wake)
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

        {/* CLOSING V3 ROOMS STAGE ("Karya pilihan.") */}
        <div
          ref={gridWrapRef}
          className="hrh-grid-wrap hrh-rooms-wrap"
          aria-label="Karya pilihan"
        >
          <div className="hrh-rm-stage">
            <div className="hrh-rm-intro">
              <h2 className="hrh-rm-title">
                <span className="hrh-rm-ln">Karya</span>{' '}
                <span className="hrh-rm-ln hrh-rm-b">pilihan.</span>
              </h2>
              <p className="hrh-rm-desc">
                D&apos; Alay Café, coding VS Code, foto prewedding, sampai foto
                gunung. Klik salah satu foto buat lihat detail.
              </p>
              <a className="hrh-rm-btn" href={cta.href}>
                <span>Mulai proyek</span>
              </a>
            </div>
            <div ref={roomPlanRef} className="hrh-rm-plan">
              {rooms.map((pr, i) => (
                <button
                  key={pr.title + i}
                  type="button"
                  className="hrh-rm-room"
                  onClick={() => setLightboxIdx(i)}
                  aria-label={`Buka pratinjau ${pr.title}`}
                >
                  <img
                    src={pr.src}
                    alt={pr.title}
                    style={{ objectPosition: pr.objectPosition ?? '50% 50%' }}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <span className="hrh-rm-veil" aria-hidden="true" />
                  <span className="hrh-rm-cap">
                    <span className="hrh-rm-name">{pr.title}</span>
                    <span className="hrh-rm-sub">
                      {pr.roomSubtitle ?? pr.category ?? 'Karya pilihan'}
                    </span>
                  </span>
                </button>
              ))}
              <div ref={roomLampRef} className="hrh-rm-lamp" aria-hidden="true" />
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
