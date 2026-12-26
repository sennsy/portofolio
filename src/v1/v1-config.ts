export const NOINDEX_V1 = true;

export const V1_ROUTE_PATH = '/v1';

export interface V1WorkItem {
  id: string;
  src: string;
  title: string;
  category: string;
  description: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
}

export const FEATURED_WORKS: readonly V1WorkItem[] = [
  {
    id: 'dalay-cafe',
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    title: "D' Alay Café",
    category: 'Coffee Business',
    description:
      "Membangun dan mengelola bisnis kopi D' Alay Café dari konsep brand, racikan rasa, hingga suasana tempat.",
    alt: "Potret karya bisnis kopi D' Alay Café oleh Immszkyy",
    width: 896,
    height: 1600,
    objectPosition: '50% 42%',
  },
  {
    id: 'coding-vscode',
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    title: 'Coding VS Code',
    category: 'Web & Code',
    description:
      'Ngoding antarmuka web modern dan eksplorasi kode interaktif langsung dari workspace VS Code.',
    alt: 'Workspace Coding VS Code milik Immszkyy',
    width: 1200,
    height: 1600,
    objectPosition: '50% 40%',
  },
  {
    id: 'foto-prewedding',
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    description:
      'Pemotretan prewedding bergaya intim dan hangat dengan komposisi bercerita di setiap frame.',
    alt: 'Fotografi prewedding oleh Immszkyy',
    width: 1200,
    height: 1600,
    objectPosition: '50% 58%',
  },
  {
    id: 'foto-gunung',
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    title: 'Foto Gunung',
    category: 'Pendakian',
    description:
      'Momen pendakian dan eksplorasi alam terbuka yang diabadikan langsung di jalur pegunungan.',
    alt: 'Fotografi pendakian gunung oleh Immszkyy',
    width: 900,
    height: 1600,
    objectPosition: '52% 44%',
  },
];

export interface V1CategoryItem {
  id: string;
  label: string;
  caption: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
}

export const CATEGORY_CARDS: readonly V1CategoryItem[] = [
  {
    id: 'creative',
    label: 'Creative',
    caption: 'Pahlawan Hati',
    src: '/assets/aistudio/1798121248392_924f9e32.png',
    alt: 'Arsip visual kategori Creative Immszkyy',
    width: 1200,
    height: 1080,
    objectPosition: '50% 45%',
  },
  {
    id: 'cinema',
    label: 'Cinema',
    caption: 'Jalur & Cahaya',
    src: '/assets/aistudio/1798119656501_df0f42d0.png',
    alt: 'Arsip visual kategori Cinema Immszkyy',
    width: 900,
    height: 1600,
    objectPosition: '52% 44%',
  },
  {
    id: 'prewedding-gunung',
    label: 'Prewedding Gunung',
    caption: 'Cerita di Frame',
    src: '/assets/aistudio/1798118953114_4d733fef.png',
    alt: 'Arsip visual kategori Prewedding Gunung Immszkyy',
    width: 1200,
    height: 1600,
    objectPosition: '50% 58%',
  },
  {
    id: 'agustusan',
    label: 'Agustusan',
    caption: 'Video Cinematik',
    src: '/assets/agustusan-thumb.jpg',
    alt: 'Thumbnail video cinematik Agustusan oleh Immszkyy',
    width: 1920,
    height: 1080,
    objectPosition: '50% 50%',
  },
  {
    id: 'coffee-coding',
    label: 'Coffee Coding',
    caption: "D' Alay Café",
    src: '/assets/aistudio/1798121411459_fbc5ceaf.jpg',
    alt: "Arsip visual kategori Coffee Coding D' Alay Café",
    width: 896,
    height: 1600,
    objectPosition: '50% 42%',
  },
  {
    id: 'portfolio',
    label: 'Portfolio',
    caption: 'VS Code & Web',
    src: '/assets/aistudio/1798119049538__1__e746cab5.jpg',
    alt: 'Arsip visual kategori Portfolio Immszkyy',
    width: 1200,
    height: 1600,
    objectPosition: '50% 40%',
  },
];

export const MANIFESTO_LINES: readonly string[] = [
  'Officially unwanted.',
  'Tapi kamera tetap menyala.',
  'Gunung, kopi, dan kode jadi tempat pulang.',
  'Yang tak sempat terucap,',
  'kusimpan dalam frame.',
];

export interface V1ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  href: string;
  displayUrl: string;
  tag: string;
}

export const PROJECTS: readonly V1ProjectItem[] = [
  {
    id: 'osmis',
    title: 'OSMIS',
    subtitle: "Organisasi Ma'had Imam Syafi'i",
    description:
      "Situs resmi Organisasi Ma'had Imam Syafi'i — identitas digital dan arsip pengurus.",
    href: 'https://www.osmis.web.id/',
    displayUrl: 'www.osmis.web.id',
    tag: 'Coffee Coding',
  },
];

export const CONTACT_COPY = {
  lead: 'Ada ide, cerita, atau sekadar mau ngobrol? Kirim pesan.',
  email: 'immszkyy@gmail.com',
  emailHref: 'mailto:immszkyy@gmail.com',
  whatsappLabel: 'WhatsApp',
  whatsappHref:
    'https://wa.me/6281586917099?text=Halo%20kak%2C%20aku%20lihat%20portofolionya.',
  instagramLabel: 'Instagram',
  instagramHandle: '@immszkyy',
  instagramHref: 'https://www.instagram.com/izmedtzz/',
} as const;
