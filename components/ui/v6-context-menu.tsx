'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Briefcase,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  Mail,
  MessageCircle,
  Palette,
  SkipForward,
  Sparkles,
  User,
} from 'lucide-react'
import {
  ALLOW_NATIVE_WITH_SHIFT,
  CONTEXT_MENU_CONFIG,
  buildWhatsAppUrl,
  type V6ContextKind,
  type V6IconKey,
  type V6MenuItemConfig,
} from './v6-context-menu-config'

interface V6DetectedContext {
  kind: V6ContextKind
  contextLabel: string
  artworkTitle: string
  artworkNode: HTMLElement | null
  artworkKind: 'hrh-card' | 'hrh-lightbox' | 'hrh-slice' | 'ea-book' | 'legacy-slide' | null
  linkHref: string
  linkExternal: boolean
  selectedText: string
}

interface V6MenuState {
  open: boolean
  x: number
  y: number
  context: V6DetectedContext
}

interface V6Win extends Window {
  __v3IntroPending?: boolean
  __v3IntroActive?: boolean
  __v4GoTo?: (target: number | string) => boolean
  move?: (dir: number) => void
}

function isIntroRunning(): boolean {
  const win = window as V6Win
  return Boolean(
    document.body.classList.contains('intro-active') ||
      win.__v3IntroPending ||
      win.__v3IntroActive
  )
}

function isEditableTarget(node: EventTarget | null): boolean {
  if (!(node instanceof Element)) return false
  const editable = node.closest(
    'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'
  )
  if (editable) return true
  if (node instanceof HTMLElement && node.isContentEditable) return true
  return false
}

function isTouchContextDevice(lastPointerType: string): boolean {
  if (lastPointerType === 'touch') return true
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: coarse)').matches &&
    lastPointerType !== 'mouse'
  )
}

function isArtworkElement(target: Element): boolean {
  if (
    target.closest(
      '.hrh-card, .hrh-rm-room, .hrh-lightbox-img, .hrh-slice, .ea-book-cover, .ea-book-body img, .slide img, .portfolio-lightbox img'
    )
  ) {
    return true
  }
  return false
}

function extractTitleFromSrc(rawBg: string): string | null {
  const match = rawBg.match(/\/([^/]+?)\.(?:webp|png|jpe?g|avif)/i)
  if (!match?.[1]) return null
  const clean = decodeURIComponent(match[1])
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return clean || null
}

function detectContext(target: EventTarget | null): V6DetectedContext {
  const el = target instanceof Element ? target : document.body

  // 1. Artwork context (Helix cards, lightbox, 3D helix slices, Hero 3D folio preview)
  const hrhLightboxImg = el.closest('.hrh-lightbox-img') as HTMLElement | null
  if (hrhLightboxImg) {
    const lightboxTitle = document
      .querySelector<HTMLElement>('.hrh-lightbox-title')
      ?.textContent?.trim()
    const altAttr = hrhLightboxImg.getAttribute('alt')?.trim()
    const title = lightboxTitle || altAttr || 'karya ini'
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: hrhLightboxImg,
      artworkKind: 'hrh-lightbox',
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    }
  }

  const hrhCard = el.closest('.hrh-card, .hrh-rm-room') as HTMLElement | null
  if (hrhCard) {
    const capTitle = hrhCard
      .querySelector<HTMLElement>('.hrh-cap-title, .hrh-rm-name')
      ?.textContent?.trim()
    const imgAlt = hrhCard.querySelector<HTMLImageElement>('img')?.alt?.trim()
    const aria = hrhCard
      .getAttribute('aria-label')
      ?.replace(/^(?:Lihat detail|Buka pratinjau)\s+/i, '')
      .trim()
    const title = capTitle || imgAlt || aria || 'karya ini'
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: hrhCard,
      artworkKind: 'hrh-card',
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    }
  }

  const hrhSlice = el.closest('.hrh-slice') as HTMLElement | null
  if (hrhSlice) {
    const srcName = extractTitleFromSrc(hrhSlice.style.backgroundImage || '')
    const title = srcName || 'karya ini'
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: hrhSlice,
      artworkKind: 'hrh-slice',
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    }
  }

  // Only treat hero folio cover/image as artwork if not specifically clicking its inner text link
  const bookLink = el.closest('.ea-book-scene a[href]') as HTMLAnchorElement | null
  if (!bookLink) {
    const bookCover = el.closest('.ea-book-cover') as HTMLElement | null
    const bookImg = el.closest('.ea-book-body img') as HTMLImageElement | null
    const bookScene = bookCover || bookImg ? (el.closest('.ea-book-scene') as HTMLElement | null) : null
    if (bookScene) {
      const title =
        bookScene.querySelector<HTMLElement>('.ea-book-face-front .ea-display')?.textContent?.trim() ||
        bookScene.querySelector<HTMLElement>('.ea-book-body h3')?.textContent?.trim() ||
        bookImg?.alt?.trim() ||
        'karya ini'
      return {
        kind: 'artwork',
        contextLabel: `KARYA · ${title}`,
        artworkTitle: title,
        artworkNode: bookScene,
        artworkKind: 'ea-book',
        linkHref: '',
        linkExternal: false,
        selectedText: '',
      }
    }
  }

  const legacySlideImg = el.closest('.slide img, .portfolio-lightbox img') as HTMLImageElement | null
  if (legacySlideImg) {
    const title = legacySlideImg.alt?.trim() || 'karya ini'
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: legacySlideImg,
      artworkKind: 'legacy-slide',
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    }
  }

  // 2. Link context
  const anchor = el.closest('a[href]') as HTMLAnchorElement | null
  if (anchor) {
    const rawHref = anchor.getAttribute('href') || ''
    const resolvedHref = rawHref.startsWith('#') ? rawHref : anchor.href || rawHref
    const isExternal =
      Boolean(resolvedHref) &&
      !rawHref.startsWith('#') &&
      !rawHref.startsWith('mailto:') &&
      !rawHref.startsWith('tel:')
    const textHint =
      anchor.getAttribute('aria-label')?.trim() ||
      anchor.textContent?.replace(/\s+/g, ' ').trim() ||
      'Tautan'
    return {
      kind: 'link',
      contextLabel: `TAUTAN · ${textHint.slice(0, 24)}`,
      artworkTitle: 'karya ini',
      artworkNode: null,
      artworkKind: null,
      linkHref: resolvedHref,
      linkExternal: isExternal,
      selectedText: '',
    }
  }

  // 3. Text selection context
  const sel = window.getSelection()?.toString().trim() ?? ''
  if (sel.length > 0) {
    const preview = sel.length > 18 ? `${sel.slice(0, 18)}…` : sel
    return {
      kind: 'selection',
      contextLabel: `TEKS · “${preview}”`,
      artworkTitle: 'karya ini',
      artworkNode: null,
      artworkKind: null,
      linkHref: '',
      linkExternal: false,
      selectedText: sel,
    }
  }

  // 4. Blank canvas context
  return {
    kind: 'blank',
    contextLabel: CONTEXT_MENU_CONFIG.studioTitle,
    artworkTitle: 'karya ini',
    artworkNode: null,
    artworkKind: null,
    linkHref: '',
    linkExternal: false,
    selectedText: '',
  }
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (!text) return false

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
    }
  }

  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    ta.style.top = '0'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    const activeBefore = document.activeElement as HTMLElement | null
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    if (activeBefore && typeof activeBefore.focus === 'function') {
      activeBefore.focus({ preventScroll: true })
    }
    return ok
  } catch {
    return false
  }
}

function triggerAnchorNavigation(href: string, newTab: boolean): void {
  const a = document.createElement('a')
  a.href = href
  if (newTab) {
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
  a.style.position = 'fixed'
  a.style.left = '-9999px'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function navigateToSection(targetHref: string): void {
  const win = window as V6Win
  if (typeof win.__v4GoTo === 'function') {
    if (win.__v4GoTo(targetHref)) return
  }
  const clean = targetHref.replace(/^#/, '')
  const mapped = clean === 'kontak' ? 'penutup' : clean
  const el = document.getElementById(clean) || document.getElementById(mapped)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function renderActionIcon(iconKey: V6IconKey) {
  const props = { size: 15, strokeWidth: 1.85, 'aria-hidden': true as const }
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles {...props} />
    case 'briefcase':
      return <Briefcase {...props} />
    case 'user':
      return <User {...props} />
    case 'mail':
      return <Mail {...props} />
    case 'copy':
      return <Copy {...props} />
    case 'instagram':
      return (
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      )
    case 'eye':
      return <Eye {...props} />
    case 'palette':
      return <Palette {...props} />
    case 'message':
      return <MessageCircle {...props} />
    case 'next':
      return <SkipForward {...props} />
    case 'external':
      return <ExternalLink {...props} />
    case 'link':
      return <Link2 {...props} />
  }
}

export function V6ContextMenu() {
  const [menu, setMenu] = useState<V6MenuState>({
    open: false,
    x: 0,
    y: 0,
    context: {
      kind: 'blank',
      contextLabel: CONTEXT_MENU_CONFIG.studioTitle,
      artworkTitle: 'karya ini',
      artworkNode: null,
      artworkKind: null,
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    },
  })
  const [adjustedPos, setAdjustedPos] = useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  })
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)

  const menuRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const openerFocusRef = useRef<HTMLElement | null>(null)
  const lastPointerTypeRef = useRef<string>('mouse')
  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    const id = Date.now()
    setToast({ id, message })
    toastTimerRef.current = window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur))
    }, 2400)
  }, [])

  const closeMenu = useCallback((opts?: { restoreFocus?: boolean }) => {
    document.documentElement.classList.remove('v6-menu-open')
    setMenu((prev) => (prev.open ? { ...prev, open: false } : prev))
    if (opts?.restoreFocus && openerFocusRef.current) {
      const target = openerFocusRef.current
      openerFocusRef.current = null
      window.requestAnimationFrame(() => {
        target.focus({ preventScroll: true })
      })
    } else {
      openerFocusRef.current = null
    }
  }, [])

  // Lightweight artwork image protection: enforce draggable="false" cleanly across hero & portfolio
  useEffect(() => {
    const markArtworkImages = () => {
      const imgs = document.querySelectorAll<HTMLImageElement>(
        '.hrh-card img, .hrh-rm-room img, .hrh-lightbox-img, .ea-book-scene img, .slide img, .portfolio-lightbox img'
      )
      imgs.forEach((img) => {
        if (img.getAttribute('draggable') !== 'false') {
          img.setAttribute('draggable', 'false')
        }
      })
    }
    markArtworkImages()

    const observer = new MutationObserver(() => {
      markArtworkImages()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    const onDragStart = (e: DragEvent) => {
      if (e.target instanceof Element && isArtworkElement(e.target)) {
        e.preventDefault()
      }
    }
    document.addEventListener('dragstart', onDragStart, { capture: true })

    return () => {
      observer.disconnect()
      document.removeEventListener('dragstart', onDragStart, { capture: true })
    }
  }, [])

  // Keep track of pointer type so touch long-press never clashes with desktop right-click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      lastPointerTypeRef.current = e.pointerType || 'mouse'
    }
    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true })
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true })
    }
  }, [])

  // Global contextmenu listener (desktop Menu Studio + mobile artwork save prevention)
  useEffect(() => {
    const openAt = (x: number, y: number, target: EventTarget | null) => {
      openerFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      const ctx = detectContext(target)
      document.documentElement.classList.add('v6-menu-open')
      setAdjustedPos({ left: x, top: y })
      setMenu({ open: true, x, y, context: ctx })
    }

    const onContextMenu = (e: MouseEvent) => {
      if (isIntroRunning()) return
      if (ALLOW_NATIVE_WITH_SHIFT && e.shiftKey) return
      if (isEditableTarget(e.target)) return

      // Right-clicking inside our open menu should not spawn native menu
      if (e.target instanceof Element && e.target.closest('#v6-menu-root')) {
        e.preventDefault()
        return
      }

      const touchTriggered = isTouchContextDevice(lastPointerTypeRef.current)
      if (touchTriggered) {
        // On mobile: block native save-image callout on artworks only, do NOT open Menu Studio
        if (e.target instanceof Element && isArtworkElement(e.target)) {
          e.preventDefault()
        }
        return
      }

      e.preventDefault()
      openAt(e.clientX, e.clientY, e.target)
    }

    // Keyboard accessibility: Shift+F10 or ContextMenu key opens menu on focused element
    const onKeyDownOpen = (e: KeyboardEvent) => {
      if (isIntroRunning()) return
      const isTrigger =
        e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')
      if (!isTrigger) return
      const active = document.activeElement as HTMLElement | null
      if (isEditableTarget(active)) return

      e.preventDefault()
      const rect = active?.getBoundingClientRect()
      const cx = rect ? Math.round(rect.left + Math.min(rect.width * 0.5, 48)) : Math.round(window.innerWidth * 0.5)
      const cy = rect ? Math.round(rect.top + Math.min(rect.height * 0.5, 32)) : Math.round(window.innerHeight * 0.45)
      openAt(cx, cy, active ?? document.body)
    }

    document.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('keydown', onKeyDownOpen)
    return () => {
      document.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('keydown', onKeyDownOpen)
      document.documentElement.classList.remove('v6-menu-open')
    }
  }, [])

  // Keep list position cleanly inside viewport bounds
  useLayoutEffect(() => {
    if (!menu.open) return
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pad = 12
    const vw = window.innerWidth
    const vh = window.innerHeight
    const left = Math.max(pad, Math.min(menu.x, vw - rect.width - pad))
    const top = Math.max(pad, Math.min(menu.y, vh - rect.height - pad))
    setAdjustedPos({ left: Math.round(left), top: Math.round(top) })
  }, [menu.open, menu.x, menu.y, menu.context.kind])

  // Auto-focus first item and wire closing triggers (Esc, outside click, wheel, scroll, resize)
  useEffect(() => {
    if (!menu.open) return

    const focusTimer = window.requestAnimationFrame(() => {
      itemRefs.current[0]?.focus({ preventScroll: true })
    })

    const onOutsidePointerDown = (e: PointerEvent) => {
      if (e.button === 2) return
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        closeMenu()
      }
    }

    const onWheelClose = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      closeMenu()
    }

    const onScrollClose = () => closeMenu()
    const onResizeClose = () => closeMenu()
    const onBlurClose = () => closeMenu()
    const onCloseEvent = () => closeMenu()

    const onKeyNav = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeMenu({ restoreFocus: true })
        return
      }
      const items = itemRefs.current.filter((btn): btn is HTMLButtonElement => Boolean(btn))
      if (!items.length) return
      const curIdx = items.indexOf(document.activeElement as HTMLButtonElement)

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        const next = (curIdx + 1 + items.length) % items.length
        items[next]?.focus({ preventScroll: true })
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        const prev = (curIdx - 1 + items.length) % items.length
        items[prev]?.focus({ preventScroll: true })
      } else if (e.key === 'Home') {
        e.preventDefault()
        items[0]?.focus({ preventScroll: true })
      } else if (e.key === 'End') {
        e.preventDefault()
        items[items.length - 1]?.focus({ preventScroll: true })
      }
    }

    window.addEventListener('pointerdown', onOutsidePointerDown, { capture: true })
    window.addEventListener('wheel', onWheelClose, { passive: false, capture: true })
    window.addEventListener('scroll', onScrollClose, { passive: true, capture: true })
    window.addEventListener('resize', onResizeClose, { passive: true })
    window.addEventListener('blur', onBlurClose)
    window.addEventListener('v6:request-close', onCloseEvent)
    window.addEventListener('keydown', onKeyNav, { capture: true })

    return () => {
      window.cancelAnimationFrame(focusTimer)
      window.removeEventListener('pointerdown', onOutsidePointerDown, { capture: true })
      window.removeEventListener('wheel', onWheelClose, { capture: true })
      window.removeEventListener('scroll', onScrollClose, { capture: true })
      window.removeEventListener('resize', onResizeClose)
      window.removeEventListener('blur', onBlurClose)
      window.removeEventListener('v6:request-close', onCloseEvent)
      window.removeEventListener('keydown', onKeyNav, { capture: true })
    }
  }, [menu.open, closeMenu])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const runAction = async (item: V6MenuItemConfig) => {
    const ctx = menu.context
    closeMenu()

    switch (item.action) {
      case 'whatsapp-order': {
        triggerAnchorNavigation(
          buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.defaultOrder),
          true
        )
        break
      }
      case 'navigate': {
        if (item.target) {
          window.requestAnimationFrame(() => navigateToSection(item.target!))
        }
        break
      }
      case 'copy-email': {
        const ok = await copyTextWithFallback(CONTEXT_MENU_CONFIG.contact.email)
        showToast(
          ok
            ? CONTEXT_MENU_CONFIG.toasts.emailCopied
            : CONTEXT_MENU_CONFIG.toasts.copyFailed
        )
        break
      }
      case 'open-instagram': {
        triggerAnchorNavigation(CONTEXT_MENU_CONFIG.contact.instagramUrl, true)
        break
      }
      case 'artwork-detail': {
        if (ctx.artworkKind === 'hrh-lightbox') {
          showToast(CONTEXT_MENU_CONFIG.toasts.detailAlreadyOpen)
          break
        }
        if (ctx.artworkKind === 'hrh-card' && ctx.artworkNode) {
          ctx.artworkNode.click()
          showToast(CONTEXT_MENU_CONFIG.toasts.detailOpened)
          break
        }
        if (ctx.artworkKind === 'hrh-slice') {
          const cards = Array.from(document.querySelectorAll<HTMLElement>('.hrh-card, .hrh-rm-room'))
          const matched =
            cards.find((c) => {
              const title = c.querySelector('.hrh-cap-title, .hrh-rm-name')?.textContent?.trim().toLowerCase()
              return title && ctx.artworkTitle.toLowerCase().includes(title)
            }) || cards[0]
          if (matched) {
            matched.click()
            showToast(CONTEXT_MENU_CONFIG.toasts.detailOpened)
          }
          break
        }
        if (ctx.artworkKind === 'ea-book' && ctx.artworkNode) {
          const coverBtn = ctx.artworkNode.querySelector<HTMLButtonElement>('.ea-book-cover')
          if (coverBtn && coverBtn.getAttribute('data-open') !== 'true') {
            coverBtn.click()
            showToast(CONTEXT_MENU_CONFIG.toasts.detailOpened)
          } else {
            navigateToSection('#portfolio')
          }
          break
        }
        if (ctx.artworkKind === 'legacy-slide' && ctx.artworkNode) {
          ctx.artworkNode.click()
          showToast(CONTEXT_MENU_CONFIG.toasts.detailOpened)
          break
        }
        break
      }
      case 'artwork-similar': {
        triggerAnchorNavigation(
          buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.similarArtwork(ctx.artworkTitle)),
          true
        )
        break
      }
      case 'artwork-ask': {
        triggerAnchorNavigation(
          buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.askArtwork(ctx.artworkTitle)),
          true
        )
        break
      }
      case 'artwork-next': {
        const lightboxNextBtn = document.querySelector<HTMLButtonElement>(
          '.hrh-lightbox button[aria-label="Karya berikutnya"]'
        )
        if (lightboxNextBtn) {
          lightboxNextBtn.click()
          showToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork)
          break
        }
        if (ctx.artworkKind === 'ea-book') {
          const bookNextBtn = document.querySelector<HTMLButtonElement>(
            'button[aria-label="Layanan berikutnya"]'
          )
          if (bookNextBtn) {
            bookNextBtn.click()
            showToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork)
            break
          }
        }
        if (ctx.artworkKind === 'hrh-card' || ctx.artworkKind === 'hrh-slice') {
          const cards = Array.from(document.querySelectorAll<HTMLElement>('.hrh-card, .hrh-rm-room'))
          if (cards.length > 0) {
            const curIdx = ctx.artworkNode ? cards.indexOf(ctx.artworkNode) : -1
            const nextCard = cards[(curIdx + 1 + cards.length) % cards.length]
            nextCard?.click()
            showToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork)
            break
          }
        }
        if (ctx.artworkKind === 'legacy-slide') {
          const win = window as V6Win
          if (typeof win.move === 'function') {
            win.move(1)
            showToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork)
            break
          }
        }
        const fallbackBookNext = document.querySelector<HTMLButtonElement>(
          'button[aria-label="Layanan berikutnya"]'
        )
        if (fallbackBookNext) {
          fallbackBookNext.click()
          showToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork)
        } else {
          showToast(CONTEXT_MENU_CONFIG.toasts.noNextArtwork)
        }
        break
      }
      case 'mailto-email': {
        triggerAnchorNavigation(`mailto:${CONTEXT_MENU_CONFIG.contact.email}`, false)
        showToast(CONTEXT_MENU_CONFIG.toasts.openingMail)
        break
      }
      case 'link-open': {
        if (!ctx.linkHref) break
        if (ctx.linkHref.startsWith('#')) {
          window.requestAnimationFrame(() => navigateToSection(ctx.linkHref))
        } else {
          triggerAnchorNavigation(ctx.linkHref, ctx.linkExternal)
        }
        break
      }
      case 'link-copy': {
        const toCopy = ctx.linkHref.startsWith('#')
          ? `${window.location.origin}${window.location.pathname}${ctx.linkHref}`
          : ctx.linkHref
        const ok = await copyTextWithFallback(toCopy)
        showToast(
          ok
            ? CONTEXT_MENU_CONFIG.toasts.linkCopied
            : CONTEXT_MENU_CONFIG.toasts.copyFailed
        )
        break
      }
      case 'selection-copy': {
        const ok = await copyTextWithFallback(ctx.selectedText)
        showToast(
          ok
            ? CONTEXT_MENU_CONFIG.toasts.textCopied
            : CONTEXT_MENU_CONFIG.toasts.copyFailed
        )
        break
      }
    }
  }

  const items = CONTEXT_MENU_CONFIG.contexts[menu.context.kind] || CONTEXT_MENU_CONFIG.contexts.blank
  itemRefs.current = itemRefs.current.slice(0, items.length)

  return (
    <>
      {menu.open && (
        <div
          ref={menuRef}
          className="v6-ctx-menu v6-ctx-list"
          role="menu"
          aria-label={`Menu Studio — ${menu.context.contextLabel}`}
          style={{
            left: `${adjustedPos.left}px`,
            top: `${adjustedPos.top}px`,
          }}
        >
          <div className="v6-ctx-header">
            <span className="v6-ctx-dot" aria-hidden="true" />
            <span className="v6-ctx-title">{menu.context.contextLabel}</span>
          </div>

          <div className="v6-ctx-items" role="none">
            {items.map((item, idx) => (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                type="button"
                role="menuitem"
                className={`v6-ctx-item${item.accent === 'red' ? ' is-accent' : ''}`}
                onClick={() => void runAction(item)}
              >
                <span className="v6-ctx-item-icon">{renderActionIcon(item.iconKey)}</span>
                <span className="v6-ctx-item-label">{item.label}</span>
                {item.sublabel && (
                  <span className="v6-ctx-item-sub">{item.sublabel}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {toast && (
        <div className="v6-toast" role="status" aria-live="polite">
          <span className="v6-toast-accent" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </>
  )
}

export default V6ContextMenu
