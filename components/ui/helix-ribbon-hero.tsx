'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'

/**
 * HelixRibbonHero — konsep Night Art Gallery pada tampilan akhir portofolio:
 * mempertahankan transisi scroll helix 3D yang kompatibel dengan V4PageSnap,
 * lalu mendarat di layout pameran asimetris bergaris tipis 1px dengan panel
 * editorial kiri, tombol putih tajam, dan 6 ruang karya full-bleed berplakat gelap.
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
     NIGHT ART GALLERY CLOSING LAYOUT (6 asymmetric rooms)
     ========================================================= */
  '.hrh-gallery{position:absolute;inset:0;z-index:5;display:grid;grid-template-columns:clamp(300px,28vw,408px) minmax(0,1fr);background:#09090b;border-top:1px solid rgba(255,255,255,.09);padding-top:92px;pointer-events:none;opacity:0;will-change:opacity,transform}',
  '.hrh-gallery[data-active=true]{pointer-events:auto}',
  '.hrh-gallery::before{content:"";position:absolute;left:0;right:0;top:92px;height:1px;background:rgba(255,255,255,.09);z-index:4;pointer-events:none}',

  /* Left editorial panel anchored at bottom (mirrors Night Gallery reference) */
  '.hrh-ng-side{position:relative;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(28px,3.2vw,44px) clamp(24px,2.8vw,38px) clamp(28px,3.4vw,42px);background:#09090b;border-right:1px solid rgba(255,255,255,.1);z-index:2;min-width:0}',
  '.hrh-ng-eyebrow{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#85858b;font-variant-numeric:tabular-nums}',
  '.hrh-ng-eyebrow button{appearance:none;background:none;border:0;padding:0;font:inherit;color:#ededed;cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(237,237,237,.35);transition:text-decoration-color .16s ease}',
  '.hrh-ng-eyebrow button:hover{text-decoration-color:#ffffff}',
  '.hrh-ng-title{margin:0 0 16px;font-family:"Poppins",sans-serif;font-size:clamp(34px,3.6vw,54px);line-height:.96;letter-spacing:-0.035em;color:#ffffff}',
  '.hrh-ng-title-light{display:block;font-weight:300;color:#ededed}',
  '.hrh-ng-title-bold{display:block;font-weight:800;color:#ffffff}',
  '.hrh-ng-desc{margin:0 0 24px;font-family:"Poppins",sans-serif;font-size:13px;font-weight:400;line-height:1.58;color:#9b9ba1;max-width:34ch}',
  '.hrh-ng-cta{display:flex;align-items:center;justify-content:center;width:100%;height:48px;padding:0 20px;border:0;border-radius:0;background:#ffffff;color:#09090b;text-decoration:none;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:11.5px;font-weight:500;letter-spacing:.16em;text-transform:uppercase;transition:background-color .18s ease,color .18s ease,transform .18s ease;cursor:pointer}',
  '.hrh-ng-cta:hover{background:#e4e4e7}',
  '.hrh-ng-cta:active{transform:scale(.99)}',
  '.hrh-ng-cta:focus-visible{outline:2px solid #ffffff;outline-offset:3px}',
  '.hrh-ng-ig{margin-top:14px;display:inline-flex;align-items:center;gap:6px;width:fit-content;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:11px;letter-spacing:.04em;color:#85858b;text-decoration:none;transition:color .16s ease}',
  '.hrh-ng-ig:hover{color:#ffffff}',

  /* Right 6-room asymmetric hairline mosaic */
  '.hrh-ng-mosaic{position:relative;display:grid;grid-template-columns:30.5% minmax(0,1fr);gap:1px;background:rgba(255,255,255,.11);height:100%;min-height:0;min-width:0;overflow:hidden}',
  '.hrh-ng-right{display:grid;grid-template-rows:54% minmax(0,1fr);gap:1px;background:rgba(255,255,255,.11);min-height:0;min-width:0;height:100%}',
  '.hrh-ng-row-top{display:grid;grid-template-columns:1.18fr 1.18fr 0.92fr;gap:1px;background:rgba(255,255,255,.11);min-height:0;min-width:0}',
  '.hrh-ng-row-bot{display:grid;grid-template-columns:1.09fr 1fr;gap:1px;background:rgba(255,255,255,.11);min-height:0;min-width:0}',

  /* Individual sharp-cornered full-bleed exhibition room */
  '.hrh-card.hrh-room{position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;padding:0;margin:0;border:0;border-radius:0;background:#111114;color:#ffffff;text-align:left;font:inherit;overflow:hidden;cursor:pointer;pointer-events:inherit;transition:filter .25s ease}',
  '.hrh-card.hrh-room:focus-visible{outline:2px solid #ffffff;outline-offset:-2px;z-index:4}',
  '.hrh-room-media{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;background:#0e0e11}',
  '.hrh-room-media img,.hrh-room-media video{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s cubic-bezier(.22,1,.36,1),filter .4s ease;filter:brightness(.9)}',
  '.hrh-room:hover .hrh-room-media img,.hrh-room:hover .hrh-room-media video,.hrh-room[data-focused=true] .hrh-room-media img,.hrh-room[data-focused=true] .hrh-room-media video{transform:scale(1.035);filter:brightness(1)}',
  '.hrh-room::after{content:"";position:absolute;inset:0;border:1px solid transparent;pointer-events:none;z-index:3;transition:border-color .2s ease}',
  '.hrh-room[data-focused=true]::after{border-color:rgba(255,255,255,.88)}',
  '.hrh-room:hover::after{border-color:rgba(255,255,255,.42)}',

  /* Subtle dark gradient only on bottom-left corner to ground plaque smoothly */
  '.hrh-room-shade{position:absolute;inset:0;pointer-events:none;z-index:1;background:linear-gradient(to top,rgba(8,8,10,.68) 0%,rgba(8,8,10,.12) 28%,transparent 52%)}',

  /* Sharp bottom-left museum plaque (Amber Hall / The Red Room style) */
  '.hrh-room-plaque{position:absolute;left:0;bottom:0;z-index:2;max-width:calc(100% - 12px);padding:12px 18px 12px 16px;background:rgba(9,9,11,.94);border-top:1px solid rgba(255,255,255,.08);border-right:1px solid rgba(255,255,255,.08);transition:background-color .2s ease}',
  '.hrh-room:hover .hrh-room-plaque,.hrh-room[data-focused=true] .hrh-room-plaque{background:#09090b}',
  '.hrh-room-title{display:block;font-family:"Poppins",sans-serif;font-size:clamp(13.5px,1.1vw,16.5px);font-weight:700;line-height:1.18;letter-spacing:-0.015em;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.hrh-room-sub{display:block;margin-top:3px;font-family:"Poppins",sans-serif;font-size:11.5px;font-weight:400;line-height:1.25;color:#a1a1a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

  /* Sharp video indicator top-right (zero pill clutter) */
  '.hrh-video-badge{position:absolute;top:12px;right:12px;z-index:2;padding:4px 8px;border-radius:0;background:rgba(9,9,11,.88);border:1px solid rgba(255,255,255,.22);color:#ffffff;font-family:"IBM Plex Mono",ui-monospace,SFMono-Regular,monospace;font-size:10px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;pointer-events:none}',

  /* Floating circular < and > arrows (exact placement of Night Gallery reference, clear of Ruang label) */
  '.hrh-ng-arrow{position:absolute;top:clamp(190px,34%,320px);transform:translateY(-50%);z-index:6;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.26);background:rgba(9,9,11,.66);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#ffffff;font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .18s ease,border-color .18s ease,color .18s ease}',
  '.hrh-ng-arrow:hover{background:#ffffff;border-color:#ffffff;color:#09090b}',
  '.hrh-ng-arrow:focus-visible{outline:2px solid #ffffff;outline-offset:3px}',
  '.hrh-ng-arrow-prev{left:clamp(24px,2.8vw,38px)}',
  '.hrh-ng-arrow-next{right:20px}',

  /* Sharp architectural Lightbox */
  '.hrh-lightbox{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(9,9,11,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}',
  '.hrh-lightbox-inner{position:relative;max-width:min(92vw,720px);max-height:90vh;display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px;border-radius:0;border:1px solid rgba(255,255,255,.16);background:#0d0d10}',
  '.hrh-lightbox-img{max-width:100%;max-height:66vh;width:auto;height:auto;border-radius:0;border:1px solid rgba(255,255,255,.08);background:#09090b;object-fit:contain}',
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
  '@media (max-width:1023px) and (min-width:720px){.hrh-gallery{grid-template-columns:270px minmax(0,1fr);padding-top:88px}.hrh-gallery::before{top:88px}.hrh-ng-mosaic{grid-template-columns:34% minmax(0,1fr)}.hrh-ng-row-top{grid-template-columns:1fr 1fr 1fr}.hrh-room-plaque{padding:9px 12px}.hrh-room-title{font-size:12.5px}.hrh-room-sub{font-size:10.5px}}',

  /* Mobile (<720px): clean vertical Night Gallery (header + 2×3 sharp rooms) */
  '@media (max-width:719px){.hrh-links{display:none}.hrh-eyebrow{left:24px;top:80px}.hrh-foot{left:24px;right:24px;bottom:24px;flex-direction:column;align-items:flex-start;gap:12px}.hrh-gallery{display:flex;flex-direction:column;padding-top:58px;border-top:0}.hrh-gallery::before{top:58px}.hrh-ng-side{padding:14px 16px 12px;border-right:0;border-bottom:1px solid rgba(255,255,255,.1);justify-content:flex-start}.hrh-ng-eyebrow{margin-bottom:6px;font-size:10px}.hrh-ng-title{font-size:24px;line-height:1.08;margin-bottom:8px}.hrh-ng-title-light,.hrh-ng-title-bold{display:inline}.hrh-ng-title-light::after,.hrh-ng-title-bold::after{content:" "}.hrh-ng-desc{display:none}.hrh-ng-cta{height:38px;font-size:10.5px;letter-spacing:.14em}.hrh-ng-ig{display:none}.hrh-ng-mosaic{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:1px;padding-bottom:42px;background:#09090b}.hrh-ng-right,.hrh-ng-row-top,.hrh-ng-row-bot{display:contents}.hrh-room-plaque{padding:7px 9px;max-width:100%}.hrh-room-title{font-size:11.5px}.hrh-room-sub{font-size:9.5px;margin-top:1px}.hrh-video-badge{top:6px;right:6px;font-size:9px;padding:2px 5px}.hrh-ng-arrow{display:none}.hrh-lightbox-desc{font-size:12px}}',

  '@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}.hrh-room-media img,.hrh-room-media video{transition:none}}',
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
  const galleryRef = React.useRef<HTMLDivElement | null>(null)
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
  const [focusedIdx, setFocusedIdx] = React.useState<number>(0)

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
    const gallery = galleryRef.current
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
      !gallery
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

      // Closing Night Art Gallery reveal
      const gT = calm
        ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1])
        : easeOut(seg(p, PHASE.grid[0], PHASE.grid[1] + 0.06))
      gallery.style.opacity = String(gT)
      gallery.style.transform = calm
        ? 'none'
        : 'translateY(' + px((1 - gT) * 28) + ')'
      gallery.setAttribute('data-active', gT > 0.72 ? 'true' : 'false')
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
  const activeRoom = tiles[focusedIdx] ?? tiles[0]

  const stepFocus = (delta: number) => {
    if (tiles.length === 0) return
    setFocusedIdx((prev) => (prev + delta + tiles.length) % tiles.length)
  }

  const renderRoom = (pr: HelixProject | undefined, i: number) => {
    if (!pr) return null
    const isFocused = focusedIdx === i
    return (
      <button
        key={i}
        type="button"
        className="hrh-card hrh-room"
        data-focused={isFocused ? 'true' : 'false'}
        onMouseEnter={() => setFocusedIdx(i)}
        onFocus={() => setFocusedIdx(i)}
        onClick={() => {
          setFocusedIdx(i)
          setLightboxIdx(i)
        }}
        aria-label={`Lihat ruang ${pr.title}`}
      >
        <div className="hrh-room-media">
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
              style={{ objectPosition: pr.objectPosition ?? '50% 50%' }}
            />
          ) : (
            <img
              src={pr.src}
              alt={pr.title}
              width={760}
              height={991}
              style={{
                maxWidth: 'none',
                objectPosition: pr.objectPosition ?? '50% 50%',
              }}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          )}
        </div>
        <div className="hrh-room-shade" aria-hidden="true" />
        {pr.videoSrc && (
          <span className="hrh-video-badge" aria-hidden="true">
            Video
          </span>
        )}
        <div className="hrh-room-plaque">
          <span className="hrh-room-title">{pr.title}</span>
          <span className="hrh-room-sub">
            {pr.category ? `${pr.category} · ` : ''}
            {String(i + 1).padStart(2, '0')}
          </span>
        </div>
      </button>
    )
  }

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

        {/* NIGHT ART GALLERY CLOSING SECTION */}
        <div
          ref={galleryRef}
          className="hrh-gallery"
          data-active="false"
          aria-label="Galeri enam ruang karya Immszkyy"
        >
          <button
            type="button"
            className="hrh-ng-arrow hrh-ng-arrow-prev"
            onClick={() => stepFocus(-1)}
            aria-label="Ruang sebelumnya"
          >
            ‹
          </button>
          <button
            type="button"
            className="hrh-ng-arrow hrh-ng-arrow-next"
            onClick={() => stepFocus(1)}
            aria-label="Ruang berikutnya"
          >
            ›
          </button>

          {/* Left Editorial Column */}
          <aside className="hrh-ng-side">
            <div className="hrh-ng-eyebrow">
              <span>
                Ruang {String(focusedIdx + 1).padStart(2, '0')}/
                {String(tiles.length).padStart(2, '0')}
              </span>
              {activeRoom && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx(focusedIdx)}
                >
                  Buka detail
                </button>
              )}
            </div>

            <h3 className="hrh-ng-title">
              <span className="hrh-ng-title-light">Enam ruang,</span>
              <span className="hrh-ng-title-bold">satu malam</span>
              <span className="hrh-ng-title-bold">panjang</span>
            </h3>

            <p className="hrh-ng-desc">
              Dari kedai kopi, baris kode, sesi foto &amp; jalur gunung, hingga
              video cinematik dan satu kejutan di ruang terakhir.
            </p>

            <a href="#kontak" className="hrh-ng-cta">
              Mulai proyek
            </a>

            {note && (
              <a
                href={note.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hrh-ng-ig"
              >
                Selengkapnya {note.linkLabel} ↗
              </a>
            )}
          </aside>

          {/* Right 6-Room Asymmetric Mosaic */}
          <div className="hrh-ng-mosaic">
            {renderRoom(tiles[0], 0)}

            <div className="hrh-ng-right">
              <div className="hrh-ng-row-top">
                {renderRoom(tiles[1], 1)}
                {renderRoom(tiles[2], 2)}
                {renderRoom(tiles[3], 3)}
              </div>
              <div className="hrh-ng-row-bot">
                {renderRoom(tiles[4], 4)}
                {renderRoom(tiles[5], 5)}
              </div>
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
