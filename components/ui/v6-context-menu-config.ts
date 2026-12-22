export const ALLOW_NATIVE_WITH_SHIFT = false

export type V6ContextKind = 'blank' | 'artwork' | 'link' | 'selection'

export type V6ActionType =
  | 'whatsapp-order'
  | 'navigate'
  | 'copy-email'
  | 'open-instagram'
  | 'artwork-detail'
  | 'artwork-similar'
  | 'artwork-ask'
  | 'artwork-next'
  | 'mailto-email'
  | 'link-open'
  | 'link-copy'
  | 'selection-copy'

export type V6IconKey =
  | 'sparkles'
  | 'briefcase'
  | 'user'
  | 'mail'
  | 'copy'
  | 'instagram'
  | 'eye'
  | 'palette'
  | 'message'
  | 'next'
  | 'external'
  | 'link'

export interface V6MenuItemConfig {
  id: string
  label: string
  shortLabel: string
  sublabel?: string
  iconKey: V6IconKey
  action: V6ActionType
  target?: string
  accent?: 'red' | 'default'
}

export interface V6ContextMenuConfig {
  studioTitle: string
  contact: {
    email: string
    whatsappNumber: string
    instagramHandle: string
    instagramUrl: string
  }
  messages: {
    defaultOrder: string
    similarArtwork: (title: string) => string
    askArtwork: (title: string) => string
  }
  toasts: {
    emailCopied: string
    linkCopied: string
    textCopied: string
    copyFailed: string
    detailOpened: string
    detailAlreadyOpen: string
    nextArtwork: string
    noNextArtwork: string
    openingMail: string
  }
  contexts: Record<V6ContextKind, V6MenuItemConfig[]>
}

const BLANK_ITEMS: V6MenuItemConfig[] = [
  {
    id: 'order-design',
    label: 'Pesan Desain',
    shortLabel: 'Pesan',
    sublabel: 'WhatsApp',
    iconKey: 'sparkles',
    action: 'whatsapp-order',
    accent: 'red',
  },
  {
    id: 'nav-portfolio',
    label: 'Lihat Karya',
    shortLabel: 'Karya',
    iconKey: 'briefcase',
    action: 'navigate',
    target: '#portfolio',
  },
  {
    id: 'nav-about',
    label: 'Tentang',
    shortLabel: 'Tentang',
    iconKey: 'user',
    action: 'navigate',
    target: '#tentang',
  },
  {
    id: 'nav-contact',
    label: 'Kontak',
    shortLabel: 'Kontak',
    iconKey: 'mail',
    action: 'navigate',
    target: '#kontak',
  },
  {
    id: 'copy-email',
    label: 'Salin Email',
    shortLabel: 'Email',
    sublabel: 'immszkyy@gmail.com',
    iconKey: 'copy',
    action: 'copy-email',
  },
  {
    id: 'open-instagram',
    label: 'Instagram',
    shortLabel: '@immszkyy',
    sublabel: '@immszkyy',
    iconKey: 'instagram',
    action: 'open-instagram',
  },
]

export const CONTEXT_MENU_CONFIG: V6ContextMenuConfig = {
  studioTitle: 'IMMSZKYY',
  contact: {
    email: 'immszkyy@gmail.com',
    whatsappNumber: '6281586917099',
    instagramHandle: '@immszkyy',
    instagramUrl: 'https://www.instagram.com/izmedtzz/',
  },
  messages: {
    defaultOrder: 'Halo kak, saya ingin order desain nih.',
    similarArtwork: (title: string) =>
      `Halo kak, saya suka karya “${title}”, saya ingin desain serupa.`,
    askArtwork: (title: string) =>
      `Halo kak, saya ingin tanya tentang karya “${title}”.`,
  },
  toasts: {
    emailCopied: 'Email disalin',
    linkCopied: 'Tautan disalin',
    textCopied: 'Teks disalin',
    copyFailed: 'Tidak bisa menyalin',
    detailOpened: 'Membuka detail karya',
    detailAlreadyOpen: 'Detail karya sedang terbuka',
    nextArtwork: 'Menampilkan karya berikutnya',
    noNextArtwork: 'Carousel karya tidak ditemukan',
    openingMail: 'Membuka aplikasi email',
  },
  contexts: {
    blank: BLANK_ITEMS,
    artwork: [
      {
        id: 'artwork-detail',
        label: 'Lihat Detail',
        shortLabel: 'Detail',
        iconKey: 'eye',
        action: 'artwork-detail',
        accent: 'red',
      },
      {
        id: 'artwork-similar',
        label: 'Pesan Desain Serupa',
        shortLabel: 'Serupa',
        sublabel: 'WhatsApp',
        iconKey: 'palette',
        action: 'artwork-similar',
        accent: 'red',
      },
      {
        id: 'artwork-ask',
        label: 'Tanya Karya Ini',
        shortLabel: 'Tanya',
        sublabel: 'WhatsApp',
        iconKey: 'message',
        action: 'artwork-ask',
      },
      {
        id: 'artwork-next',
        label: 'Karya Berikutnya',
        shortLabel: 'Berikutnya',
        iconKey: 'next',
        action: 'artwork-next',
      },
      {
        id: 'mailto-email',
        label: 'Email Saya',
        shortLabel: 'Email',
        sublabel: 'immszkyy@gmail.com',
        iconKey: 'mail',
        action: 'mailto-email',
      },
    ],
    link: [
      {
        id: 'link-open',
        label: 'Buka Link',
        shortLabel: 'Buka',
        iconKey: 'external',
        action: 'link-open',
        accent: 'red',
      },
      {
        id: 'link-copy',
        label: 'Salin Tautan',
        shortLabel: 'Salin',
        iconKey: 'link',
        action: 'link-copy',
      },
    ],
    selection: [
      {
        id: 'selection-copy',
        label: 'Salin Teks',
        shortLabel: 'Salin Teks',
        iconKey: 'copy',
        action: 'selection-copy',
        accent: 'red',
      },
      ...BLANK_ITEMS,
    ],
  },
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${CONTEXT_MENU_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(message)}`
}
