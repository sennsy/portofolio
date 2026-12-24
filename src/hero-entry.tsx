import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './hero.css'
import Elias from '@/components/ui/elias-author-hero'
import HelixRibbonHero from '@/components/ui/helix-ribbon-hero'
import Skiper39 from '@/components/ui/skiper39'
import '../v4.css'
import V4PageSnap from '@/components/ui/v4-page-snap'
import V6ContextMenu from '@/components/ui/v6-context-menu'
import IntroStory, { shouldPlayV3Intro } from '@/components/ui/v3-intro-story'
import { NavBar, type NavItem } from '@/components/ui/tubelight-navbar'
import { Briefcase, Home, Mail, User } from 'lucide-react'

declare global {
  interface Window {
    __introFinished?: boolean
    __v3IntroPending?: boolean
    __v3IntroActive?: boolean
  }
}

const initialWillPlayV3Intro =
  typeof window !== 'undefined' ? shouldPlayV3Intro() : false
if (typeof window !== 'undefined') {
  window.__v3IntroPending = initialWillPlayV3Intro
}

function ImmszkyyHeroApp() {
  const [introDone, setIntroDone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__introFinished) : false
  )
  const [v3Revealed, setV3Revealed] = useState<boolean>(
    () => !initialWillPlayV3Intro
  )

  useEffect(() => {
    if (window.__introFinished) {
      setIntroDone(true)
    } else {
      const onIntroDone = () => setIntroDone(true)
      window.addEventListener('immszkyy:intro-done', onIntroDone, {
        once: true,
      })

      const safetyTimer = window.setTimeout(() => {
        if (window.__introFinished || !document.getElementById('intro')) {
          setIntroDone(true)
        }
      }, 4200)

      const onV3Reveal = () => setV3Revealed(true)
      window.addEventListener('v3:intro-reveal', onV3Reveal, { once: true })
      window.addEventListener('v3:intro-done', onV3Reveal, { once: true })

      return () => {
        window.removeEventListener('immszkyy:intro-done', onIntroDone)
        window.removeEventListener('v3:intro-reveal', onV3Reveal)
        window.removeEventListener('v3:intro-done', onV3Reveal)
        window.clearTimeout(safetyTimer)
      }
    }

    const onV3Reveal = () => setV3Revealed(true)
    window.addEventListener('v3:intro-reveal', onV3Reveal, { once: true })
    window.addEventListener('v3:intro-done', onV3Reveal, { once: true })
    return () => {
      window.removeEventListener('v3:intro-reveal', onV3Reveal)
      window.removeEventListener('v3:intro-done', onV3Reveal)
    }
  }, [])

  return (
    <Elias
      brand={{
        name: 'IMMSZKYY',
        href: '#hero',
        logoSrc: './assets/Logo-navbar.webp',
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
      wordmarkZLogoSrc="./assets/intro-logo.webp"
      portrait={{
        src: './assets/hero-portrait.webp',
        alt: 'Immszkyy — Desainer Grafis',
        width: 733,
        height: 1099,
      }}
      intro={{
        roles: ['CAPCUT & ALIGHT', 'VS CODE', 'VIDEOGRAPHER & PHOTOGRAPHER'],
        headline: ['Ngoding, ngopi,', 'motret, hingga', 'videografi cinematik.'],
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
      ]}
      bookCard={{
        href: '#portfolio',
        open: 'Klik kartu untuk buka preview',
        close: 'Tutup & lihat karya berikutnya',
        folio: '01',
        ctaLabel: 'Lihat Portofolio',
      }}
      letter={{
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
      }}
      socialLinks={[
        { label: 'Instagram', href: 'https://www.instagram.com/izmedtzz/' },
        {
          label: 'WhatsApp',
          href: 'https://wa.me/6281586917099?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.',
        },
      ]}
      skipSplash={true}
      started={introDone && v3Revealed}
      enableCursorBuild={true}
    />
  )
}

const rootEl = document.getElementById('elias-hero-root')
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ImmszkyyHeroApp />
    </StrictMode>
  )
}

const TUBELIGHT_NAV_ITEMS: NavItem[] = [
  { name: 'Home', url: '#hero', icon: Home },
  { name: 'Portofolio', mobileName: 'Karya', url: '#portfolio', icon: Briefcase },
  { name: 'Tentang', url: '#tentang', icon: User },
  { name: 'Kontak', url: '#kontak', icon: Mail },
]

function ImmszkyyTubelightNav() {
  const [introDone, setIntroDone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__introFinished) : false
  )
  const [v3Revealed, setV3Revealed] = useState<boolean>(
    () => !initialWillPlayV3Intro
  )

  useEffect(() => {
    const onIntroDone = () => setIntroDone(true)
    const onV3Reveal = () => setV3Revealed(true)

    if (window.__introFinished) {
      setIntroDone(true)
    } else {
      window.addEventListener('immszkyy:intro-done', onIntroDone, { once: true })
    }

    window.addEventListener('v3:intro-reveal', onV3Reveal, { once: true })
    window.addEventListener('v3:intro-done', onV3Reveal, { once: true })

    const safetyTimer = window.setTimeout(() => {
      if (window.__introFinished || !document.getElementById('intro')) {
        setIntroDone(true)
      }
    }, 4200)

    return () => {
      window.removeEventListener('immszkyy:intro-done', onIntroDone)
      window.removeEventListener('v3:intro-reveal', onV3Reveal)
      window.removeEventListener('v3:intro-done', onV3Reveal)
      window.clearTimeout(safetyTimer)
    }
  }, [])

  return (
    <NavBar
      items={TUBELIGHT_NAV_ITEMS}
      brand={{
        name: 'IMMSZKYY',
        subtitle: 'VISUAL STUDIO',
        href: '#hero',
        logoSrc: './assets/Logo-navbar.webp',
        mobileLogoSrc: './assets/intro-logo.webp',
      }}
      cta={{ label: 'Order Now', href: '#kontak' }}
      visible={introDone && v3Revealed}
    />
  )
}

const tubelightNavEl = document.getElementById('tubelight-nav-root')
if (tubelightNavEl) {
  createRoot(tubelightNavEl).render(
    <StrictMode>
      <ImmszkyyTubelightNav />
    </StrictMode>
  )
}

const helixPortfolioEl = document.getElementById('helix-portfolio-root')
if (helixPortfolioEl) {
  createRoot(helixPortfolioEl).render(
    <StrictMode>
      <HelixRibbonHero
        screens={2.6}
        greeting="PORTOFOLIO"
        name="KARYA."
        count="( 06 KARYA PILIHAN )"
        bio="Bisnis kopi D' Alay Café, coding VS Code, fotografi prewedding, pendakian gunung, video cinematik, hingga kepahlawanan hati."
        note={{
          prefix: 'Koleksi lengkap tersedia di Instagram',
          linkLabel: '@immszkyy',
          href: 'https://www.instagram.com/izmedtzz/',
        }}
        scrollHint="Scroll ↓"
        background="transparent"
        foreground="#ffffff"
        showNav={false}
      />
    </StrictMode>
  )
}

const crowdRootEl = document.getElementById('skiper39-root')
if (crowdRootEl) {
  createRoot(crowdRootEl).render(
    <StrictMode>
      <Skiper39 />
    </StrictMode>
  )
}

const v2ScrollRootEl = document.getElementById('v2-scroll-root')
if (v2ScrollRootEl) {
  createRoot(v2ScrollRootEl).render(
    <StrictMode>
      <V4PageSnap />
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

if (initialWillPlayV3Intro) {
  let v3RootEl = document.getElementById('v3-intro-root')
  if (!v3RootEl) {
    v3RootEl = document.createElement('div')
    v3RootEl.id = 'v3-intro-root'
    document.body.appendChild(v3RootEl)
  }
  const v3Root = createRoot(v3RootEl)
  let cleanedUp = false
  const handleV3Complete = () => {
    if (cleanedUp) return
    cleanedUp = true
    window.setTimeout(() => {
      v3Root.unmount()
      v3RootEl?.remove()
    }, 0)
  }
  v3Root.render(
    <StrictMode>
      <IntroStory onComplete={handleV3Complete} />
    </StrictMode>
  )
} else {
  window.dispatchEvent(new Event('v3:intro-done'))
}
