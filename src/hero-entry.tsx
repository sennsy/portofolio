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
        roles: ['DESAINER GRAFIS', 'VISUAL CREATOR'],
        headline: ['Desain visual', 'modern & kreatif', 'untuk brand Anda.'],
        description:
          'Pengalaman lebih dari 2 tahun mendesain visual modern, kreatif, dan berorientasi hasil bagi brand, bisnis, serta content creator.',
      }}
      books={[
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
      ]}
      bookCard={{
        href: '#portfolio',
        open: 'Klik kartu untuk buka preview',
        close: 'Tutup & lihat layanan berikutnya',
        folio: '01',
        ctaLabel: 'Lihat Portofolio',
      }}
      letter={{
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
        name="DESAIN."
        count="( 12 KARYA PILIHAN )"
        bio="Kumpulan karya desain poster produk, feed Instagram, grafis clothing, thumbnail, dan banner untuk brand serta creator."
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
