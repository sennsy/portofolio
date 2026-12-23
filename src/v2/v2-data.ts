export const NOINDEX_V2 = true;
export const HERO_GREETING = "Hello, I'm";
export const STATUS_TEXT = "Terima order";

export const V2_BRAND = {
  name: 'IMMSZKYY',
  displayBlock: 'IMMSZKYY.',
  roles: 'DESAINER GRAFIS · VISUAL CREATOR',
  wordmark: 'PORTFOLIO',
  headlineLines: ['Desain visual', 'modern & kreatif', 'untuk brand Anda.'],
  description:
    'Pengalaman lebih dari 2 tahun mendesain visual modern, kreatif, dan berorientasi hasil bagi brand, bisnis, serta content creator.',
  aboutText:
    'Saya ahli dalam Photoshop, mahir CapCut, dan familiar VS Code — menghasilkan konten visual profesional.',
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
    alt: 'Software yang dikuasai Immszkyy: CapCut, Visual Studio Code, dan Adobe Photoshop',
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
  | 'Produk'
  | 'Poster'
  | 'Clothing'
  | 'Thumbnail'
  | 'Banner';

export interface V2WorkItem {
  id: string;
  src: string;
  title: string;
  category: V2WorkCategoryId;
  tag: string;
  width: number;
  height: number;
}

export const WORKS_DATA: V2WorkItem[] = [
  { id: 'produk-01', src: '/assets/poster-produk1.webp', title: 'Poster Produk 01', category: 'Produk', tag: 'Produk', width: 760, height: 991 },
  { id: 'produk-02', src: '/assets/poster-produk2.webp', title: 'Poster Produk 02', category: 'Produk', tag: 'Produk', width: 760, height: 991 },
  { id: 'produk-03', src: '/assets/poster-produk3.webp', title: 'Poster Produk 03', category: 'Produk', tag: 'Produk', width: 760, height: 991 },
  { id: 'feed-01', src: '/assets/Feed-1.webp', title: 'Feed Instagram 01', category: 'Produk', tag: 'Feed', width: 760, height: 991 },
  { id: 'feed-02', src: '/assets/Feed-2.webp', title: 'Feed Instagram 02', category: 'Produk', tag: 'Feed', width: 760, height: 991 },
  { id: 'feed-03', src: '/assets/Feed-3.webp', title: 'Feed Instagram 03', category: 'Produk', tag: 'Feed', width: 760, height: 991 },
  { id: 'campaign-01', src: '/assets/dibikinin 1.webp', title: 'Social Campaign 01', category: 'Produk', tag: 'Campaign', width: 760, height: 991 },
  { id: 'campaign-02', src: '/assets/dibikinin 2.webp', title: 'Social Campaign 02', category: 'Produk', tag: 'Campaign', width: 760, height: 991 },
  { id: 'poster-01', src: '/assets/poster1.webp', title: 'Poster Visual 01', category: 'Poster', tag: 'Poster', width: 667, height: 870 },
  { id: 'poster-02', src: '/assets/poster2.webp', title: 'Poster Visual 02', category: 'Poster', tag: 'Poster', width: 760, height: 991 },
  { id: 'poster-03', src: '/assets/poster3.webp', title: 'Poster Visual 03', category: 'Poster', tag: 'Poster', width: 760, height: 991 },
  { id: 'poster-04', src: '/assets/posteralek.webp', title: 'Poster Event', category: 'Poster', tag: 'Poster', width: 760, height: 991 },
  { id: 'poster-05', src: '/assets/feed ig.webp', title: 'Feed Visual Poster', category: 'Poster', tag: 'Feed', width: 760, height: 991 },
  { id: 'clothing-01', src: '/assets/clothing1.webp', title: 'Clothing Merch 01', category: 'Clothing', tag: 'Clothing', width: 760, height: 991 },
  { id: 'clothing-02', src: '/assets/clothing2.webp', title: 'Apparel Graphic 02', category: 'Clothing', tag: 'Clothing', width: 760, height: 991 },
  { id: 'clothing-03', src: '/assets/clothing3.webp', title: 'Apparel Graphic 03', category: 'Clothing', tag: 'Clothing', width: 760, height: 991 },
  { id: 'thumb-01', src: '/assets/thumbnail1.webp', title: 'YouTube Thumbnail 01', category: 'Thumbnail', tag: 'Thumbnail', width: 760, height: 991 },
  { id: 'thumb-02', src: '/assets/thumbnail2.webp', title: 'YouTube Thumbnail 02', category: 'Thumbnail', tag: 'Thumbnail', width: 760, height: 991 },
  { id: 'banner-01', src: '/assets/banner.webp', title: 'Banner Promosi', category: 'Banner', tag: 'Banner', width: 760, height: 991 },
];

export type V2FilterId = 'Semua' | V2WorkCategoryId;

export const WORKS_CATEGORIES: {
  id: V2FilterId;
  label: string;
  count: number;
}[] = [
  { id: 'Semua', label: 'Semua', count: WORKS_DATA.length },
  { id: 'Produk', label: 'Produk & Feed', count: WORKS_DATA.filter((w) => w.category === 'Produk').length },
  { id: 'Poster', label: 'Poster', count: WORKS_DATA.filter((w) => w.category === 'Poster').length },
  { id: 'Clothing', label: 'Clothing', count: WORKS_DATA.filter((w) => w.category === 'Clothing').length },
  { id: 'Thumbnail', label: 'Thumbnail', count: WORKS_DATA.filter((w) => w.category === 'Thumbnail').length },
  { id: 'Banner', label: 'Banner', count: WORKS_DATA.filter((w) => w.category === 'Banner').length },
];

export const FEATURED: V2WorkItem[] = [
  WORKS_DATA.find((w) => w.id === 'poster-01')!,
  WORKS_DATA.find((w) => w.id === 'produk-01')!,
  WORKS_DATA.find((w) => w.id === 'clothing-01')!,
  WORKS_DATA.find((w) => w.id === 'banner-01')!,
];

export const LOGO_BRAND_ASSETS = [
  V2_ASSETS.logoPrimary,
  V2_ASSETS.logoCard,
  V2_ASSETS.logoNavbar,
] as const;

export const V2_SKILLS = [
  { index: '01', name: 'Photoshop', level: 'Ahli' },
  { index: '02', name: 'CapCut', level: 'Mahir' },
  { index: '03', name: 'VS Code', level: 'Familiar' },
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
    label: 'LOGO',
    countText: `${LOGO_BRAND_ASSETS.length} aset brand`,
    href: '#karya',
    filterTarget: 'Semua',
    note: 'Aset identitas brand internal',
  },
  {
    index: '02',
    label: 'BANNER',
    countText: `${WORKS_DATA.filter((w) => w.category === 'Banner').length} karya`,
    href: '#karya',
    filterTarget: 'Banner',
    note: 'Diambil dari arsip karya',
  },
  {
    index: '03',
    label: 'POSTER',
    countText: `${WORKS_DATA.filter((w) => w.category === 'Poster').length} karya`,
    href: '#karya',
    filterTarget: 'Poster',
    note: 'Diambil dari arsip karya',
  },
];

export const V2_NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#top' },
  { id: 'karya', label: 'Karya', href: '#karya' },
  { id: 'tentang', label: 'Tentang', href: '#tentang' },
  { id: 'kontak', label: 'Kontak', href: '#kontak' },
] as const;
