export type ProjectCategory =
  | 'Semua'
  | 'Kopi & Brand'
  | 'Web & Kode'
  | 'Fotografi'
  | 'Videografi'
  | 'Personal';

export interface ProjectItem {
  id: string;
  edition: string;
  title: string;
  category: Exclude<ProjectCategory, 'Semua'>;
  role: string;
  year: string;
  summary: string;
  story: string;
  tools: string[];
  image: string;
  alt: string;
  objectPosition: string;
  layout: 'lead' | 'portrait' | 'square' | 'wide';
  externalHref?: string;
  externalLabel?: string;
}

export interface SkillItem {
  index: string;
  name: string;
  level: string;
  note: string;
}

export interface ServiceItem {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  tools: string[];
  waPrompt: string;
}

export interface ArchiveFrame {
  id: string;
  title: string;
  category: string;
  image: string;
  alt: string;
}

export interface WorkflowStep {
  index: string;
  title: string;
  body: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    index: '01',
    title: 'Brief & Referensi',
    body: 'Ceritakan kebutuhan, target waktu, dan contoh gaya yang kamu suka lewat WhatsApp atau email.',
  },
  {
    index: '02',
    title: 'Produksi & Revisi',
    body: 'Proses eksekusi foto, video, desain, atau kode berjalan transparan dengan pratinjau bertahap.',
  },
  {
    index: '03',
    title: 'Serah Terima Final',
    body: 'File akhir resolusi penuh atau website siap tayang dikirim rapi sesuai kebutuhan kanalmu.',
  },
];

export const SITE_CONTACT = {
  brand: 'IMMSZKYY',
  email: 'immszkyy@gmail.com',
  whatsappNumber: '6281586917099',
  whatsappUrl:
    'https://wa.me/6281586917099?text=Halo%20kak,%20saya%20ingin%20order%20proyek%20kreatif%20nih.',
  instagramHandle: '@immszkyy',
  // Intentional Instagram destination retained as requested by owner
  instagramUrl: 'https://www.instagram.com/izmedtzz/',
  logoSrc: '/assets/Logo-navbar.webp',
  heroPortraitSrc: '/assets/hero-portrait.webp',
} as const;

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Semua',
  'Videografi',
  'Fotografi',
  'Kopi & Brand',
  'Web & Kode',
  'Personal',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'video-cinematik',
    edition: 'ED. 05',
    title: 'Video Cinematik',
    category: 'Videografi',
    role: 'Editor & Colorist',
    year: '2026',
    summary:
      'Produksi dan penyuntingan video sinematik dengan transisi halus, warna hangat, dan ritme potongan yang terjaga.',
    story:
      'Setiap frame dirangkai agar alur cerita terasa tenang namun punya daya tarik emosional. Mulai dari dokumentasi acara hingga reel pendek, fokus utamanya adalah ritme musik, pacing potongan, dan gradasi warna yang konsisten di setiap adegan.',
    tools: ['CapCut', 'Alight Motion', 'Color Grading'],
    image: '/assets/v1/cinematik.webp',
    alt: 'Cuplikan frame Video Cinematik Agustusan karya Immszkyy',
    objectPosition: '50% 45%',
    layout: 'lead',
  },
  {
    id: 'd-alay-cafe',
    edition: 'ED. 01',
    title: "D' Alay Café",
    category: 'Kopi & Brand',
    role: 'Brand Owner & Konsep',
    year: '2026',
    summary:
      'Bisnis kedai kopi dengan racikan rasa khas serta konsep visual yang santai, dekat, dan mudah diingat.',
    story:
      "Bukan hanya soal menyeduh kopi, D' Alay Café dibangun lengkap dengan identitas merek, pengalaman menu, cerita tiap gelas, sampai materi promosi digital dan halaman web katalog sendiri.",
    tools: ['Branding', 'Art Direction', 'Web Menu'],
    image: '/assets/v1/cafe.webp',
    alt: "Konsep visual dan suasana kopi D' Alay Café",
    objectPosition: '50% 50%',
    layout: 'portrait',
    externalHref: '/d-alay-cafe/',
    externalLabel: "Kunjungi D' Alay Café",
  },
  {
    id: 'foto-prewedding',
    edition: 'ED. 03',
    title: 'Foto Prewedding',
    category: 'Fotografi',
    role: 'Photographer',
    year: '2026',
    summary:
      'Mengabadikan momen spesial dengan arahan pose natural, komposisi seimbang, dan pencahayaan hangat.',
    story:
      'Sesi prewedding dirancang santai agar ekspresi pasangan muncul jujur di depan kamera. Pemilihan lokasi, sudut pengambilan, dan pengolahan warna diarahkan untuk hasil yang bersih dan tahan waktu.',
    tools: ['Fotografi', 'Pose Direction', 'Retouching'],
    image: '/assets/v1/prewedding.webp',
    alt: 'Sesi fotografi prewedding hangat oleh Immszkyy',
    objectPosition: '50% 42%',
    layout: 'portrait',
  },
  {
    id: 'coding-vscode',
    edition: 'ED. 02',
    title: 'Coding & VS Code',
    category: 'Web & Kode',
    role: 'Frontend Builder',
    year: '2026',
    summary:
      'Membangun website dan antarmuka interaktif melalui baris kode yang rapi di VS Code.',
    story:
      'Mulai dari halaman portofolio hingga landing page brand, fokusnya adalah tipografi tajam, performa ringan, transisi halus, dan tata letak yang tetap nyaman dibaca di layar ponsel maupun desktop.',
    tools: ['VS Code', 'TypeScript', 'React & Vite'],
    image: '/assets/v1/coding.webp',
    alt: 'Eksplorasi pengembangan web di VS Code oleh Immszkyy',
    objectPosition: '50% 48%',
    layout: 'portrait',
  },
  {
    id: 'foto-gunung',
    edition: 'ED. 04',
    title: 'Foto Gunung',
    category: 'Fotografi',
    role: 'Outdoor Photographer',
    year: '2026',
    summary:
      'Momen pendakian dan eksplorasi alam terbuka yang diabadikan langsung dari jalur pegunungan.',
    story:
      'Berjalan di jalur menanjak mengajarkan kesabaran menunggu cahaya pagi dan kabut yang lewat. Seri ini menangkap skala alam, keheningan punggungan, dan perjalanan di baliknya.',
    tools: ['Outdoor Shoot', 'Natural Light', 'Color Tone'],
    image: '/assets/v1/gunung.webp',
    alt: 'Dokumentasi fotografi pendakian gunung oleh Immszkyy',
    objectPosition: '50% 45%',
    layout: 'portrait',
  },
  {
    id: 'pahlawan-hati',
    edition: 'ED. 06',
    title: 'Pahlawan Hati',
    category: 'Personal',
    role: 'Side Story',
    year: '2026',
    summary:
      'Walau tak memakai kostum superhero di dunia nyata, selalu siap hadir menjaga hati dengan tulus.',
    story:
      'Di antara jadwal ngoding, mengurus kedai kopi, dan mengejar cahaya di lapangan, tetap ada ruang untuk cerita personal yang jujur dan apa adanya.',
    tools: ['Storytelling', 'Visual Edit', 'Setia Tanpa Jeda'],
    image: '/assets/v1/pahlawan.webp',
    alt: 'Karya visual personal Pahlawan Hati karya Immszkyy',
    objectPosition: '50% 40%',
    layout: 'square',
  },
];

export const MANIFESTO_TEXT =
  "Saya mahir CapCut, jago Alight Motion, familiar VS Code, aktif sebagai videographer dan photographer, sekaligus membangun D' Alay Café.";

export const STUDIO_NOTES = [
  {
    label: 'Catatan 01',
    body: "Bukan cuma soal ngoding di VS Code, tapi juga turun langsung mengelola bisnis kopi D' Alay Café dan berkarya lewat lensa.",
    signoff: 'Immszkyy',
  },
  {
    label: 'Catatan 02',
    body: 'Dari sesi foto prewedding, mendaki gunung, hingga editing video cinematik di CapCut dan Alight Motion.',
    signoff: 'Visual, kode & lapangan',
  },
  {
    label: 'Catatan 03',
    body: 'Soal hati yang pernah terluka pun sudah selesai. Sekarang fokus berkarya, membangun produk, dan hadir dengan tulus.',
    signoff: 'Respons cepat WA & IG',
  },
];

export const SKILLS: SkillItem[] = [
  {
    index: '01',
    name: 'CapCut',
    level: 'Mahir',
    note: 'Potongan ritmis, pacing reel, dan storytelling video pendek.',
  },
  {
    index: '02',
    name: 'Alight Motion',
    level: 'Jago',
    note: 'Keyframe, transisi halus, dan tipografi bergerak.',
  },
  {
    index: '03',
    name: 'VS Code',
    level: 'Familiar',
    note: 'Pengembangan landing page, portofolio, dan interaksi web.',
  },
  {
    index: '04',
    name: 'Videografi & Fotografi',
    level: 'Kreatif',
    note: 'Prewedding, pendakian gunung, acara, dan warna hangat.',
  },
  {
    index: '05',
    name: "D' Alay Café & Hati",
    level: 'Spesialis',
    note: 'Meracik pengalaman kopi, konsep merek, dan menjaga hati.',
  },
];

export const SERVICES: ServiceItem[] = [
  {
    index: '01',
    title: 'Video Cinematik & Motion',
    subtitle: 'CapCut · Alight Motion',
    description:
      'Penyuntingan reel, aftermovie, dan video pendek dengan ritme potongan rapi, transisi halus, serta color grading hangat.',
    deliverables: ['Reels / TikTok / Shorts', 'Aftermovie acara', 'Motion intro & tipografi'],
    tools: ['CapCut', 'Alight Motion'],
    waPrompt: 'Halo kak, saya ingin diskusi proyek Video Cinematik & Motion.',
  },
  {
    index: '02',
    title: 'Fotografi Prewedding & Alam',
    subtitle: 'Outdoor · Natural Light',
    description:
      'Sesi pemotretan dengan arahan pose yang natural, komposisi sinematik, dan tone warna konsisten untuk kenangan maupun kampanye.',
    deliverables: ['Sesi prewedding', 'Dokumentasi pendakian', 'Seleksi & color grading'],
    tools: ['Photography', 'Color Grading'],
    waPrompt: 'Halo kak, saya ingin tanya jadwal untuk sesi Fotografi.',
  },
  {
    index: '03',
    title: 'Website & Antarmuka Interaktif',
    subtitle: 'VS Code · Frontend',
    description:
      'Pembuatan landing page, katalog digital, dan portofolio cepat dengan struktur bersih serta tampilan nyaman di ponsel maupun desktop.',
    deliverables: ['Landing page brand', 'Web portofolio', 'Optimasi responsif'],
    tools: ['VS Code', 'TypeScript', 'React', 'Vite'],
    waPrompt: 'Halo kak, saya ingin membuat website atau landing page.',
  },
  {
    index: '04',
    title: 'Branding & Desain Promosi',
    subtitle: 'Identitas · Feed · Poster',
    description:
      'Materi visual untuk UMKM, kedai kopi, clothing, maupun kreator agar tampilan kanal media sosial lebih terarah dan seragam.',
    deliverables: ['Poster produk & event', 'Template feed Instagram', 'Thumbnail & banner'],
    tools: ['Art Direction', 'Layout System'],
    waPrompt: 'Halo kak, saya ingin order desain poster atau kebutuhan branding.',
  },
];

export const ARCHIVE_FRAMES: ArchiveFrame[] = [
  {
    id: 'arc-poster-1',
    title: 'Poster Karya 01',
    category: 'Poster',
    image: '/assets/poster1.webp',
    alt: 'Arsip desain poster karya Immszkyy 01',
  },
  {
    id: 'arc-poster-2',
    title: 'Poster Karya 02',
    category: 'Poster',
    image: '/assets/poster2.webp',
    alt: 'Arsip desain poster karya Immszkyy 02',
  },
  {
    id: 'arc-produk-1',
    title: 'Poster Produk 01',
    category: 'Komersial',
    image: '/assets/poster-produk1.webp',
    alt: 'Arsip desain poster produk 01',
  },
  {
    id: 'arc-feed-1',
    title: 'Feed Visual 01',
    category: 'Instagram',
    image: '/assets/Feed-1.webp',
    alt: 'Arsip desain feed Instagram 01',
  },
  {
    id: 'arc-clothing-1',
    title: 'Grafis Apparel 01',
    category: 'Clothing',
    image: '/assets/clothing1.webp',
    alt: 'Arsip desain grafis clothing 01',
  },
  {
    id: 'arc-poster-3',
    title: 'Poster Karya 03',
    category: 'Poster',
    image: '/assets/poster3.webp',
    alt: 'Arsip desain poster karya Immszkyy 03',
  },
  {
    id: 'arc-produk-2',
    title: 'Poster Produk 02',
    category: 'Komersial',
    image: '/assets/poster-produk2.webp',
    alt: 'Arsip desain poster produk 02',
  },
  {
    id: 'arc-feed-2',
    title: 'Feed Visual 02',
    category: 'Instagram',
    image: '/assets/Feed-2.webp',
    alt: 'Arsip desain feed Instagram 02',
  },
  {
    id: 'arc-thumb-1',
    title: 'Thumbnail 01',
    category: 'YouTube',
    image: '/assets/thumbnail1.webp',
    alt: 'Arsip desain thumbnail 01',
  },
  {
    id: 'arc-clothing-2',
    title: 'Grafis Apparel 02',
    category: 'Clothing',
    image: '/assets/clothing2.webp',
    alt: 'Arsip desain grafis clothing 02',
  },
  {
    id: 'arc-produk-3',
    title: 'Poster Produk 03',
    category: 'Komersial',
    image: '/assets/poster-produk3.webp',
    alt: 'Arsip desain poster produk 03',
  },
  {
    id: 'arc-feed-3',
    title: 'Feed Visual 03',
    category: 'Instagram',
    image: '/assets/Feed-3.webp',
    alt: 'Arsip desain feed Instagram 03',
  },
];

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SITE_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
