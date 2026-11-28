import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './hero.css'
import Elias from '@/components/ui/elias-author-hero'
import AsciiRwyBackground from '@/components/ui/ascii-rwy-background'
import Skiper39 from '@/components/ui/skiper39'
import LiveCursorBuilderIntro from '@/components/ui/live-cursor-builder-intro'

declare global {
  interface Window {
    __introFinished?: boolean
  }
}

function ImmszkyyHeroApp() {
  const [introDone, setIntroDone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(window.__introFinished) : false
  )

  useEffect(() => {
    if (window.__introFinished) {
      setIntroDone(true)
      return
    }

    const onIntroDone = () => setIntroDone(true)
    window.addEventListener('immszkyy:intro-done', onIntroDone, { once: true })

    const safetyTimer = window.setTimeout(() => {
      if (window.__introFinished || !document.getElementById('live-cursor-intro-root')) {
        setIntroDone(true)
      }
    }, 4800)

    return () => {
      window.removeEventListener('immszkyy:intro-done', onIntroDone)
      window.clearTimeout(safetyTimer)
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
          { label: 'Prices', href: '#prices' },
          { label: 'Order', href: '#payment' },
        ],
      }}
      navCta={{ label: 'Order Now', href: '#payment' }}
      name={{ first: 'IMMS', last: 'ZKYY' }}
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
        { label: 'Instagram', href: 'https://instagram.com/immszkyy' },
        {
          label: 'WhatsApp',
          href: 'https://wa.me/628138964075?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.',
        },
        { label: 'Discord', href: 'https://discord.gg/84DdJzUvvy' },
      ]}
      skipSplash={true}
      started={introDone}
    />
  )
}

const introRootEl = document.getElementById('live-cursor-intro-root')
if (introRootEl) {
  createRoot(introRootEl).render(
    <StrictMode>
      <LiveCursorBuilderIntro />
    </StrictMode>
  )
}

const asciiRootEl = document.getElementById('ascii-bg-root')
if (asciiRootEl) {
  createRoot(asciiRootEl).render(
    <StrictMode>
      <AsciiRwyBackground text="IMMSZKYY" />
    </StrictMode>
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

const crowdRootEl = document.getElementById('skiper39-root')
if (crowdRootEl) {
  createRoot(crowdRootEl).render(
    <StrictMode>
      <Skiper39 />
    </StrictMode>
  )
}
