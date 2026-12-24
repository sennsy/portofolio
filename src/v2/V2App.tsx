import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  Check,
  Home,
  Mail,
  User,
} from 'lucide-react';
import {
  FEATURED,
  HERO_CATEGORY_CARDS,
  STATUS_TEXT,
  V2_ASSETS,
  V2_BRAND,
  V2_CONTACT,
  V2_NAV_ITEMS,
  type V2FilterId,
} from './v2-data';
import { V2WorksSection } from './V2WorksSection';
import { V2AboutContact } from './V2AboutContact';
import { V2FloatingCursors } from './V2FloatingCursors';
import { V2ContextMenu } from './V2ContextMenu';
import { V2IntroCanvas, shouldPlayV2Intro } from './V2IntroCanvas';

gsap.registerPlugin(ScrollTrigger);

const MOBILE_NAV_ICONS = {
  home: Home,
  karya: Briefcase,
  tentang: User,
  kontak: Mail,
} as const;

type NavId = (typeof V2_NAV_ITEMS)[number]['id'];

function copyTextFallback(text: string): boolean {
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

export function V2App() {
  const [activeFilter, setActiveFilter] = useState<V2FilterId>('Semua');
  const [activeNav, setActiveNav] = useState<NavId>('home');
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [introActive, setIntroActive] = useState<boolean>(() => shouldPlayV2Intro());
  const [navScrolled, setNavScrolled] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const introOpenRef = useRef(introActive);
  const lightboxOpenRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const syncLenisLock = useCallback(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (introOpenRef.current || lightboxOpenRef.current) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const scrollToHref = useCallback((href: string) => {
    const lenis = lenisRef.current;
    if (href === '#top' || href === '#') {
      if (lenis) {
        lenis.scrollTo(0, { duration: 0.9 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const cleanId = href.replace(/^#/, '');
    const target = document.getElementById(cleanId);
    if (!target) return;

    const offset = window.innerWidth >= 768 ? -76 : -56;
    if (lenis) {
      lenis.scrollTo(target, { offset, duration: 0.9 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!href.startsWith('#')) return;
      e.preventDefault();
      scrollToHref(href);
    },
    [scrollToHref]
  );

  const handleCopyEmail = useCallback(async () => {
    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(V2_CONTACT.email);
        success = true;
      } catch {
        success = copyTextFallback(V2_CONTACT.email);
      }
    } else {
      success = copyTextFallback(V2_CONTACT.email);
    }

    if (success) {
      setCopied(true);
      showToast('Email disalin');
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2400);
    } else {
      showToast('Gagal menyalin email');
    }
  }, [showToast]);

  const handleCategoryJump = useCallback(
    (filter: V2FilterId) => {
      setActiveFilter(filter);
      requestAnimationFrame(() => {
        scrollToHref('#semua-karya');
      });
    },
    [scrollToHref]
  );

  const handleLightboxChange = useCallback(
    (open: boolean) => {
      lightboxOpenRef.current = open;
      syncLenisLock();
    },
    [syncLenisLock]
  );

  const handleIntroChange = useCallback(
    (active: boolean) => {
      introOpenRef.current = active;
      setIntroActive(active);
      syncLenisLock();
    },
    [syncLenisLock]
  );

  const scrollToTop = useCallback(() => {
    scrollToHref('#top');
  }, [scrollToHref]);

  // Desktop-only Lenis smooth scroll (NO snap) + subtle GSAP ScrollTrigger parallax
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqDesktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mqDesktop.matches || mqReduce.matches) return;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const rafCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.to('.v2-wordmark', {
        y: 64,
        x: -28,
        ease: 'none',
        scrollTrigger: {
          trigger: '.v2-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });

      gsap.to('.v2-portrait-frame', {
        y: -26,
        ease: 'none',
        scrollTrigger: {
          trigger: '.v2-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });

      // Onda-inspired fanned showcase deck scroll choreography
      const deckCards = gsap.utils.toArray<HTMLElement>('.v2-deck-card');
      if (deckCards.length) {
        const restingRot = [-8, -2.6, 3.2, 8.6];
        const restingY = [26, 0, 14, 34];
        const endRot = [-1.5, 0.8, -0.8, 1.5];

        deckCards.forEach((card, i) => {
          gsap.fromTo(
            card,
            {
              rotate: restingRot[i % restingRot.length],
              y: restingY[i % restingY.length],
            },
            {
              rotate: endRot[i % endRot.length],
              y: -12 + (i % 2) * 14,
              ease: 'none',
              scrollTrigger: {
                trigger: '.v2-deck-section',
                start: 'top 92%',
                end: 'bottom 25%',
                scrub: 0.7,
              },
            }
          );
        });
      }

      gsap.fromTo(
        '.v2-statement-line',
        { opacity: 0.32, y: 24 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.v2-statement-section',
            start: 'top 86%',
            end: 'top 42%',
            scrub: 0.5,
          },
        }
      );
    }, rootRef);

    syncLenisLock();

    return () => {
      ctx.revert();
      gsap.ticker.remove(rafCallback);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [syncLenisLock]);

  // Refresh ScrollTrigger when filter changes page height on desktop
  useEffect(() => {
    if (!lenisRef.current) return;
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 380);
    return () => window.clearTimeout(timer);
  }, [activeFilter]);

  // Lightweight section reveal observer (works identically with native scroll or Lenis)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.v2-reveal'));
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.01 }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setNavScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const targets: { id: NavId; el: HTMLElement | null }[] = [
      { id: 'home', el: document.querySelector<HTMLElement>('.v2-hero') },
      { id: 'karya', el: document.getElementById('karya') },
      { id: 'tentang', el: document.getElementById('tentang') },
      { id: 'kontak', el: document.getElementById('kontak') },
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length === 0) return;

        const match = targets.find((t) => t.el === visible[0].target);
        if (match) setActiveNav(match.id);
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    targets.forEach((t) => {
      if (t.el) observer.observe(t.el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div id="top" ref={rootRef} className="v2-root">
      <a href="#v2-main" className="v2-skip-link">
        Lewati ke konten utama
      </a>

      <div className="v2-canvas-grid" aria-hidden="true" />
      <div className="v2-grain" aria-hidden="true" />
      <V2FloatingCursors introActive={introActive} filterKey={activeFilter} />
      <V2IntroCanvas onIntroChange={handleIntroChange} />

      {/* Desktop Onda x Framer Slim Full-Width Header */}
      <nav
        className={`v2-nav-desktop${navScrolled ? ' is-scrolled' : ''}`}
        aria-label="Navigasi utama"
      >
        <div className="v2-nav-inner">
          <a
            href="#top"
            className="v2-nav-brand"
            onClick={(e) => handleNavClick(e, '#top')}
          >
            <img
              src={V2_ASSETS.logoNavbar}
              alt="Logo Immszkyy"
              width={28}
              height={28}
              className="v2-nav-logo"
            />
            <span className="v2-nav-brand-text">
              {V2_BRAND.name}
              <span className="v2-brand-dot" aria-hidden="true">.</span>
            </span>
          </a>

          <ul className="v2-nav-links">
            {V2_NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={`v2-nav-link${activeNav === item.id ? ' is-active' : ''}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <a
            href={V2_CONTACT.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="v2-nav-cta"
          >
            <span className="v2-cta-dot" aria-hidden="true" />
            <span>Order Desain</span>
          </a>
        </div>
      </nav>

      {/* Mobile Slim Top Header */}
      <header className="v2-mobile-topbar">
        <a
          href="#top"
          className="v2-nav-brand"
          onClick={(e) => handleNavClick(e, '#top')}
        >
          <img
            src={V2_ASSETS.logoNavbar}
            alt="Logo Immszkyy"
            width={28}
            height={28}
            className="v2-nav-logo"
          />
          <span className="v2-nav-brand-text">{V2_BRAND.name}</span>
        </a>
        <a
          href={V2_CONTACT.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="v2-nav-cta"
        >
          <span>Order Now</span>
          <ArrowUpRight size={13} strokeWidth={2.2} aria-hidden="true" />
        </a>
      </header>

      <main id="v2-main">
        {/* Onda x Framer Editorial Hero */}
        <section className="v2-hero" aria-label="Beranda Immszkyy">
          <div className="v2-hero-aura" aria-hidden="true" />
          <div className="v2-wordmark-wrap" aria-hidden="true">
            <span className="v2-wordmark">{V2_BRAND.wordmark}</span>
          </div>

          <div className="v2-shell">
            <div className="v2-hero-grid">
              <div className="v2-hero-copy">
                <div className="v2-status-row">
                  <span className="v2-status-chip">
                    <span className="v2-status-dot" aria-hidden="true" />
                    <span>{STATUS_TEXT}</span>
                  </span>
                  <span className="v2-role-label">{V2_BRAND.roles}</span>
                </div>

                <h1 className="v2-hero-display">
                  {V2_BRAND.name}
                  <span className="v2-brand-dot" aria-hidden="true">.</span>
                </h1>

                <p className="v2-hero-headline">
                  {V2_BRAND.headlineLines.map((line) => (
                    <span key={line} className="v2-hero-headline-line">
                      {line}
                    </span>
                  ))}
                </p>

                <p className="v2-hero-desc">{V2_BRAND.description}</p>

                <div className="v2-hero-actions">
                  <a
                    href="#karya"
                    onClick={(e) => handleNavClick(e, '#karya')}
                    className="v2-btn v2-btn-primary"
                  >
                    <span>Lihat Karya</span>
                    <ArrowDownRight size={16} strokeWidth={2.2} aria-hidden="true" />
                  </a>
                  <a
                    href={V2_CONTACT.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v2-btn v2-btn-outline"
                  >
                    <span>Mulai Diskusi</span>
                    <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="v2-hero-media">
                <figure className="v2-portrait-frame">
                  <div className="v2-portrait-inner">
                    <img
                      src={V2_ASSETS.portrait.src}
                      alt={V2_ASSETS.portrait.alt}
                      width={V2_ASSETS.portrait.width}
                      height={V2_ASSETS.portrait.height}
                      className="v2-portrait-img"
                      fetchPriority="high"
                    />
                    <div className="v2-portrait-scrim" aria-hidden="true" />
                  </div>
                  <figcaption className="v2-portrait-meta">
                    <span className="v2-portrait-name">
                      <span className="v2-portrait-dot" aria-hidden="true" />
                      {V2_BRAND.name} Studio
                    </span>
                    <span>2026</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Onda Signature Fanned Showcase Deck (GSAP ScrollTrigger Scrub) */}
        <section className="v2-deck-section" aria-label="Sorotan karya pilihan">
          <div className="v2-shell">
            <div className="v2-deck-header">
              <h2 className="v2-deck-title">
                Bukan sekadar rapi<span className="v2-brand-dot">.</span>
              </h2>
              <p className="v2-deck-sub">
                Mulai dari kedai kopi D&apos; Alay Café, kode VS Code, foto prewedding &amp; pendakian Merbabu, video cinematik, hingga kepahlawanan hati.
              </p>
            </div>
          </div>

          <div className="v2-deck-stage">
            <div className="v2-deck-row">
              {FEATURED.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className="v2-deck-card"
                  onClick={() => handleCategoryJump(item.category)}
                  aria-label={`Lihat kategori ${item.category}: ${item.title}`}
                >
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
                      className="v2-deck-img"
                      aria-label={item.title}
                    />
                  ) : (
                    <img
                      src={item.src}
                      alt={item.title}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="v2-deck-img"
                    />
                  )}
                  <div className="v2-deck-scrim" aria-hidden="true" />
                  <div className="v2-deck-content">
                    <span className="v2-deck-pill">
                      {String(idx + 1).padStart(2, '0')} &middot; {item.category}
                    </span>
                    <span className="v2-deck-card-title">{item.title}</span>
                    <span className="v2-deck-card-desc">
                      Klik untuk lihat semua karya {item.tag.toLowerCase()}.
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Framer-inspired Statement + 3 Numbered Category Cards */}
        <section className="v2-statement-section v2-cat-strip" aria-label="Kategori karya">
          <div className="v2-shell">
            <div className="v2-statement-wrap">
              <p className="v2-statement-line">
                Visual yang berkarakter membangun kepercayaan lebih cepat.
              </p>
              <p className="v2-statement-sub v2-statement-line">
                Mulai dari Rp20.000 dengan estimasi 1–2 hari kerja dan revisi fleksibel sampai hasilnya pas.
              </p>
            </div>

            <div className="v2-cat-grid">
              {HERO_CATEGORY_CARDS.map((card) => (
                <button
                  key={card.index}
                  type="button"
                  className="v2-cat-card v2-cat-btn"
                  onClick={() => handleCategoryJump(card.filterTarget)}
                >
                  <div className="v2-cat-top">
                    <span className="v2-cat-index">{card.index}</span>
                    <span className="v2-cat-name">{card.label}</span>
                  </div>
                  <div className="v2-cat-right">
                    <span className="v2-cat-count">{card.countText}</span>
                    <span className="v2-cat-arrow" aria-hidden="true">
                      <ArrowUpRight size={16} strokeWidth={2} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Karya Unggulan, Semua Karya + Filter FLIP + Lightbox */}
        <V2WorksSection
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          onLightboxChange={handleLightboxChange}
        />

        {/* Tentang & Kontak */}
        <V2AboutContact copied={copied} onCopyEmail={handleCopyEmail} />
      </main>

      {/* Footer */}
      <footer className="v2-footer">
        <div className="v2-shell">
          <div className="v2-footer-inner">
            <div className="v2-footer-brand">
              <span className="v2-footer-wordmark">
                {V2_BRAND.name}
                <span className="v2-brand-dot" aria-hidden="true">.</span>
              </span>
              <p className="v2-footer-copy">{V2_BRAND.copyright}</p>
            </div>
            <button
              type="button"
              className="v2-footer-top"
              onClick={scrollToTop}
            >
              <span>Back to top</span>
              <ArrowUp size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Floating Pill Navbar */}
      <nav className="v2-nav-mobile" aria-label="Navigasi mobile">
        {V2_NAV_ITEMS.map((item) => {
          const Icon = MOBILE_NAV_ICONS[item.id];
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className={`v2-nav-mobile-item${activeNav === item.id ? ' is-active' : ''}`}
            >
              <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      {/* Desktop Monochrome Menu Studio */}
      <V2ContextMenu onNavigate={scrollToHref} onToast={showToast} />

      {/* Monochrome Toast */}
      <div
        className={`v2-toast${toast ? ' is-visible' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toast && (
          <>
            <Check size={14} strokeWidth={2.4} aria-hidden="true" />
            <span>{toast}</span>
          </>
        )}
      </div>
    </div>
  );
}
