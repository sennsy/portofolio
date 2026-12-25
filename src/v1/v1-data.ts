export interface V1ProjectItem {
  id: string;
  index: string;
  title: string;
  category: string;
  summary: string;
  detail: string;
  src: string;
  width: number;
  height: number;
  objectPosition?: string;
}

export interface V1PosterItem {
  id: string;
  index: string;
  title: string;
  kind: string;
  src: string;
}

export interface V1CoffeeVariant {
  slug: 'gemati' | 'janji-manis' | 'harapan';
  badge: string;
  nama: string;
  displayName: string;
  biji: string;
  rasa: string;
  kalimat: string;
  cerita: string;
  hasCream: boolean;
  // Monochrome studio shader tones so the entire /v1 page stays cohesive
  lowTone: string;
  topTone: string;
  lowRoughness: number;
  targetRotY: number;
  qrPath: string;
}

export const V1_CONTACT = {
  email: 'immszkyy@gmail.com',
  whatsappDisplay: '0815-8691-7099',
  whatsappHref:
    'https://wa.me/6281586917099?text=Halo%20Immszkyy,%20mau%20ngobrol%20soal%20proyek%20dong.',
  instagramHandle: '@immszkyy',
  instagramHref: 'https://www.instagram.com/izmedtzz/',
} as const;

export const V1_NAV = [
  { id: 'hero', label: 'Beranda', href: '#hero' },
  { id: 'karya', label: 'Karya', href: '#karya' },
  { id: 'dalay', label: "D' Alay", href: '#dalay' },
  { id: 'arsip', label: 'Poster', href: '#arsip' },
  { id: 'tentang', label: 'Tentang', href: '#tentang' },
  { id: 'kontak', label: 'Kontak', href: '#kontak' },
] as const;

export const V1_MANIFESTO_LINES = [
  'Saya mengerjakan hal-hal yang memang saya nikmati setiap hari.',
  'Merangkai kode di VS Code, menyunting ritme video di CapCut dan Alight Motion.',
  'Memotret prewedding, membawa kamera ke jalur pendakian gunung,',
  'dan ikut mengelola racikan kopi di D\' Alay Café.',
  'Soal hati yang pernah terluka juga sudah selesai.',
  'Sekarang waktunya fokus berkarya dan tetap hadir dengan jujur.',
] as const;

export const V1_PROJECTS: V1ProjectItem[] = [
  {
    id: 'cafe-dalay',
    index: '01',
    title: "D' Alay Café",
    category: 'Bisnis Kopi',
    summary:
      'Kedai kopi dengan racikan khas, konsep cerita di setiap gelas, dan identitas visual yang santai.',
    detail: 'Brand Owner · Konsep & Visual',
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    width: 896,
    height: 1600,
    objectPosition: '50% 50%',
  },
  {
    id: 'coding-vscode',
    index: '02',
    title: 'Coding & VS Code',
    category: 'Web Development',
    summary:
      'Membangun halaman web dan interaksi scroll langsung lewat baris kode di VS Code.',
    detail: 'HTML · CSS · TypeScript',
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    width: 1200,
    height: 1600,
    objectPosition: '50% 52%',
  },
  {
    id: 'foto-prewedding',
    index: '03',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    summary:
      'Mengabadikan momen pasangan dengan arahan pose ringan, komposisi bersih, dan cahaya alami.',
    detail: 'Pose · Komposisi · Pencahayaan',
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    width: 1200,
    height: 1600,
    objectPosition: '50% 58%',
  },
  {
    id: 'foto-gunung',
    index: '04',
    title: 'Foto Gunung',
    category: 'Pendakian',
    summary:
      'Dokumentasi perjalanan di jalur pegunungan untuk menyimpan suasana kabut, tanah, dan ruang tenang.',
    detail: 'Outdoor · Dokumentasi Alam',
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    width: 900,
    height: 1600,
    objectPosition: '50% 48%',
  },
  {
    id: 'video-cinematik',
    index: '05',
    title: 'Video Cinematik',
    category: 'Videografi',
    summary:
      'Produksi dan penyuntingan video dengan potongan ritmis, color grading hangat, dan transisi halus.',
    detail: 'CapCut · Alight Motion · Grading',
    src: '/assets/agustusan-thumb.jpg',
    width: 1920,
    height: 1080,
    objectPosition: '50% 50%',
  },
  {
    id: 'pahlawan-hati',
    index: '06',
    title: 'Pahlawan Hati',
    category: 'Catatan Personal',
    summary:
      'Sisi santai di balik layar: tidak pakai kostum superhero, tapi tetap siap hadir saat dibutuhkan.',
    detail: 'Humor Santai · Jujur',
    src: '/assets/aistudio/1798121248392_924f9e32.png',
    width: 1200,
    height: 1080,
    objectPosition: '50% 48%',
  },
];

// Strictly the 7 posters without client logo files
export const V1_POSTERS: V1PosterItem[] = [
  {
    id: 'poster-1',
    index: '01',
    title: 'Speedrun 9:22',
    kind: 'Poster Grafis',
    src: '/assets/poster1.webp',
  },
  {
    id: 'poster-produk-1',
    index: '02',
    title: 'CornerCrocs',
    kind: 'Poster Produk',
    src: '/assets/poster-produk1.webp',
  },
  {
    id: 'poster-2',
    index: '03',
    title: 'Rumah Kedua',
    kind: 'Poster Film IX-C',
    src: '/assets/poster2.webp',
  },
  {
    id: 'poster-produk-2',
    index: '04',
    title: 'Mochi, The Sweet Bite',
    kind: 'Poster Produk',
    src: '/assets/poster-produk2.webp',
  },
  {
    id: 'poster-3',
    index: '05',
    title: 'Sampai Di Sini, Samudra',
    kind: 'Poster Film Pendek IX-B',
    src: '/assets/poster3.webp',
  },
  {
    id: 'poster-produk-3',
    index: '06',
    title: 'Latte Coffee',
    kind: 'Poster Produk',
    src: '/assets/poster-produk3.webp',
  },
  {
    id: 'poster-alek',
    index: '07',
    title: 'Masih Mengeja Makna',
    kind: 'Kolase Poster',
    src: '/assets/posteralek.webp',
  },
];

export const V1_COFFEE_VARIANTS: V1CoffeeVariant[] = [
  {
    slug: 'gemati',
    badge: 'Best Seller 01',
    nama: 'Gemati',
    displayName: "D' Gemati Coffee",
    biji: '100% Fine Robusta Temanggung',
    rasa: 'Pahit pekat, body tebal, akhir rasa cokelat hitam.',
    kalimat: 'Sudah perhatian setengah mati. Balasannya cuma dibaca.',
    cerita:
      'Mengisahkan perhatian yang tidak terbalas. Pahitnya dibiarkan utuh tanpa gula supaya jelas rasanya.',
    hasCream: false,
    lowTone: '#111113',
    topTone: '#18181c',
    lowRoughness: 0.16,
    targetRotY: 0.05,
    qrPath: '/d-alay-cafe/assets/qr/gemati.png',
  },
  {
    slug: 'janji-manis',
    badge: 'Best Seller 02',
    nama: 'Janji Manis',
    displayName: "D' Janji Manis Coffee",
    biji: '70% Robusta Lampung & 30% Arabica Gayo',
    rasa: 'Manis dan creamy di awal, pahit semakin terasa di bawah.',
    kalimat: 'Awalnya bikin nyaman. Akhirnya bikin sadar.',
    cerita:
      'Lapisan krim di atas terasa lembut dulu sebelum rasa kopi pekat di bagian bawah muncul belakangan.',
    hasCream: true,
    lowTone: '#1b1b20',
    topTone: '#d9d9df',
    lowRoughness: 0.18,
    targetRotY: -0.78,
    qrPath: '/d-alay-cafe/assets/qr/janji-manis.png',
  },
  {
    slug: 'harapan',
    badge: 'Best Seller 03',
    nama: 'Harapan',
    displayName: "D' Harapan Coffee",
    biji: '100% Arabica Preanger',
    rasa: 'Manis, creamy, dengan sedikit sentuhan gurih.',
    kalimat: 'Dia membalas chat kurang dari semenit. Otakmu langsung menyusun undangan.',
    cerita:
      'Perhatian kecil sering menumbuhkan ekspektasi terlalu cepat. Nikmati manisnya secukupnya saja.',
    hasCream: true,
    lowTone: '#404046',
    topTone: '#ededf0',
    lowRoughness: 0.24,
    targetRotY: 0.62,
    qrPath: '/d-alay-cafe/assets/qr/harapan.png',
  },
];

export const V1_SKILLS = [
  {
    id: 'capcut',
    index: '01',
    name: 'CapCut',
    level: 'Mahir',
    note: 'Potongan ritmis, transisi rapi, dan pacing cepat untuk kebutuhan video pendek maupun panjang.',
    iconSrc: '/assets/aistudio/images_06db9ab2.png',
    cover: false,
    lightBg: true,
  },
  {
    id: 'alight',
    index: '02',
    name: 'Alight Motion',
    level: 'Jago',
    note: 'Animasi keyframe, motion ringan, dan penyesuaian visual dinamis pada konten sosial.',
    iconSrc: '/assets/aistudio/images_b0795f41.png',
    cover: true,
    lightBg: false,
  },
  {
    id: 'vscode',
    index: '03',
    name: 'VS Code',
    level: 'Familiar',
    note: 'Menulis antarmuka web, mengatur alur scroll, dan merapikan komponen front-end.',
    iconSrc: '/assets/aistudio/images_c61d3944.jpg',
    cover: false,
    lightBg: true,
  },
  {
    id: 'camera',
    index: '04',
    name: 'Videographer & Photographer',
    level: 'Kreatif',
    note: 'Dari sesi prewedding, dokumentasi acara, sampai jalur pendakian gunung.',
    iconSrc: '/assets/aistudio/image_c9f8c96c.png',
    cover: true,
    lightBg: false,
  },
  {
    id: 'heart',
    index: '05',
    name: 'Hati yang Terluka',
    level: 'Spesialis',
    note: 'Sudah lulus dari fase menunggu kabar; sekarang dipakai jadi bahan humor dan ide kopi.',
    iconSrc: '/assets/aistudio/image_153d0d92.png',
    cover: false,
    lightBg: true,
  },
] as const;

export const V1_WORKFLOW = [
  {
    index: '01',
    title: 'Dengar ceritanya dulu',
    body: 'Sebelum membuka aplikasi edit atau VS Code, saya pastikan paham konteks, suasana, dan siapa yang akan melihat hasilnya.',
  },
  {
    index: '02',
    title: 'Ambil gambar dan susun ritme',
    body: 'Di lapangan atau di meja editing, fokusnya sederhana: komposisi bersih, potongan yang tidak bertele-tele, dan warna yang nyaman dilihat.',
  },
  {
    index: '03',
    title: 'Rapikan detail sampai pas',
    body: 'Entah itu celah kecil di model 3D, perataan teks poster, atau transisi scroll, semua diperiksa ulang di layar desktop maupun ponsel.',
  },
] as const;

export const V1_CONVERSATION_TOPICS = [
  {
    index: '01',
    label: 'Edit Video & Motion',
    detail: 'Kebutuhan reels, video dokumentasi, atau suntingan CapCut & Alight Motion.',
  },
  {
    index: '02',
    label: 'Foto & Prewedding',
    detail: 'Sesi foto outdoor, prewedding santai, atau dokumentasi momen khusus.',
  },
  {
    index: '03',
    label: 'Desain Poster & Visual',
    detail: 'Poster film pendek, poster produk, atau tata letak visual acara.',
  },
  {
    index: '04',
    label: 'Web Sederhana & Portofolio',
    detail: 'Pembuatan halaman statis atau tampilan interaktif berbasis kode.',
  },
] as const;

export const V1_LAB_LINKS = [
  { label: 'Utama', path: '/', desc: 'Beranda asli Immszkyy' },
  { label: 'v1', path: '/v1/', desc: 'Versi ini (7 gaya scroll monokrom)' },
  { label: 'v2', path: '/v2/', desc: 'Eksplorasi editorial gelap' },
  { label: 'v3', path: '/v3/', desc: 'Galeri malam & arsip visual' },
  { label: 'v4', path: '/v4/', desc: 'Eksperimen ruang 3D' },
  { label: "D' Alay Café", path: '/d-alay-cafe/', desc: 'Web menu & cerita 22 kopi' },
] as const;
