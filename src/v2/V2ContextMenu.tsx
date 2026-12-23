import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import {
  ALLOW_NATIVE_WITH_SHIFT,
  CONTEXT_MENU_CONFIG,
  buildWhatsAppUrl,
  type V6ContextKind,
  type V6IconKey,
  type V6MenuItemConfig,
} from '../../components/ui/v6-context-menu-config';

interface V2ContextMenuProps {
  onNavigate: (href: string) => void;
  onToast: (message: string) => void;
}

interface DetectedContext {
  kind: V6ContextKind;
  contextLabel: string;
  artworkTitle: string;
  artworkNode: HTMLElement | null;
  isLightbox: boolean;
  linkHref: string;
  linkExternal: boolean;
  selectedText: string;
}

interface MenuState {
  open: boolean;
  x: number;
  y: number;
  context: DetectedContext;
}

function isEditableTarget(node: EventTarget | null): boolean {
  if (!(node instanceof Element)) return false;
  if (
    node.closest(
      'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'
    )
  ) {
    return true;
  }
  return node instanceof HTMLElement && node.isContentEditable;
}

function detectV2Context(target: EventTarget | null): DetectedContext {
  const el = target instanceof Element ? target : document.body;

  const lightboxImg = el.closest('.v2-lightbox-img') as HTMLImageElement | null;
  if (lightboxImg) {
    const title =
      document.querySelector<HTMLElement>('.v2-lightbox-title')?.textContent?.trim() ||
      lightboxImg.alt.trim() ||
      'karya ini';
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: lightboxImg,
      isLightbox: true,
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    };
  }

  const workCard = el.closest('.v2-work-card') as HTMLElement | null;
  if (workCard) {
    const title =
      workCard.querySelector<HTMLElement>('.v2-work-title')?.textContent?.trim() ||
      workCard.querySelector<HTMLImageElement>('img')?.alt?.trim() ||
      'karya ini';
    return {
      kind: 'artwork',
      contextLabel: `KARYA · ${title}`,
      artworkTitle: title,
      artworkNode: workCard,
      isLightbox: false,
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    };
  }

  const anchor = el.closest('a[href]') as HTMLAnchorElement | null;
  if (anchor) {
    const rawHref = anchor.getAttribute('href') || '';
    const resolvedHref = rawHref.startsWith('#') ? rawHref : anchor.href || rawHref;
    const isExternal =
      Boolean(resolvedHref) &&
      !rawHref.startsWith('#') &&
      !rawHref.startsWith('mailto:') &&
      !rawHref.startsWith('tel:');
    const textHint =
      anchor.getAttribute('aria-label')?.trim() ||
      anchor.textContent?.replace(/\s+/g, ' ').trim() ||
      'Tautan';
    return {
      kind: 'link',
      contextLabel: `TAUTAN · ${textHint.slice(0, 22)}`,
      artworkTitle: 'karya ini',
      artworkNode: null,
      isLightbox: false,
      linkHref: resolvedHref,
      linkExternal: isExternal,
      selectedText: '',
    };
  }

  const sel = window.getSelection()?.toString().trim() ?? '';
  if (sel.length > 0) {
    const preview = sel.length > 18 ? `${sel.slice(0, 18)}…` : sel;
    return {
      kind: 'selection',
      contextLabel: `TEKS · “${preview}”`,
      artworkTitle: 'karya ini',
      artworkNode: null,
      isLightbox: false,
      linkHref: '',
      linkExternal: false,
      selectedText: sel,
    };
  }

  return {
    kind: 'blank',
    contextLabel: CONTEXT_MENU_CONFIG.studioTitle,
    artworkTitle: 'karya ini',
    artworkNode: null,
    isLightbox: false,
    linkHref: '',
    linkExternal: false,
    selectedText: '',
  };
}

async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function triggerLink(href: string, external: boolean) {
  const a = document.createElement('a');
  a.href = href;
  if (external) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.position = 'fixed';
  a.style.left = '-9999px';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function renderIcon(iconKey: V6IconKey) {
  const props = { size: 14, strokeWidth: 1.9, 'aria-hidden': true as const };
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'user':
      return <User {...props} />;
    case 'mail':
      return <Mail {...props} />;
    case 'copy':
      return <Copy {...props} />;
    case 'instagram':
      return (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'eye':
      return <Eye {...props} />;
    case 'palette':
      return <Palette {...props} />;
    case 'message':
      return <MessageCircle {...props} />;
    case 'next':
      return <SkipForward {...props} />;
    case 'external':
      return <ExternalLink {...props} />;
    case 'link':
      return <Link2 {...props} />;
  }
}

export function V2ContextMenu({ onNavigate, onToast }: V2ContextMenuProps) {
  const [desktopEnabled, setDesktopEnabled] = useState(false);
  const [menu, setMenu] = useState<MenuState>({
    open: false,
    x: 0,
    y: 0,
    context: {
      kind: 'blank',
      contextLabel: CONTEXT_MENU_CONFIG.studioTitle,
      artworkTitle: 'karya ini',
      artworkNode: null,
      isLightbox: false,
      linkHref: '',
      linkExternal: false,
      selectedText: '',
    },
  });
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
    const sync = () => setDesktopEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
    if (restoreFocus && lastFocusRef.current) {
      const target = lastFocusRef.current;
      lastFocusRef.current = null;
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    } else {
      lastFocusRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!desktopEnabled) {
      closeMenu();
      return;
    }

    const openAt = (x: number, y: number, target: EventTarget | null) => {
      lastFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const context = detectV2Context(target);
      setPos({ left: x, top: y });
      setMenu({ open: true, x, y, context });
    };

    const onContextMenu = (e: MouseEvent) => {
      if (ALLOW_NATIVE_WITH_SHIFT && e.shiftKey) return;
      if (isEditableTarget(e.target)) return;
      if (e.target instanceof Element && e.target.closest('.v2-ctx-menu')) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      openAt(e.clientX, e.clientY, e.target);
    };

    const onKeyOpen = (e: KeyboardEvent) => {
      const isTrigger = e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10');
      if (!isTrigger) return;
      const active = document.activeElement as HTMLElement | null;
      if (isEditableTarget(active)) return;
      e.preventDefault();
      const rect = active?.getBoundingClientRect();
      const cx = rect ? Math.round(rect.left + Math.min(rect.width * 0.5, 48)) : Math.round(window.innerWidth * 0.5);
      const cy = rect ? Math.round(rect.top + Math.min(rect.height * 0.5, 32)) : Math.round(window.innerHeight * 0.45);
      openAt(cx, cy, active ?? document.body);
    };

    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyOpen);
    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyOpen);
    };
  }, [desktopEnabled, closeMenu]);

  useLayoutEffect(() => {
    if (!menu.open || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 12;
    const left = Math.max(pad, Math.min(menu.x, window.innerWidth - rect.width - pad));
    const top = Math.max(pad, Math.min(menu.y, window.innerHeight - rect.height - pad));
    setPos({ left: Math.round(left), top: Math.round(top) });
    menuRef.current.style.left = `${Math.round(left)}px`;
    menuRef.current.style.top = `${Math.round(top)}px`;
  }, [menu.open, menu.x, menu.y, menu.context.kind]);

  useEffect(() => {
    if (!menu.open) return;

    const focusTimer = requestAnimationFrame(() => {
      itemRefs.current[0]?.focus({ preventScroll: true });
    });

    const onOutside = (e: PointerEvent) => {
      if (e.button === 2) return;
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        closeMenu();
      }
    };
    const onClose = () => closeMenu();
    const onWheel = () => closeMenu();

    const onKeyNav = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
        return;
      }
      const list = itemRefs.current.filter((btn): btn is HTMLButtonElement => Boolean(btn));
      if (!list.length) return;
      const idx = list.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        list[(idx + 1 + list.length) % list.length]?.focus({ preventScroll: true });
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        list[(idx - 1 + list.length) % list.length]?.focus({ preventScroll: true });
      } else if (e.key === 'Home') {
        e.preventDefault();
        list[0]?.focus({ preventScroll: true });
      } else if (e.key === 'End') {
        e.preventDefault();
        list[list.length - 1]?.focus({ preventScroll: true });
      }
    };

    window.addEventListener('pointerdown', onOutside, { capture: true });
    window.addEventListener('wheel', onWheel, { passive: true, capture: true });
    window.addEventListener('scroll', onClose, { passive: true, capture: true });
    window.addEventListener('resize', onClose, { passive: true });
    window.addEventListener('blur', onClose);
    window.addEventListener('keydown', onKeyNav, { capture: true });

    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('pointerdown', onOutside, { capture: true });
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('scroll', onClose, { capture: true });
      window.removeEventListener('resize', onClose);
      window.removeEventListener('blur', onClose);
      window.removeEventListener('keydown', onKeyNav, { capture: true });
    };
  }, [menu.open, closeMenu]);

  const mapV2Target = (target: string) => {
    if (target === '#portfolio') return '#karya';
    return target;
  };

  const runAction = async (item: V6MenuItemConfig) => {
    const ctx = menu.context;
    closeMenu();

    switch (item.action) {
      case 'whatsapp-order':
        triggerLink(buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.defaultOrder), true);
        break;
      case 'navigate':
        if (item.target) {
          onNavigate(mapV2Target(item.target));
        }
        break;
      case 'copy-email': {
        const ok = await copyText(CONTEXT_MENU_CONFIG.contact.email);
        onToast(ok ? CONTEXT_MENU_CONFIG.toasts.emailCopied : CONTEXT_MENU_CONFIG.toasts.copyFailed);
        break;
      }
      case 'open-instagram':
        triggerLink(CONTEXT_MENU_CONFIG.contact.instagramUrl, true);
        break;
      case 'artwork-detail':
        if (ctx.isLightbox) {
          onToast(CONTEXT_MENU_CONFIG.toasts.detailAlreadyOpen);
        } else if (ctx.artworkNode) {
          ctx.artworkNode.click();
          onToast(CONTEXT_MENU_CONFIG.toasts.detailOpened);
        }
        break;
      case 'artwork-similar':
        triggerLink(buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.similarArtwork(ctx.artworkTitle)), true);
        break;
      case 'artwork-ask':
        triggerLink(buildWhatsAppUrl(CONTEXT_MENU_CONFIG.messages.askArtwork(ctx.artworkTitle)), true);
        break;
      case 'artwork-next': {
        const nextBtn = document.querySelector<HTMLButtonElement>('.v2-lightbox-next');
        if (nextBtn) {
          nextBtn.click();
          onToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork);
        } else if (ctx.artworkNode) {
          const cards = Array.from(document.querySelectorAll<HTMLElement>('.v2-gallery-card'));
          const curIdx = cards.indexOf(ctx.artworkNode);
          const nextCard = cards[(curIdx + 1 + cards.length) % cards.length];
          if (nextCard) {
            nextCard.click();
            onToast(CONTEXT_MENU_CONFIG.toasts.nextArtwork);
          } else {
            onToast(CONTEXT_MENU_CONFIG.toasts.noNextArtwork);
          }
        } else {
          onToast(CONTEXT_MENU_CONFIG.toasts.noNextArtwork);
        }
        break;
      }
      case 'mailto-email':
        triggerLink(`mailto:${CONTEXT_MENU_CONFIG.contact.email}`, false);
        onToast(CONTEXT_MENU_CONFIG.toasts.openingMail);
        break;
      case 'link-open':
        if (!ctx.linkHref) break;
        if (ctx.linkHref.startsWith('#')) {
          onNavigate(ctx.linkHref);
        } else {
          triggerLink(ctx.linkHref, ctx.linkExternal);
        }
        break;
      case 'link-copy': {
        const toCopy = ctx.linkHref.startsWith('#')
          ? `${window.location.origin}${window.location.pathname}${ctx.linkHref}`
          : ctx.linkHref;
        const ok = await copyText(toCopy);
        onToast(ok ? CONTEXT_MENU_CONFIG.toasts.linkCopied : CONTEXT_MENU_CONFIG.toasts.copyFailed);
        break;
      }
      case 'selection-copy': {
        const ok = await copyText(ctx.selectedText);
        onToast(ok ? CONTEXT_MENU_CONFIG.toasts.textCopied : CONTEXT_MENU_CONFIG.toasts.copyFailed);
        break;
      }
    }
  };

  if (!desktopEnabled || !menu.open) return null;

  const items = CONTEXT_MENU_CONFIG.contexts[menu.context.kind] || CONTEXT_MENU_CONFIG.contexts.blank;
  itemRefs.current = itemRefs.current.slice(0, items.length);

  return (
    <div
      ref={menuRef}
      className="v2-ctx-menu"
      role="menu"
      aria-label={`Menu Studio — ${menu.context.contextLabel}`}
      data-pos={`${pos.left},${pos.top}`}
    >
      <div className="v2-ctx-header">
        <span className="v2-ctx-dot" aria-hidden="true" />
        <span className="v2-ctx-title">{menu.context.contextLabel}</span>
      </div>

      <div className="v2-ctx-items" role="none">
        {items.map((item, idx) => (
          <button
            key={item.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role="menuitem"
            className={`v2-ctx-item${item.accent === 'red' ? ' is-primary' : ''}`}
            onClick={() => void runAction(item)}
          >
            <span className="v2-ctx-icon">{renderIcon(item.iconKey)}</span>
            <span className="v2-ctx-label">{item.label}</span>
            {item.sublabel && <span className="v2-ctx-sub">{item.sublabel}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
