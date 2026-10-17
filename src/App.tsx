import React, { useState, useEffect } from 'react'
import SculptureHero from '@/components/ui/liquid-sculpture-hero'
import {
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Check,
  Sparkles,
  ExternalLink,
  X,
  ArrowRight
} from 'lucide-react'

const InstagramIcon = ({ className = "w-5 h-5 fill-current" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
  </svg>
)

const DiscordIcon = ({ className = "w-5 h-5 fill-current" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
  </svg>
)

// Data Portofolio
const portfolioData = {
  Produk: [
    './assets/poster-produk1.png',
    './assets/poster-produk2.png',
    './assets/poster-produk3.png',
    './assets/Feed-1.png',
    './assets/Feed-2.png',
    './assets/Feed-3.png',
    './assets/dibikinin 1.png',
    './assets/dibikinin 2.png',
  ],
  Poster: [
    './assets/poster1.png',
    './assets/poster2.png',
    './assets/poster3.png',
    './assets/posteralek.png',
    './assets/feed ig.png',
  ],
  Clothing: [
    './assets/clothing1.png',
    './assets/clothing2.png',
    './assets/clothing3.png',
  ],
  Thumbnail: [
    './assets/thumbnail1.png',
    './assets/thumbnail2.png',
  ],
  Banner: [
    './assets/banner.png',
  ],
}

type CategoryType = 'Semua' | keyof typeof portfolioData

// Data Testimonial
const testimonials = [
  { name: 'eight.explorer', avatar: './assets/eighte.png', rating: 5, msg: 'Desainnya keren banget, revisinya cepat.' },
  { name: 'qil.frfr', avatar: './assets/aqill.png', rating: 5, msg: 'HOOLLYY SHII, thanks so much twin. berguna banget buat bazar nanti' },
  { name: 'Rafa Rizqi', avatar: './assets/rafajago.jpg', rating: 5, msg: 'responnya cepat, hasilnya sangat memuaskan. ga nyesel sih pilih design disini' },
  { name: 'Ghina', avatar: './assets/ghina.jpg', rating: 4, msg: 'baguss hasilnyaa, pelayanannya juga ramah' },
  { name: 'Clementdav', avatar: './assets/clementdav.jpg', rating: 5, msg: 'Thank uuu woii, actually kerenn bgt' },
  { name: 'cornercrocs', avatar: './assets/corner.jpg', rating: 5, msg: 'Wow, bagus sekali. saya puas dengan hasil ini, terimakasih kak!' },
  { name: 'Molfordan', avatar: './assets/scioss.png', rating: 5, msg: 'Kelasss kinkk. keren parah gilaa' },
  { name: 'Nazifah', avatar: './assets/nazifah.png', rating: 5, msg: 'okay, thank u so much yaa. u sgt berjasa today' },
  { name: 'Lava Hosting', avatar: './assets/lava.jpeg', rating: 5, msg: 'Sip, bagus hasilnya. terimakasih banyak ya kak' },
  { name: 'Chandra Hartono', avatar: './assets/chandra.png', rating: 5, msg: 'Design website nya bagus dan clean, semoga bisa improve buat figma biar lebih gampang' }
]

const fontList = [
  'Poppins',
  'Bebas Neue',
  'Playfair Display',
  'Space Grotesk',
  'Courier Prime',
  'Permanent Marker'
]

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('Semua')
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [lightboxImg, setLightboxImg] = useState<string | null>(null)
  const [orderFont, setOrderFont] = useState('Poppins')

  // Gabungkan semua item
  const allItems = React.useMemo(() => {
    const list: { category: string; src: string }[] = []
    Object.entries(portfolioData).forEach(([cat, imgs]) => {
      imgs.forEach((src) => {
        list.push({ category: cat, src })
      })
    })
    return list
  }, [])

  // Filtered item
  const filteredItems = React.useMemo(() => {
    if (selectedCategory === 'Semua') return allItems
    return allItems.filter((item) => item.category === selectedCategory)
  }, [selectedCategory, allItems])

  // Reset slide index ketika kategori berganti
  useEffect(() => {
    setActiveSlideIndex(0)
  }, [selectedCategory])

  // Efek ganti font animasi pada judul Order?
  useEffect(() => {
    const timer = setInterval(() => {
      const randomFont = fontList[Math.floor(Math.random() * fontList.length)]
      setOrderFont(randomFont)
    }, 200)
    return () => clearInterval(timer)
  }, [])

  const nextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % filteredItems.length)
  }

  const prevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length)
  }

  const openWhatsApp = (plan?: string) => {
    const text = plan
      ? `Halo kak, saya ingin order desain paket ${plan} nih.`
      : 'Halo kak, saya ingin order desain nih.'
    window.open(`https://wa.me/628138964075?text=${encodeURIComponent(text)}`, '_blank')
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f1efea] selection:bg-white selection:text-black font-sans">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HERO SECTION (Liquid Particle Sculpture Hero)
          ───────────────────────────────────────────────────────────── */}
      <div id="hero" className="relative">
        <SculptureHero
          brand="immszkyy"
          eyebrow="JASA PEMBUATAN DESAIN GRAFIS"
          headline="Halo! Saya immszkyy\nDesainer Grafis."
          headlineAccent="Desainer Grafis."
          body="Pengalaman lebih dari 2 tahun mendesain visual yang modern, kreatif, dan berorientasi pada hasil nyata bagi brand, bisnis, serta content creator demi meningkatkan performa bisnis."
          primaryCta={{ label: "Lihat Portofolio", href: "#portfolio" }}
          secondaryCta={{ label: "Pesan Sekarang", href: "#prices" }}
          navLinks={[
            { label: "Home", href: "#hero" },
            { label: "Portofolio", href: "#portfolio" },
            { label: "Prices", href: "#prices" },
            { label: "Order", href: "#payment" }
          ]}
          navCta={{ label: "@immszkyy", href: "https://instagram.com/immszkyy" }}
          theme="dark"
          darkBackground="#09090b"
          backdropText="IMMSZKYY"
          hint="Gerakkan kursor pada objek untuk efek cairan partikel"
          hintTouch="Sentuh objek untuk menggerakkan partikel cairan"
          interactive={true}
          strength={1.1}
          turbulence={1.15}
          liquid={1.2}
          returnSpeed={1}
          showCredit={false}
        />
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. PORTFOLIO SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="portfolio" className="relative py-24 px-6 md:px-12 max-w-7xl mx-auto">
        <div className="flex flex-col items-center text-center mb-12">
          <span className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-2">Showcase Karya</span>
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            Portfolio Design
          </h2>
          <p className="text-zinc-400 mt-3 max-w-xl text-sm md:text-base">
            Kumpulan hasil karya desain grafis berkualitas tinggi mulai dari produk, clothing, poster, feed Instagram hingga banner.
          </p>

          {/* Kategori Tabs */}
          <div className="flex flex-wrap justify-center gap-2 mt-8 p-1.5 bg-zinc-900/80 backdrop-blur-md rounded-full border border-zinc-800">
            {(['Semua', 'Produk', 'Poster', 'Clothing', 'Thumbnail', 'Banner'] as CategoryType[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-full text-xs md:text-sm font-medium transition-all duration-300 ${
                  selectedCategory === cat
                    ? 'bg-white text-zinc-950 shadow-md shadow-white/10 scale-105'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Gallery Display */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Mockup HP Instagram Preview (Kolom Kiri) */}
          <div className="lg:col-span-4 flex justify-center">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-zinc-700 to-zinc-900 rounded-3xl blur opacity-30 group-hover:opacity-60 transition duration-700"></div>
              <div className="relative rounded-3xl overflow-hidden bg-zinc-950/70 border border-zinc-800 p-2 shadow-2xl max-w-[280px] md:max-w-[320px]">
                <img
                  src="./assets/phone-instagram.png"
                  alt="Phone Instagram Preview"
                  className="w-full h-auto object-cover rounded-2xl transform transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </div>
            </div>
          </div>

          {/* Carousel & Card Grid (Kolom Kanan) */}
          <div className="lg:col-span-8 flex flex-col items-center">
            {filteredItems.length > 0 && (
              <div className="relative w-full max-w-2xl bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-2xl">
                
                {/* Main Preview */}
                <div
                  className="relative aspect-square md:aspect-[4/3] rounded-xl overflow-hidden bg-zinc-950 cursor-pointer group"
                  onClick={() => setLightboxImg(filteredItems[activeSlideIndex]?.src)}
                >
                  <img
                    src={filteredItems[activeSlideIndex]?.src}
                    alt={filteredItems[activeSlideIndex]?.category}
                    className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-6">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-zinc-400">Kategori</span>
                      <p className="text-lg font-bold text-white">{filteredItems[activeSlideIndex]?.category}</p>
                    </div>
                    <span className="px-3 py-1.5 text-xs bg-white/20 backdrop-blur-md rounded-full text-white font-medium flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Klik untuk perbesar
                    </span>
                  </div>
                </div>

                {/* Controls & Mini Thumbnails */}
                <div className="flex items-center justify-between mt-6">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={prevSlide}
                      className="p-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white transition border border-zinc-700/60"
                      aria-label="Sebelumnya"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={nextSlide}
                      className="p-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white transition border border-zinc-700/60"
                      aria-label="Berikutnya"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <span className="text-xs text-zinc-400 ml-2">
                      {activeSlideIndex + 1} dari {filteredItems.length}
                    </span>
                  </div>

                  <a
                    href="https://instagram.com/immszkyy"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs md:text-sm text-zinc-400 hover:text-white transition"
                  >
                    Portofolio lengkap di Instagram <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

                {/* Mini Preview Bar */}
                <div className="flex gap-2.5 overflow-x-auto py-3 mt-4 no-scrollbar">
                  {filteredItems.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                        activeSlideIndex === idx ? 'border-white scale-105' : 'border-zinc-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={item.src} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>

              </div>
            )}
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          3. PRICING SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="prices" className="relative py-24 px-6 md:px-12 bg-zinc-950/60 border-y border-zinc-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-2">Penawaran Spesial</span>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight">
              Paket <span className="bg-gradient-to-r from-zinc-200 to-zinc-500 bg-clip-text text-transparent">Harga</span>
            </h2>
            <p className="text-zinc-400 mt-3 text-sm md:text-base">
              Pilih Paket Harga Yang Sesuai Dengan Kebutuhan Anda!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            
            {/* BASIC */}
            <div className="relative rounded-2xl bg-zinc-900/40 border border-zinc-800/80 p-8 flex flex-col justify-between hover:border-zinc-700 transition-all duration-300">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">Basic</h3>
                  <img src="./assets/logo-hitam.png" alt="Logo" className="w-7 h-7 object-contain opacity-70" />
                </div>
                
                <div className="mb-6">
                  <span className="text-zinc-500 line-through text-sm">Rp 25.000</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-extrabold text-white">Rp 20.000</span>
                    <span className="text-xs text-zinc-400">/Design</span>
                  </div>
                </div>

                <ul className="space-y-3.5 text-sm text-zinc-300 mb-8 border-t border-zinc-800/60 pt-6">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>2x Revisi</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Estimasi Pengerjaan 1-2 Hari</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-zinc-400">
                    <Check className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                    <span>+Rp 5.000 jika ingin pengerjaan lebih cepat</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => openWhatsApp('Basic')}
                className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-sm transition shadow-sm hover:shadow"
              >
                Order Now
              </button>
            </div>

            {/* STANDARD (POPULAR) */}
            <div className="relative rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-950 border-2 border-white/40 p-8 flex flex-col justify-between shadow-2xl shadow-white/5 transform md:-translate-y-2">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-white text-zinc-950 text-xs font-bold uppercase tracking-wider py-1 px-4 rounded-full shadow-lg">
                Populer
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    Standard <Sparkles className="w-4 h-4 text-amber-400" />
                  </h3>
                  <img src="./assets/logo-card.png" alt="Logo" className="w-8 h-8 object-contain" />
                </div>

                <div className="mb-6">
                  <span className="text-zinc-500 line-through text-sm">Rp 40.000</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-4xl font-extrabold text-white">Rp 30.000</span>
                    <span className="text-xs text-zinc-400">/Design</span>
                  </div>
                </div>

                <ul className="space-y-3.5 text-sm text-zinc-200 mb-8 border-t border-zinc-800 pt-6">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="font-medium">5x Revisi</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Estimasi Pengerjaan 1-2 Hari</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-zinc-400">
                    <Check className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                    <span>+Rp 5.000 jika ingin pengerjaan lebih cepat</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => openWhatsApp('Standard')}
                className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold text-sm transition shadow-lg hover:shadow-white/20"
              >
                Order Now
              </button>
            </div>

            {/* PREMIUM */}
            <div className="relative rounded-2xl bg-zinc-900/40 border border-zinc-800/80 p-8 flex flex-col justify-between hover:border-zinc-700 transition-all duration-300">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">Premium</h3>
                  <img src="./assets/logo-hitam.png" alt="Logo" className="w-7 h-7 object-contain opacity-70" />
                </div>

                <div className="mb-6">
                  <span className="text-zinc-500 line-through text-sm">Rp 70.000</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-3xl font-extrabold text-white">Rp 55.000</span>
                    <span className="text-xs text-zinc-400">/Design</span>
                  </div>
                </div>

                <ul className="space-y-3.5 text-sm text-zinc-300 mb-8 border-t border-zinc-800/60 pt-6">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Unlimited Revisi</strong> kecil (warna, teks, dll)
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Estimasi Pengerjaan 1-2 Hari</span>
                  </li>
                  <li className="flex items-center gap-2.5 text-zinc-400">
                    <Check className="w-4 h-4 text-zinc-500 flex-shrink-0" />
                    <span>+Rp 10.000 jika ingin pengerjaan kilat</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => openWhatsApp('Premium')}
                className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-sm transition shadow-sm hover:shadow"
              >
                Order Now
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          4. CONTACT & TESTIMONIALS SECTION
          ───────────────────────────────────────────────────────────── */}
      <section id="payment" className="relative py-24 px-6 md:px-12 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Kolom Kiri: Contact Us */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <span
              className="text-2xl md:text-3xl font-light text-zinc-400 transition-all duration-300 mb-1"
              style={{ fontFamily: orderFont }}
            >
              Order?
            </span>
            <h2 className="text-4xl md:text-6xl font-black tracking-tight text-white mb-6 leading-none">
              Contact <br />
              <span className="bg-gradient-to-r from-white via-zinc-300 to-zinc-500 bg-clip-text text-transparent">
                Us.
              </span>
            </h2>

            <div className="flex flex-col gap-3.5 max-w-sm mt-2">
              <a
                href="https://instagram.com/immszkyy"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 px-5 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-medium text-sm transition group"
              >
                <div className="p-2 rounded-lg bg-pink-500/10 text-pink-400 group-hover:scale-110 transition">
                  <InstagramIcon />
                </div>
                <span>Instagram @immszkyy</span>
                <ArrowRight className="w-4 h-4 ml-auto text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition" />
              </a>

              <a
                href="https://wa.me/628138964075?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih."
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 px-5 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-medium text-sm transition group"
              >
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <span>WhatsApp (+62 813-8964-075)</span>
                <ArrowRight className="w-4 h-4 ml-auto text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition" />
              </a>

              <a
                href="https://discord.gg/84DdJzUvvy"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 px-5 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-medium text-sm transition group"
              >
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition">
                  <DiscordIcon className="w-5 h-5" />
                </div>
                <span>Discord Community</span>
                <ArrowRight className="w-4 h-4 ml-auto text-zinc-500 group-hover:text-white group-hover:translate-x-1 transition" />
              </a>
            </div>

            <p className="text-xs text-zinc-500 uppercase tracking-widest mt-6">
              KLIK SALAH SATU ICON UNTUK MEMULAI PESANAN
            </p>
          </div>

          {/* Kolom Kanan: Testimonial Infinite Cards */}
          <div className="lg:col-span-7">
            <div className="relative rounded-2xl bg-zinc-900/30 border border-zinc-800/60 p-6 md:p-8 overflow-hidden backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800/80">
                <span className="text-sm font-semibold text-zinc-300">Testimoni Klien</span>
                <span className="text-xs text-zinc-500">100% Kepuasan Klien</span>
              </div>

              {/* Scrolling list */}
              <div className="space-y-4 max-h-[440px] overflow-y-auto pr-2">
                {testimonials.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/60 flex items-start gap-3.5 hover:border-zinc-700 transition"
                  >
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="w-11 h-11 rounded-full object-cover border border-zinc-700 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-white truncate">{item.name}</h4>
                        <span className="text-xs text-amber-400 font-bold">
                          {'★'.repeat(item.rating)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 mt-1 italic leading-relaxed">
                        "{item.msg}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          5. FOOTER
          ───────────────────────────────────────────────────────────── */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-16 px-6 md:px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
          
          <div className="md:col-span-1">
            <img src="./assets/skill.png" alt="Skills" className="h-9 w-auto object-contain mb-4" />
            <p className="text-xs text-zinc-400 leading-relaxed">
              Saya ahli dalam Photoshop, mahir CapCut, dan familiar VS Code — menghasilkan konten visual profesional yang berdampak nyata.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Navigasi</h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li><a href="#hero" className="hover:text-white transition">Home</a></li>
              <li><a href="#portfolio" className="hover:text-white transition">Portfolio</a></li>
              <li><a href="#prices" className="hover:text-white transition">Prices</a></li>
              <li><a href="#payment" className="hover:text-white transition">Testimoni</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Layanan</h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li><a href="#portfolio" className="hover:text-white transition">Logo Design</a></li>
              <li><a href="#portfolio" className="hover:text-white transition">Banner & Poster</a></li>
              <li><a href="#portfolio" className="hover:text-white transition">Clothing Design</a></li>
              <li><a href="#portfolio" className="hover:text-white transition">Feed Instagram</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Sosial Media</h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li><a href="https://instagram.com/immszkyy" target="_blank" rel="noreferrer" className="hover:text-white transition">Instagram</a></li>
              <li><a href="https://wa.me/628138964075" target="_blank" rel="noreferrer" className="hover:text-white transition">WhatsApp</a></li>
              <li><a href="https://discord.gg/84DdJzUvvy" target="_blank" rel="noreferrer" className="hover:text-white transition">Discord</a></li>
            </ul>
          </div>

        </div>

        <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-zinc-900/80 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-4">
          <p>© 2026 immszkyy. All Rights Reserved.</p>
          <p className="text-zinc-600">Created with React, TypeScript, Tailwind & WebGL2</p>
        </div>
      </footer>

      {/* ─────────────────────────────────────────────────────────────
          LIGHTBOX MODAL
          ───────────────────────────────────────────────────────────── */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-200"
          onClick={() => setLightboxImg(null)}
        >
          <button
            onClick={() => setLightboxImg(null)}
            className="absolute top-6 right-6 p-2 rounded-full bg-zinc-800 text-white hover:bg-zinc-700 transition"
            aria-label="Tutup"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImg}
            alt="Preview High Resolution"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

    </div>
  )
}
