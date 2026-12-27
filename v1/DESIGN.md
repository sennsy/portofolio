# DESIGN.md — Immszkyy `/v1` (Runway-Inspired Editorial Reel)

Acuan desain tunggal untuk halaman `/v1` (`https://www.immszky.my.id/v1`), diadaptasi dari sistem visual **`runwayml`** (`VoltAgent/awesome-design-md`) dan dipadukan dengan pola dari **`MengTo/Skills`** (`editorial-portfolio-chapters`, `image-first-grid-layout`, `cinematic-gsap-lenis-motion-system`, `scroll-scrubbed-word-reveal`).

## 1. Visual Theme & Atmosphere
- **Cinematic reel first:** kanvas hitam murni `#000000` dengan fotografi full-bleed sebagai elemen utama; antarmuka dibuat nyaris tak terlihat.
- **Zero shadow, hairline containment:** tidak ada drop shadow; kedalaman datang dari kontras fotografi, bidang gelap/terang, dan garis tipis `1px solid #27272a`.
- **Contrast chapter:** satu bagian editorial terang (`#e9ecf2` / `#ffffff`) dipakai khusus untuk manifesto & profil studio (`#tentang`) sebagai jeda visual ala film reel.

## 2. Color Tokens
| Token | Value | Role |
|---|---|---|
| `--bg-black` | `#000000` | Kanvas utama (Hero, Karya, Layanan, Kontak, Footer) |
| `--bg-deep` | `#030303` | Lapisan gelap sekunder |
| `--surface-dark` | `#1a1a1a` | Latar kontainer gelap / placeholder gambar / modal |
| `--border-dark` | `#27272a` | Satu-satunya garis batas mode gelap |
| `--ink-white` | `#ffffff` | Teks utama di latar gelap & latar terang manifesto |
| `--surface-cloud` | `#e9ecf2` | Latar alternatif bagian editorial terang |
| `--ink-charcoal` | `#404040` | Teks utama di bagian terang |
| `--slate-cool` | `#767d88` | Teks sekunder & label metadata |
| `--slate-mid` | `#7d848e` | Deskripsi tersier |
| `--gray-muted` | `#a7a7a7` | Teks pendukung dengan kontras aman di atas `#000000` |
| `--silver-cool` | `#c9ccd1` | Garis pemisah di bagian terang |
| `--gray-footer` | `#999999` | Tautan footer |

*Tanpa gradien dekoratif di antarmuka — seluruh warna kaya berasal dari fotografi karya.*

## 3. Typography (Single Typeface System)
- **Font tunggal:** `DM Sans` (substitusi terdekat `abcNormal`, mendukung bobot variabel `400`, `450`, `500`, `600`).
- **Display / Hero:** `clamp(2.75rem, 6.4vw, 5.5rem)`, weight `400`, line-height `0.98`, tracking `-0.03em`.
- **Section Heading:** `clamp(2rem, 3.8vw, 3rem)`, weight `400`, line-height `1.05`, tracking `-0.025em`.
- **Card / Work Title:** `1.5rem` (24px), weight `400`, line-height `1.08`, tracking `-0.015em`.
- **Body / Button:** `1rem` (16px), weight `400–600`, line-height `1.45`, tracking `-0.01em`.
- **Section Label / Nav Meta:** `0.8125rem` (13px), weight `500`, uppercase, tracking `0.06em`.
- **Micro Tag:** `0.6875rem` (11px), weight `450`, uppercase, tracking `0.05em`.
- **Batas bobot:** `400–600` (tidak memakai bold `700+`), termasuk `450` untuk presisi label mikro.

## 4. Geometry & Spacing
- **Base unit:** `8px`, max-width `1600px` (cinema-wide).
- **Border radius:** `4px` (tombol, input, tab), `6px` (tautan kotak), `8px` (bingkai foto/kartu). Tanpa bentuk pill.
- **Shadow:** `none`.
- **Structural guide rails:** garis vertikal tipis opsional di tepi container hero (`rgba(255,255,255,0.08)`) agar fotografi terbingkai presisi.

## 5. Motion System
- **Engine:** GSAP + ScrollTrigger tersinkron dengan Lenis (`lerp: 0.08`), otomatis nonaktif di `prefers-reduced-motion: reduce`.
- **Easings:** `power3.out` & `power4.out`.
- **Reveals:** `0.75s–1.0s`, clip-path lembut untuk gambar & word-scrub reveal berbasis progress scroll di `#tentang`.
- **Hover:** zoom media maksimal `1.03` (`0.65s`), shift warna teks & underline halus — tanpa bounce atau glow berlebihan.

## 6. Guardrails Konten
- **Tautan Instagram disengaja:** `https://www.instagram.com/izmedtzz/` dengan label tampilan `@immszkyy`.
- **Mandiri di `/v1`:** tidak memuat `/style.css`, `/mobile.css`, `/v2.css`, atau `/v4.css`.
- **Tetap `noindex,nofollow`** selama `/v1` masih menjadi versi staging/pratinjau.
