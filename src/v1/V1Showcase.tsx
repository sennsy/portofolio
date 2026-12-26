import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { X } from 'lucide-react';
import {
  CATEGORY_CARDS,
  FEATURED_WORKS,
  type V1WorkItem,
} from './v1-config';

gsap.registerPlugin(ScrollTrigger);

/**
 * 3. KARYA PILIHAN — 3D Card Zoom (zentry.com)
 * Desktop: pinned ~250vh stage where 4 cards tilt in 3D space, zoom up to
 * near-fullscreen, and crossfade cleanly into the next card. Clicking opens a
 * detail modal. Mobile: shorter vertical stack with gentle scroll zoom and no 3D tilt.
 */
export function V1CardZoomSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedWork, setSelectedWork] = useState<V1WorkItem | null>(null);

  // Accessible modal lifecycle: Escape close, focus close btn, lock scroll/Lenis, restore focus
  useEffect(() => {
    if (!selectedWork) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const lenis = (window as unknown as { __v1Lenis?: { stop?: () => void; start?: () => void } }).__v1Lenis;
    lenis?.stop?.();
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedWork(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      lenis?.start?.();
      lastTriggerRef.current?.focus?.();
    };
  }, [selectedWork]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const isDesktop = window.matchMedia('(min-width: 769px) and (pointer: fine)').matches;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.v1-zoom-card');
      if (!cards.length) return;

      if (isDesktop) {
        // Initialize cards: first visible & slightly tilted, others queued behind
        cards.forEach((card, i) => {
          gsap.set(card, {
            zIndex: cards.length - i,
            opacity: i === 0 ? 1 : 0,
            scale: i === 0 ? 0.68 : 0.62,
            rotateX: i === 0 ? 18 : 24,
            rotateY: i % 2 === 0 ? -14 : 14,
            y: i === 0 ? 36 : 70,
          });
        });

        const total = cards.length;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: 'top top',
            end: '+=250%',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.55,
            onUpdate: (self) => {
              const idx = Math.min(total - 1, Math.floor(self.progress * total));
              setActiveIdx((prev) => (prev === idx ? prev : idx));
            },
          },
        });

        const seg = 1 / total;
        cards.forEach((card, i) => {
          const start = i * seg;
          const enterDur = seg * 0.42;
          const holdEnd = start + seg * 0.72;
          const exitDur = seg * 0.28;

          // Zoom flat toward near-fullscreen
          tl.to(
            card,
            {
              opacity: 1,
              scale: 1,
              rotateX: 0,
              rotateY: 0,
              y: 0,
              ease: 'power2.out',
              duration: enterDur,
            },
            start
          );

          // Hold then crossfade cleanly into next card (keep last card visible)
          if (i < total - 1) {
            tl.to(
              card,
              {
                opacity: 0,
                scale: 1.09,
                y: -36,
                ease: 'power2.in',
                duration: exitDur,
              },
              holdEnd
            );
          }
        });
      } else {
        // Mobile: shorter natural scroll zoom with zero 3D tilt
        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { scale: 0.9, opacity: 0.72 },
            {
              scale: 1,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                end: 'center 52%',
                scrub: 0.4,
              },
            }
          );
        });
      }
    }, section);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  const displayCount = `${String(activeIdx + 1).padStart(2, '0')} / ${String(
    FEATURED_WORKS.length
  ).padStart(2, '0')}`;

  return (
    <section
      ref={sectionRef}
      id="portfolio"
      className="v1-zoom-section"
      aria-labelledby="v1-zoom-heading"
    >
      <div ref={stageRef} className="v1-zoom-stage">
        <div className="v1-zoom-header">
          <h2 id="v1-zoom-heading" className="v1-zoom-title">
            Karya Pilihan
          </h2>
          <span className="v1-zoom-counter" aria-live="polite">
            {displayCount}
          </span>
        </div>

        <div className="v1-zoom-deck">
          {FEATURED_WORKS.map((work, i) => (
            <button
              key={work.id}
              type="button"
              className="v1-zoom-card"
              onClick={(e) => {
                lastTriggerRef.current = e.currentTarget;
                setSelectedWork(work);
              }}
              aria-label={`Lihat detail karya ${work.title}`}
            >
              <img
                src={work.src}
                alt={work.alt}
                width={work.width}
                height={work.height}
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className="v1-zoom-card-img"
                style={{ objectPosition: work.objectPosition }}
              />
              <div className="v1-zoom-card-scrim" aria-hidden="true" />
              <div className="v1-zoom-card-meta">
                <div>
                  <span className="v1-zoom-card-cat">{work.category}</span>
                  <h3 className="v1-zoom-card-title">{work.title}</h3>
                </div>
                <span className="v1-zoom-card-hint">Lihat Detail</span>
              </div>
            </button>
          ))}
        </div>

        <div className="v1-zoom-dots" aria-hidden="true">
          {FEATURED_WORKS.map((work, i) => (
            <span
              key={work.id}
              className={`v1-zoom-dot${i === activeIdx ? ' is-active' : ''}`}
            />
          ))}
        </div>
      </div>

      {selectedWork && (
        <div
          className="v1-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby="v1-lightbox-title"
          onClick={() => setSelectedWork(null)}
        >
          <div
            className="v1-lightbox-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              className="v1-lightbox-close"
              onClick={() => setSelectedWork(null)}
              aria-label="Tutup detail karya"
            >
              <X size={18} strokeWidth={2} />
            </button>
            <img
              src={selectedWork.src}
              alt={selectedWork.alt}
              width={selectedWork.width}
              height={selectedWork.height}
              className="v1-lightbox-img"
              style={{ objectPosition: selectedWork.objectPosition }}
            />
            <div className="v1-lightbox-body">
              <span className="v1-lightbox-cat">{selectedWork.category}</span>
              <h3 id="v1-lightbox-title" className="v1-lightbox-title">
                {selectedWork.title}
              </h3>
              <p className="v1-lightbox-desc">{selectedWork.description}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * 4. KATEGORI — Card Arc Carousel (osmo.supply)
 * Desktop: 6 cards arranged in a curved parabolic arc that rotates smoothly
 * with scroll scrub; the centered card scales up and brightens.
 * Mobile: native horizontal swipe carousel with gentle alternating arc tilt.
 */
export function V1CategoryArcSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const isDesktop = window.matchMedia('(min-width: 769px) and (pointer: fine)').matches;
    if (!isDesktop) return;

    const cards = Array.from(section.querySelectorAll<HTMLElement>('.v1-arc-card'));
    if (!cards.length) return;

    const applyArc = (progress: number) => {
      const count = cards.length;
      const spreadX = Math.min(255, window.innerWidth * 0.21);
      const centerPos = progress * (count - 1);
      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;

      cards.forEach((card, i) => {
        const offset = i - centerPos;
        const abs = Math.abs(offset);
        if (abs < closestDist) {
          closestDist = abs;
          closestIdx = i;
        }

        const x = offset * spreadX;
        const y = abs * abs * 28;
        const rot = offset * 8.5;
        const scale = Math.max(0.76, 1.08 - abs * 0.14);
        const opacity = Math.max(0.28, 1 - abs * 0.3);

        gsap.set(card, {
          x,
          y,
          rotation: rot,
          scale,
          opacity,
          zIndex: Math.round(100 - abs * 10),
        });
      });

      cards.forEach((card, i) => {
        card.classList.toggle('is-center', i === closestIdx);
      });
    };

    applyArc(0.5);

    const state = { p: 0.05 };
    const onResize = () => applyArc(state.p);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        state,
        { p: 0.05 },
        {
          p: 0.95,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            start: 'top 14%',
            end: '+=120%',
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.55,
            onUpdate: () => applyArc(state.p),
          },
        }
      );
    }, section);

    window.addEventListener('resize', onResize, { passive: true });
    ScrollTrigger.refresh();
    return () => {
      window.removeEventListener('resize', onResize);
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="v1-kategori"
      className="v1-arc-section"
      aria-labelledby="v1-arc-heading"
    >
      <div ref={stageRef} className="v1-arc-stage">
        <div className="v1-arc-header">
          <div>
            <span className="v1-section-eyebrow">Kategori</span>
            <h2 id="v1-arc-heading" className="v1-arc-title">
              Arsip &amp; Disiplin
            </h2>
          </div>
          <p className="v1-arc-sub">01 — 06 Ruang Karya</p>
        </div>

        <div
          className="v1-arc-viewport"
          role="list"
          aria-label="Kategori karya Immszkyy"
        >
          {CATEGORY_CARDS.map((item) => (
            <article key={item.id} className="v1-arc-card" role="listitem">
              <img
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: item.objectPosition }}
              />
              <div className="v1-arc-card-scrim" aria-hidden="true" />
              <div className="v1-arc-card-meta">
                <h3 className="v1-arc-card-label">{item.label}</h3>
                <p className="v1-arc-card-caption">{item.caption}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
