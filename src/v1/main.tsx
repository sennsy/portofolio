import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../hero.css'
import '../../v4.css'
import './v1-base.css'
import './v1-parallax.css'
import './v1-sections.css'
import './v1-showcase.css'
import './v1-heart.css'
import Elias from '@/components/ui/elias-author-hero'
import Skiper39 from '@/components/ui/skiper39'
import V6ContextMenu from '@/components/ui/v6-context-menu'
import { NavBar, type NavItem } from '@/components/ui/tubelight-navbar'
import { Briefcase, Home, Mail, User } from 'lucide-react'
import { CONTACT_COPY, NOINDEX_V1 } from './v1-config'
import { V1HeroParallaxLayers, V1MotionEngine } from './V1MotionEngine'
import { V1CoffeeCodingSection, V1ManifestoSection } from './V1Sections'
import { V1CardZoomSection, V1CategoryArcSection } from './V1Showcase'
import { V1FixedHeart } from './V1FixedHeart'

declare global {
  interface Window {
    __introFinished?: boolean
    __v3IntroPending?: boolean
    __v3IntroActive?: boolean
  }
}

if (typeof window !== 'undefined') {
  window.__introFinished = true
  window.__v3IntroPending = false
  window.__v3IntroActive = false
}

if (typeof document !== 'undefined' && NOINDEX_V1) {
  let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (!robotsMeta) {
    robotsMeta = document.createElement('meta')
    robotsMeta.name = 'robots'
    document.head.appendChild(robotsMeta)
  }
  robotsMeta.content = 'noindex,nofollow'
}

function ImmszkyyV1HeroApp() {

  return (
    <Elias
      brand={{
        name: 'IMMSZKYY',
        href: '#hero',
        logoSrc: '/assets/Logo-navbar.webp',
      }}
      navLinks={{
        left: [
          { label: 'Home', href: '#hero', active: true },
          { label: 'Portofolio', href: '#portfolio' },
        ],
        right: [
          { label: 'Kontak', href: '#kontak' },
        ],
      }}
      navCta={{ label: 'Order Now', href: '#kontak' }}
      name={{ first: 'IMMS', last: 'ZKYY' }}
      wordmarkZLogoSrc="/assets/intro-logo.webp"
      portrait={{
        src: '/assets/hero-portrait.webp',
        alt: 'Immszkyy — Desainer Grafis',
        width: 733,
        height: 1099,
      }}
      intro={{
        roles: ['CapCut & Alight', 'VS Code', 'Videografi & Fotografi'],
        headline: ['Ngoding, ngopi,', 'motret, hingga', 'videografi cinematik'],
        description:
          "Dari mengelola D' Alay Café, menulis kode di VS Code, memotret prewedding & jalur gunung, menyunting video cinematik, hingga siap jadi pahlawan hati.",
      }}
      books={[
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
          image: '/assets/agustusan-thumb.jpg',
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
      ]}
      bookCard={{
        href: '#portfolio',
        open: 'Klik kartu untuk buka preview',
        close: 'Tutup & lihat karya berikutnya',
        folio: '01',
        ctaLabel: 'Lihat Portofolio',
      }}
      letter={{
        heading: 'Catatan studio',
        stamp: 'Multi-disiplin',
        postmark: 'Immszkyy',
        seal: 'IZ',
        sealLogoSrc: '/assets/Logo-navbar.webp',
        sealing: 'Menulis catatan',
        counterLabel: 'Profil',
        notes: [
          {
            date: 'Catatan 01',
            body: "Bukan cuma soal ngoding di VS Code, tapi juga turun langsung mengelola bisnis kopi D' Alay Café dan berkarya lewat lensa.",
            signoff: '— Immszkyy',
          },
          {
            date: 'Catatan 02',
            body: 'Dari sesi foto prewedding, mendaki gunung, hingga editing video cinematik di CapCut & Alight Motion.',
            signoff: '— Visual, kode & lapangan',
          },
          {
            date: 'Catatan 03',
            body: 'Soal hati yang pernah terluka pun sudah selesai — sekarang siap hadir sebagai pahlawan hati yang tulus.',
            signoff: '— Respons cepat WA & IG',
          },
        ],
      }}
      socialLinks={[
        { label: CONTACT_COPY.instagramLabel, href: CONTACT_COPY.instagramHref },
        {
          label: CONTACT_COPY.whatsappLabel,
          href: CONTACT_COPY.whatsappHref,
        },
      ]}
      skipSplash={true}
      started={true}
      enableCursorBuild={false}
    />
  )
}

const rootEl = document.getElementById('elias-hero-root')
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ImmszkyyV1HeroApp />
    </StrictMode>
  )
}

const TUBELIGHT_NAV_ITEMS: NavItem[] = [
  { name: 'Home', url: '#hero', icon: Home },
  { name: 'Portofolio', mobileName: 'Karya', url: '#portfolio', icon: Briefcase },
  { name: 'Tentang', url: '#tentang', icon: User },
  { name: 'Kontak', url: '#kontak', icon: Mail },
]

function ImmszkyyV1TubelightNav() {

  return (
    <NavBar
      items={TUBELIGHT_NAV_ITEMS}
      brand={{
        name: 'IMMSZKYY',
        subtitle: 'VISUAL STUDIO',
        href: '#hero',
        logoSrc: '/assets/Logo-navbar.webp',
        mobileLogoSrc: '/assets/intro-logo.webp',
      }}
      cta={{ label: 'Order Now', href: '#kontak' }}
      visible={true}
    />
  )
}

const tubelightNavEl = document.getElementById('tubelight-nav-root')
if (tubelightNavEl) {
  createRoot(tubelightNavEl).render(
    <StrictMode>
      <ImmszkyyV1TubelightNav />
    </StrictMode>
  )
}

const showcaseRootEl = document.getElementById('v1-showcase-root')
if (showcaseRootEl) {
  createRoot(showcaseRootEl).render(
    <StrictMode>
      <>
        <V1CardZoomSection />
        <V1CategoryArcSection />
      </>
    </StrictMode>
  )
}

const crowdRootEl = document.getElementById('skiper39-root')
if (crowdRootEl) {
  createRoot(crowdRootEl).render(
    <StrictMode>
      <Skiper39 src="/assets/crowd-peeps.png" />
    </StrictMode>
  )
}

const heroParallaxEl = document.getElementById('v1-hero-parallax-root')
if (heroParallaxEl) {
  createRoot(heroParallaxEl).render(
    <StrictMode>
      <V1HeroParallaxLayers />
    </StrictMode>
  )
}

const manifestoRootEl = document.getElementById('v1-manifesto-root')
if (manifestoRootEl) {
  createRoot(manifestoRootEl).render(
    <StrictMode>
      <V1ManifestoSection />
    </StrictMode>
  )
}

const coffeeRootEl = document.getElementById('v1-coffee-coding-root')
if (coffeeRootEl) {
  createRoot(coffeeRootEl).render(
    <StrictMode>
      <V1CoffeeCodingSection />
    </StrictMode>
  )
}

const heartRootEl = document.getElementById('v1-heart-root')
if (heartRootEl) {
  createRoot(heartRootEl).render(
    <StrictMode>
      <V1FixedHeart />
    </StrictMode>
  )
}

const v2ScrollRootEl = document.getElementById('v2-scroll-root')
if (v2ScrollRootEl) {
  createRoot(v2ScrollRootEl).render(
    <StrictMode>
      <V1MotionEngine />
    </StrictMode>
  )
}

if (typeof document !== 'undefined') {
  let v6MenuRootEl = document.getElementById('v6-menu-root')
  if (!v6MenuRootEl) {
    v6MenuRootEl = document.createElement('div')
    v6MenuRootEl.id = 'v6-menu-root'
    document.body.appendChild(v6MenuRootEl)
  }
  createRoot(v6MenuRootEl).render(
    <StrictMode>
      <V6ContextMenu />
    </StrictMode>
  )
}
