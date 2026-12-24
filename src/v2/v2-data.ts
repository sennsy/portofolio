export const NOINDEX_V2 = true;
export const HERO_GREETING = "Hello, I'm";
export const STATUS_TEXT = "Terima order";

export const V2_BRAND = {
  name: 'IMMSZKYY',
  displayBlock: 'IMMSZKYY.',
  roles: 'CAPCUT & ALIGHT · VS CODE · VIDEOGRAPHER & PHOTOGRAPHER',
  wordmark: 'PORTFOLIO',
  headlineLines: ['Ngoding, ngopi,', 'motret, hingga', 'videografi cinematik.'],
  description:
    "Dari mengelola D' Alay Café, menulis kode di VS Code, memotret prewedding & jalur gunung, menyunting video cinematik, hingga siap jadi pahlawan hati.",
  aboutText:
    'Saya mahir CapCut, jago Alight Motion, familiar VS Code, aktif sebagai videographer & photographer, dan spesialis hati yang terluka.',
  contactLead: 'Ceritakan kebutuhanmu, saya balas dengan penawaran.',
  copyright: '© 2026 Immszkyy. All Rights Reserved.',
} as const;

export const V2_CONTACT = {
  email: 'immszkyy@gmail.com',
  whatsappNumber: '6281586917099',
  whatsappDefaultMessage: 'Halo kak, saya ingin order desain nih.',
  whatsappHref:
    'https://wa.me/6281586917099?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.',
  instagramHandle: '@immszkyy',
  instagramHref: 'https://www.instagram.com/izmedtzz/',
} as const;

export const V2_ASSETS = {
  favicon: '/assets/favicon.png',
  logoNavbar: '/assets/Logo-navbar.webp',
  logoPrimary: '/assets/logo.webp',
  logoCard: '/assets/logo-card.webp',
  logoDark: '/assets/logo-hitam.webp',
  portrait: {
    src: '/assets/hero-portrait.webp',
    alt: 'Immszkyy — Desainer Grafis',
    width: 733,
    height: 1099,
  },
  skill: {
    src: '/assets/skill.webp',
    alt: 'Keahlian Immszkyy: CapCut, Alight Motion, VS Code, Videographer & Photographer, dan Hati yang Terluka',
    width: 340,
    height: 167,
  },
} as const;

export const V2_SECTION_LABELS = {
  featured: '// 01 · KARYA UNGGULAN',
  allWorks: '// 02 · SEMUA KARYA',
  about: '// 03 · TENTANG',
  contact: '// 04 · KONTAK',
} as const;

export type V2WorkCategoryId =
  | 'Bisnis Kopi'
  | 'Pahlawan Hati'
  | 'VS Code'
  | 'Fotografi'
  | 'Pendakian'
  | 'Videografi';

export interface V2WorkItem {
  id: string;
  src: string;
  videoSrc?: string;
  title: string;
  category: V2WorkCategoryId;
  tag: string;
  description: string;
  width: number;
  height: number;
}

export const WORKS_DATA: V2WorkItem[] = [
  {
    id: 'cafe-dalay',
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    title: "D' Alay Café",
    category: 'Bisnis Kopi',
    tag: 'Coffee Business',
    description:
      "Bisnis kedai kopi milik sendiri, D' Alay Café — racikan Fine Robusta Temanggung dengan identitas kemasan bertagline ikonik 'Satu sruputan, menghapus seluruh harapan.'",
    width: 896,
    height: 1600,
  },
  {
    id: 'coding-vscode',
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    title: 'Coding & VS Code',
    category: 'VS Code',
    tag: 'Web Dev',
    description:
      'Merangkai baris demi baris kode di VS Code hingga menjadi web hidup dan responsif—ditemani semangkuk mi hangat tiap debugging malam.',
    width: 1200,
    height: 1600,
  },
  {
    id: 'foto-prewedding',
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    tag: 'Prewedding',
    description:
      'Kemampuan mengarahkan pose, komposisi latar bunga, serta pencahayaan hangat untuk mengabadikan momen prewedding yang manis dan berkelas.',
    width: 1200,
    height: 1600,
  },
  {
    id: 'gunung-merbabu',
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    title: 'Gunung Merbabu +1.520',
    category: 'Pendakian',
    tag: 'Outdoor',
    description:
      'Menaklukkan Jalur Pendakian Suwanting Gunung Merbabu—membuktikan ketangguhan pendakian sekaligus ketajaman membidik momen di alam terbuka.',
    width: 900,
    height: 1600,
  },
  {
    id: 'video-cinematik',
    src: '/assets/agustusan-thumb.jpg',
    videoSrc: '/assets/aistudio/AGUSTUSAN_2026__2__bfcfc2f5.mp4',
    title: 'Video Cinematik',
    category: 'Videografi',
    tag: 'Cinematik',
    description:
      'Hasil karya videographer profesional—pergerakan kamera halus, color grading cinematik, serta pacing dinamis dari CapCut & Alight Motion.',
    width: 1920,
    height: 1080,
  },
  {
    id: 'pahlawan-hati',
    src: '/assets/aistudio/1798121248392_924f9e32.png',
    title: 'Pahlawan Hati',
    category: 'Pahlawan Hati',
    tag: 'Agak Alay Bucin',
    description:
      'Meskipun tak benar-benar terbang mengenakan kostum biru superhero, pemilik web ini siap jadi pahlawan hati paling setia—agak alay dan bucin sedikit tidak masalah, yang penting tulus menjaga.',
    width: 1200,
    height: 1080,
  },
];

export type V2FilterId = 'Semua' | V2WorkCategoryId;

export const WORKS_CATEGORIES: {
  id: V2FilterId;
  label: string;
  count: number;
}[] = [
  { id: 'Semua', label: 'Semua', count: WORKS_DATA.length },
  { id: 'Bisnis Kopi', label: 'Bisnis Kopi', count: WORKS_DATA.filter((w) => w.category === 'Bisnis Kopi').length },
  { id: 'VS Code', label: 'VS Code', count: WORKS_DATA.filter((w) => w.category === 'VS Code').length },
  { id: 'Fotografi', label: 'Prewedding', count: WORKS_DATA.filter((w) => w.category === 'Fotografi').length },
  { id: 'Pendakian', label: 'Pendakian', count: WORKS_DATA.filter((w) => w.category === 'Pendakian').length },
  { id: 'Videografi', label: 'Video Cinematik', count: WORKS_DATA.filter((w) => w.category === 'Videografi').length },
  { id: 'Pahlawan Hati', label: 'Pahlawan Hati', count: WORKS_DATA.filter((w) => w.category === 'Pahlawan Hati').length },
];

export const FEATURED: V2WorkItem[] = [
  WORKS_DATA.find((w) => w.id === 'cafe-dalay')!,
  WORKS_DATA.find((w) => w.id === 'coding-vscode')!,
  WORKS_DATA.find((w) => w.id === 'video-cinematik')!,
  WORKS_DATA.find((w) => w.id === 'pahlawan-hati')!,
];

export const LOGO_BRAND_ASSETS = [
  V2_ASSETS.logoPrimary,
  V2_ASSETS.logoCard,
  V2_ASSETS.logoNavbar,
] as const;

export const V2_SKILLS = [
  {
    id: 'capcut',
    index: '01',
    name: 'CapCut',
    shortLabel: 'CapCut',
    level: 'Mahir',
    iconSrc: '/assets/aistudio/images_06db9ab2.png',
    cover: false,
  },
  {
    id: 'alight',
    index: '02',
    name: 'Alight Motion',
    shortLabel: 'Alight Motion',
    level: 'Jago',
    iconSrc: '/assets/aistudio/images_b0795f41.png',
    cover: true,
  },
  {
    id: 'vscode',
    index: '03',
    name: 'VS Code',
    shortLabel: 'VS Code',
    level: 'Familiar',
    iconSrc: '/assets/aistudio/images_c61d3944.jpg',
    cover: false,
  },
  {
    id: 'camera',
    index: '04',
    name: 'Videographer & Photographer',
    shortLabel: 'Video & Foto',
    level: 'Kreatif',
    iconSrc: '/assets/aistudio/image_c9f8c96c.png',
    cover: true,
  },
  {
    id: 'heart',
    index: '05',
    name: 'Hati yang Terluka',
    shortLabel: 'Hati Terluka',
    level: 'Spesialis',
    iconSrc: '/assets/aistudio/image_153d0d92.png',
    cover: false,
  },
] as const;

export interface V2HeroCardItem {
  index: string;
  label: string;
  countText: string;
  href: string;
  filterTarget: V2FilterId;
  note: string;
}

export const HERO_CATEGORY_CARDS: V2HeroCardItem[] = [
  {
    index: '01',
    label: "D' ALAY CAFÉ",
    countText: `${WORKS_DATA.filter((w) => w.category === 'Bisnis Kopi').length} bisnis kopi`,
    href: '#karya',
    filterTarget: 'Bisnis Kopi',
    note: 'Bisnis kedai kopi & racikan',
  },
  {
    index: '02',
    label: 'VS CODE & FOTO',
    countText: `${WORKS_DATA.filter((w) => w.category === 'VS Code' || w.category === 'Fotografi' || w.category === 'Pendakian').length} karya`,
    href: '#karya',
    filterTarget: 'Semua',
    note: 'Coding, prewedding & Merbabu',
  },
  {
    index: '03',
    label: 'VIDEO CINEMATIK',
    countText: `${WORKS_DATA.filter((w) => w.category === 'Videografi').length} video`,
    href: '#karya',
    filterTarget: 'Videografi',
    note: 'Videografi & editing CapCut',
  },
];

export const V2_NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#top' },
  { id: 'karya', label: 'Karya', href: '#karya' },
  { id: 'tentang', label: 'Tentang', href: '#tentang' },
  { id: 'kontak', label: 'Kontak', href: '#kontak' },
] as const;
