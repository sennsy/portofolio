import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  FEATURED,
  V2_CONTACT,
  V2_SECTION_LABELS,
  WORKS_CATEGORIES,
  WORKS_DATA,
  type V2FilterId,
  type V2WorkItem,
} from './v2-data';

interface V2WorksSectionProps {
  activeFilter: V2FilterId;
  onFilterChange: (next: V2FilterId) => void;
  onLightboxChange?: (open: boolean) => void;
}

interface LightboxState {
  items: V2WorkItem[];
  index: number;
}

function buildSimilarOrderHref(title: string) {
  const msg = `Halo kak, saya suka karya “${title}”, saya ingin desain serupa.`;
  return `https://wa.me/${V2_CONTACT.whatsappNumber}?text=${encodeURIComponent(msg)}`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function V2WorksSection({
  activeFilter,
  onFilterChange,
  onLightboxChange,
}: V2WorksSectionProps) {
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lightboxPanelRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onLightboxChange?.(Boolean(lightbox));
  }, [lightbox, onLightboxChange]);

  const filteredWorks = useMemo(() => {
    if (activeFilter === 'Semua') return WORKS_DATA;
    return WORKS_DATA.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  const handleSelectFilter = useCallback(
    (next: V2FilterId) => {
      if (next === activeFilter) return;

      if (!prefersReducedMotion()) {
        const snapshot = new Map<string, DOMRect>();
        cardRefs.current.forEach((el, id) => {
          snapshot.set(id, el.getBoundingClientRect());
        });
        prevRectsRef.current = snapshot;
      } else {
        prevRectsRef.current = new Map();
      }

      onFilterChange(next);
    },
    [activeFilter, onFilterChange]
  );

  // FLIP animation when switching category filters
  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0 || prefersReducedMotion()) return;

    prevRectsRef.current = new Map();

    cardRefs.current.forEach((el, id) => {
      const nextRect = el.getBoundingClientRect();
      const prevRect = prevRects.get(id);

      if (typeof el.animate !== 'function') return;

      if (prevRect) {
        const dx = prevRect.left - nextRect.left;
        const dy = prevRect.top - nextRect.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
        }
      } else {
        el.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 12px, 0) scale(0.97)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    });
  }, [activeFilter]);

  const openLightbox = useCallback((items: V2WorkItem[], index: number, trigger?: HTMLElement | null) => {
    lastFocusedRef.current = trigger ?? (document.activeElement as HTMLElement | null);
    setLightbox({ items, index });
  }, []);

  const closeLightbox = useCallback(() => {
    setLightbox(null);
    requestAnimationFrame(() => {
      lastFocusedRef.current?.focus();
    });
  }, []);

  const stepLightbox = useCallback((delta: number) => {
    setLightbox((current) => {
      if (!current) return null;
      const len = current.items.length;
      const nextIndex = (current.index + delta + len) % len;
      return { ...current, index: nextIndex };
    });
  }, []);

  useEffect(() => {
    if (!lightbox) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'Tab' && lightboxPanelRef.current) {
        const focusables = Array.from(
          lightboxPanelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightbox, closeLightbox, stepLightbox]);

  const activeItem = lightbox ? lightbox.items[lightbox.index] : null;

  return (
    <div id="karya" className="v2-works-anchor">
      {/* // 01 · KARYA UNGGULAN */}
      <section className="v2-section v2-reveal" aria-labelledby="v2-featured-heading">
        <div className="v2-shell">
          <div className="v2-section-head">
            <span className="v2-section-label">{V2_SECTION_LABELS.featured}</span>
            <h2 id="v2-featured-heading" className="v2-section-title">
              Karya Pilihan
            </h2>
          </div>

          <div className="v2-featured-grid">
            {FEATURED.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="v2-work-card v2-featured-card"
                onClick={(e) => openLightbox(FEATURED, idx, e.currentTarget)}
                aria-label={`Lihat detail ${item.title}`}
              >
                <div className="v2-work-media">
                  {item.videoSrc ? (
                    <video
                      src={item.videoSrc}
                      poster={item.src}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="v2-work-img"
                      aria-label={`${item.title} — ${item.category}`}
                    />
                  ) : (
                    <img
                      src={item.src}
                      alt={`${item.title} — ${item.category}`}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="v2-work-img"
                    />
                  )}
                  <span className="v2-work-open-badge" aria-hidden="true">
                    <ArrowUpRight size={14} strokeWidth={2.2} />
                  </span>
                </div>
                <div className="v2-work-meta">
                  <span className="v2-work-index">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="v2-work-text">
                    <span className="v2-work-title">{item.title}</span>
                    <span className="v2-work-tag">{item.category}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* // 02 · SEMUA KARYA */}
      <section id="semua-karya" className="v2-section v2-reveal" aria-labelledby="v2-all-works-heading">
        <div className="v2-shell">
          <div className="v2-section-head v2-section-head-split">
            <div>
              <span className="v2-section-label">{V2_SECTION_LABELS.allWorks}</span>
              <h2 id="v2-all-works-heading" className="v2-section-title">
                Arsip Desain
              </h2>
            </div>

            <div
              className="v2-filter-bar"
              role="tablist"
              aria-label="Filter kategori karya"
            >
              {WORKS_CATEGORIES.map((cat) => {
                const isActive = activeFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`v2-filter-tab${isActive ? ' is-active' : ''}`}
                    onClick={() => handleSelectFilter(cat.id)}
                  >
                    <span>{cat.label}</span>
                    <span className="v2-filter-count">{cat.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="v2-gallery-grid"
            role="tabpanel"
            aria-label={`Karya kategori ${activeFilter}`}
          >
            {filteredWorks.map((item, idx) => (
              <button
                key={item.id}
                ref={(node) => {
                  if (node) {
                    cardRefs.current.set(item.id, node);
                  } else {
                    cardRefs.current.delete(item.id);
                  }
                }}
                type="button"
                className="v2-work-card v2-gallery-card"
                onClick={(e) => openLightbox(filteredWorks, idx, e.currentTarget)}
                aria-label={`Buka pratinjau ${item.title}`}
              >
                <div className="v2-work-media">
                  {item.videoSrc ? (
                    <video
                      src={item.videoSrc}
                      poster={item.src}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="v2-work-img"
                      aria-label={`${item.title} — ${item.category}`}
                    />
                  ) : (
                    <img
                      src={item.src}
                      alt={`${item.title} — ${item.category}`}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onContextMenu={(e) => e.preventDefault()}
                      className="v2-work-img"
                    />
                  )}
                  <span className="v2-work-open-badge" aria-hidden="true">
                    <ArrowUpRight size={14} strokeWidth={2.2} />
                  </span>
                </div>
                <div className="v2-work-meta">
                  <div className="v2-work-text">
                    <span className="v2-work-title">{item.title}</span>
                    <span className="v2-work-tag">{item.tag}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightbox && activeItem && (
        <div
          className="v2-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail karya ${activeItem.title}`}
          onClick={closeLightbox}
        >
          <div
            ref={lightboxPanelRef}
            className="v2-lightbox-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="v2-lightbox-top">
              <div className="v2-lightbox-info">
                <span className="v2-lightbox-count">
                  {String(lightbox.index + 1).padStart(2, '0')} /{' '}
                  {String(lightbox.items.length).padStart(2, '0')}
                </span>
                <span className="v2-lightbox-sep" aria-hidden="true">·</span>
                <span className="v2-lightbox-cat">{activeItem.category}</span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                className="v2-lightbox-close"
                onClick={closeLightbox}
                aria-label="Tutup pratinjau"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div className="v2-lightbox-stage">
              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  className="v2-lightbox-nav v2-lightbox-prev"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Karya sebelumnya"
                >
                  <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
                </button>
              )}

              {activeItem.videoSrc ? (
                <video
                  src={activeItem.videoSrc}
                  poster={activeItem.src}
                  controls
                  autoPlay
                  playsInline
                  className="v2-lightbox-img"
                />
              ) : (
                <img
                  src={activeItem.src}
                  alt={`${activeItem.title} — ${activeItem.category}`}
                  width={activeItem.width}
                  height={activeItem.height}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="v2-lightbox-img"
                />
              )}

              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  className="v2-lightbox-nav v2-lightbox-next"
                  onClick={() => stepLightbox(1)}
                  aria-label="Karya berikutnya"
                >
                  <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="v2-lightbox-bottom">
              <div>
                <h3 className="v2-lightbox-title">{activeItem.title}</h3>
                <p className="v2-lightbox-dims">
                  {activeItem.description || `${activeItem.width} × ${activeItem.height} PX · ${activeItem.tag}`}
                </p>
              </div>
              <a
                href={buildSimilarOrderHref(activeItem.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-btn v2-btn-primary"
              >
                <span>Pesan Desain Serupa</span>
                <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
