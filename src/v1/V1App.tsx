import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  V1_COFFEE_VARIANTS,
  V1_CONTACT,
  V1_CONVERSATION_TOPICS,
  V1_LAB_LINKS,
  V1_NAV,
  V1_POSTERS,
  V1_PROJECTS,
  V1_SKILLS,
  V1_WORKFLOW,
} from './v1-data';
import { CupScene3D } from './CupScene3D';
import { TextScramble } from './TextScramble';

gsap.registerPlugin(ScrollTrigger);

interface ModalPayload {
  kind: 'project' | 'poster';
  index: number;
}

function copyFallback(text: string): boolean {
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function V1App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const pillProgressRef = useRef<HTMLDivElement | null>(null);
  const sidewaysTrackRef = useRef<HTMLDivElement | null>(null);
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const lenisRef = useRef<Lenis | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const arcManualRef = useRef(false);

  const [activeNav, setActiveNav] = useState<string>('hero');
  const [navScrolled, setNavScrolled] = useState(false);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cupVariantIdx, setCupVariantIdx] = useState(0);
  const [cupScrollProgress, setCupScrollProgress] = useState(0);
  const [arcProgress, setArcProgress] = useState(3);
  const [modal, setModal] = useState<ModalPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeArcIdx = Math.min(V1_POSTERS.length - 1, Math.max(0, Math.round(arcProgress)));

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const scrollToSection = useCallback((href: string) => {
    if (!href.startsWith('#')) return;
    const id = href.slice(1);
    const lenis = lenisRef.current;
    if (id === 'hero') {
      if (lenis) lenis.scrollTo(0, { duration: 0.9 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 0.95 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleCopyEmail = useCallback(async () => {
    let ok = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(V1_CONTACT.email);
        ok = true;
      } catch {
        ok = copyFallback(V1_CONTACT.email);
      }
    } else {
      ok = copyFallback(V1_CONTACT.email);
    }
    showToast(ok ? 'Email disalin' : 'Gagal menyalin email');
  }, [showToast]);

  // Lenis + GSAP ScrollTrigger choreography matching the 7 reference scroll styles
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = rootRef.current;
    if (!root) return;

    let lenis: Lenis | null = null;
    let rafHandler: ((time: number) => void) | null = null;

    if (!reduceMotion && window.matchMedia('(min-width: 768px) and (pointer: fine)').matches) {
      lenis = new Lenis({
        lerp: 0.082,
        smoothWheel: true,
        syncTouch: false,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      rafHandler = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafHandler);
      gsap.ticker.lagSmoothing(0);
    }

    const onScrollProgress = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (pillProgressRef.current) {
        pillProgressRef.current.style.transform = `scaleX(${ratio})`;
      }
      const scrolled = window.scrollY > 36;
      setNavScrolled((prev) => (prev === scrolled ? prev : scrolled));

      const probe = window.scrollY + window.innerHeight * 0.36;
      let current = 'hero';
      for (const item of V1_NAV) {
        const el = document.getElementById(item.id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (probe >= top) current = item.id;
        }
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 48) {
        current = 'kontak';
      }
      setActiveNav((prev) => (prev === current ? prev : current));
    };

    window.addEventListener('scroll', onScrollProgress, { passive: true });
    onScrollProgress();

    const ctx = gsap.context(() => {
      if (reduceMotion) return;

      // 1. LAYERED PARALLAX (Firewatch multi-plane depth stack)
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.set(['.v1-px-sun', '.v1-px-portrait'], { xPercent: -50 });
      heroTl
        .to('.v1-px-sky', { yPercent: 18, ease: 'none' }, 0)
        .to('.v1-px-sun', { xPercent: -50, yPercent: 52, scale: 0.88, ease: 'none' }, 0)
        .to('.v1-px-ridge-far', { yPercent: 28, ease: 'none' }, 0)
        .to('.v1-px-title-layer', { yPercent: 56, opacity: 0.25, ease: 'none' }, 0)
        .to('.v1-px-ridge-mid', { yPercent: -10, ease: 'none' }, 0)
        .to('.v1-px-portrait', { xPercent: -50, yPercent: 18, scale: 1.04, ease: 'none' }, 0)
        .to('.v1-px-ridge-front', { yPercent: -24, ease: 'none' }, 0);

      // 2. LINE-BY-LINE REVEAL (Lusion masked display typography)
      const revealLines = gsap.utils.toArray<HTMLElement>('.v1-mask-inner');
      if (revealLines.length) {
        gsap.fromTo(
          revealLines,
          { yPercent: 112, opacity: 0.2 },
          {
            yPercent: 0,
            opacity: 1,
            ease: 'power3.out',
            stagger: 0.14,
            scrollTrigger: {
              trigger: '#manifesto',
              start: 'top 76%',
              end: 'center 52%',
              scrub: 0.55,
            },
          }
        );
      }

      gsap.fromTo(
        '.v1-manifesto-aside',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#manifesto',
            start: 'top 62%',
            end: 'center 42%',
            scrub: 0.45,
          },
        }
      );

      // 3. FIXED 3D MODEL (Dogstudio sticky cup + scrolling giant list)
      ScrollTrigger.create({
        trigger: '#dalay',
        start: 'top 65%',
        end: 'bottom 35%',
        scrub: true,
        onUpdate: (self) => {
          setCupScrollProgress(self.progress);
          const idx = Math.min(
            V1_COFFEE_VARIANTS.length - 1,
            Math.floor(self.progress * V1_COFFEE_VARIANTS.length)
          );
          setCupVariantIdx((prev) => (prev === idx ? prev : idx));
        },
      });

      // Offscreen gentle layered depth
      gsap.utils.toArray<HTMLElement>('.v1-offscreen-card').forEach((card, i) => {
        const shift = i === 0 ? -38 : i === 1 ? 42 : -26;
        gsap.fromTo(
          card,
          { y: -shift },
          {
            y: shift,
            ease: 'none',
            scrollTrigger: {
              trigger: '#di-luar-layar',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      // Pinned scenes on desktop/tablet (>=768px) for true video-matched motion
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        // 4. SIDEWAYS TEXT (GSAP pinned horizontal scrolling sentence + tilted stickers)
        const track = sidewaysTrackRef.current;
        if (track) {
          gsap.to(track, {
            x: () => -(Math.max(0, track.scrollWidth - window.innerWidth + 140)),
            ease: 'none',
            scrollTrigger: {
              trigger: '#marquee',
              start: 'top top',
              end: () => `+=${Math.max(1200, track.scrollWidth * 0.72)}`,
              pin: true,
              scrub: 0.65,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          gsap.utils.toArray<HTMLElement>('.v1-sticker').forEach((badge, i) => {
            const rotStart = i % 2 === 0 ? -12 : 10;
            const rotEnd = i % 2 === 0 ? 8 : -9;
            gsap.fromTo(
              badge,
              { rotate: rotStart },
              {
                rotate: rotEnd,
                ease: 'none',
                scrollTrigger: {
                  trigger: '#marquee',
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            );
          });
        }

        // 5. 3D CARD ZOOM (Zentry tilted portal card zooming full-bleed 100vw x 100svh)
        const zentryTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#karya-zoom',
            start: 'top top',
            end: '+=1450',
            pin: true,
            scrub: 0.55,
            anticipatePin: 1,
          },
        });
        zentryTl
          .to('.v1-zentry-headline', { scale: 1.08, opacity: 0.14, y: -42, ease: 'none' }, 0)
          .fromTo(
            '.v1-zentry-portal',
            {
              width: '32vw',
              height: '62vh',
              borderRadius: '26px',
              rotateX: 18,
              rotateY: -22,
              rotateZ: -4,
              y: 44,
            },
            {
              width: '100vw',
              height: '100svh',
              borderRadius: '0px',
              rotateX: 0,
              rotateY: 0,
              rotateZ: 0,
              y: 0,
              ease: 'power2.inOut',
            },
            0
          )
          .fromTo(
            '.v1-zentry-overlay',
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, ease: 'power2.out' },
            0.62
          );

        // 6. CARD ARC CAROUSEL (Osmo pinned sweeping dome arc rotating through all 7 posters)
        ScrollTrigger.create({
          trigger: '#arsip',
          start: 'top top',
          end: '+=1650',
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (arcManualRef.current && self.progress > 0.02 && self.progress < 0.98) {
              // Resume smooth scroll tracking once user scrolls actively
              arcManualRef.current = false;
            }
            if (!arcManualRef.current) {
              setArcProgress(self.progress * (V1_POSTERS.length - 1));
            }
          },
        });
      });

      // Mobile gentle gallery reveal
      mm.add('(max-width: 767px)', () => {
        gsap.fromTo(
          '.v1-zentry-portal',
          { scale: 0.9, rotateX: 8, opacity: 0.7 },
          {
            scale: 1,
            rotateX: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '#karya-zoom',
              start: 'top 80%',
              end: 'top 25%',
              scrub: 0.4,
            },
          }
        );
      });

      // Subtle card lift inside the 6-project index grid
      gsap.utils.toArray<HTMLElement>('.v1-project-card').forEach((card) => {
        gsap.fromTo(
          card,
          { y: 34, opacity: 0.65 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 90%',
              end: 'top 56%',
              scrub: 0.3,
            },
          }
        );
      });
    }, root);

    // Refresh after fonts & images finish settling for exact pin heights
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    return () => {
      window.removeEventListener('scroll', onScrollProgress);
      ctx.revert();
      if (rafHandler) gsap.ticker.remove(rafHandler);
      lenis?.destroy();
      lenisRef.current = null;
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Measure sliding active pill inside desktop floating navbar
  useEffect(() => {
    const updateIndicator = () => {
      const activeEl = navLinkRefs.current[activeNav];
      if (!activeEl || activeEl.offsetWidth === 0) return;
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator, { passive: true });
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateIndicator();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', updateIndicator);
    };
  }, [activeNav]);

  // Keyboard Escape + Arrow support for Lightbox and Mobile Drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modal) setModal(null);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      }
      if (!modal) return;
      const listLen = modal.kind === 'poster' ? V1_POSTERS.length : V1_PROJECTS.length;
      if (e.key === 'ArrowRight') {
        setModal({ ...modal, index: (modal.index + 1) % listLen });
      } else if (e.key === 'ArrowLeft') {
        setModal({ ...modal, index: (modal.index - 1 + listLen) % listLen });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, mobileMenuOpen]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (modal || mobileMenuOpen) lenis.stop();
    else lenis.start();
  }, [modal, mobileMenuOpen]);

  const handleArcStep = (dir: -1 | 1) => {
    arcManualRef.current = true;
    setArcProgress((prev) => {
      const next = (Math.round(prev) + dir + V1_POSTERS.length) % V1_POSTERS.length;
      return next;
    });
  };

  const activeModalProject = modal?.kind === 'project' ? V1_PROJECTS[modal.index] : null;
  const activeModalPoster = modal?.kind === 'poster' ? V1_POSTERS[modal.index] : null;

  return (
    <div ref={rootRef} className="v1-shell">
      {/* Mobile-only top hairline progress */}
      <div className="v1-progress-track" aria-hidden="true">
        <div ref={progressBarRef} className="v1-progress-bar" />
      </div>

      {/* Desktop monochrome floating pill navbar */}
      <nav
        className={`v1-nav ${navScrolled ? 'is-scrolled' : ''}`}
        aria-label="Navigasi utama v1"
      >
        <a
          href="#hero"
          className="v1-nav-brand"
          aria-label="Immszkyy beranda"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('#hero');
          }}
        >
          <img src="/assets/Logo-navbar.webp" alt="Immszkyy" width="20" height="20" />
        </a>

        <span className="v1-nav-sep" aria-hidden="true" />

        <div className="v1-nav-links">
          <div
            aria-hidden="true"
            className={`v1-nav-indicator ${indicator.ready ? 'is-ready' : ''}`}
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          >
            <span className="v1-nav-lamp" />
          </div>

          {V1_NAV.map((item) => (
            <a
              key={item.id}
              ref={(el) => {
                navLinkRefs.current[item.id] = el;
              }}
              href={item.href}
              aria-current={activeNav === item.id ? 'page' : undefined}
              className="v1-nav-link"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(item.href);
              }}
            >
              <TextScramble text={item.label} trigger="hover" durationMs={360} />
            </a>
          ))}
        </div>

        <span className="v1-nav-sep" aria-hidden="true" />

        <a
          href="#ngobrol"
          className="v1-nav-cta"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('#ngobrol');
          }}
        >
          <span>Ajak Ngobrol</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>

        <div className="v1-nav-pill-progress" aria-hidden="true">
          <div ref={pillProgressRef} className="v1-nav-pill-progress-bar" />
        </div>
      </nav>

      {/* Mobile floating pill header */}
      <header className="v1-mobile-header">
        <div className={`v1-mobile-pill ${navScrolled ? 'is-scrolled' : ''}`}>
          <a
            href="#hero"
            className="v1-mobile-brand"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              scrollToSection('#hero');
            }}
          >
            <img src="/assets/intro-logo.webp" alt="" width="24" height="24" />
            <span>IMMSZKYY v1</span>
          </a>
          <button
            type="button"
            className="v1-mobile-trigger"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? 'Tutup' : 'Menu'}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="v1-mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-silver)' }}>
              IMMSZKYY / V1
            </span>
            <button
              type="button"
              className="v1-mobile-trigger"
              onClick={() => setMobileMenuOpen(false)}
            >
              Tutup
            </button>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column' }} aria-label="Daftar bagian">
            {V1_NAV.map((item, idx) => (
              <a
                key={item.id}
                href={item.href}
                className="v1-mobile-nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  scrollToSection(item.href);
                }}
              >
                <span>{item.label}</span>
                <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)' }}>
                  0{idx + 1}
                </span>
              </a>
            ))}
          </nav>
          <a
            href={V1_CONTACT.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="v1-btn-primary"
          >
            Ajak Ngobrol via WhatsApp
          </a>
        </div>
      )}

      <main>
        {/* 1. LAYERED PARALLAX (Firewatch multi-plane mountain silhouette hero) */}
        <section id="hero" className="v1-px-hero" aria-label="Beranda Immszkyy v1">
          {/* Sky & subtle mountain photo texture */}
          <div className="v1-px-layer v1-px-sky" aria-hidden="true">
            <img src="/assets/aistudio/1798119656501_df0f42d0.png" alt="" loading="eager" />
          </div>

          {/* Luminous monochrome sun/moon halo */}
          <div className="v1-px-sun" aria-hidden="true" />

          {/* Far mountain ridge silhouette */}
          <svg
            className="v1-px-layer v1-px-ridge-far"
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              fill="#38383d"
              d="M0,250 L140,185 L270,220 L420,130 L560,195 L720,115 L880,178 L1040,122 L1190,190 L1320,148 L1440,210 L1440,420 L0,420 Z"
            />
          </svg>

          {/* Mid-sky giant title plane */}
          <div className="v1-px-title-layer">
            <TextScramble
              as="p"
              className="v1-px-kicker"
              text="Immszkyy v1 / Monokrom / CapCut, VS Code, Video & Foto"
              trigger="mount"
              durationMs={780}
              replayOnHover
            />
            <h1 className="v1-px-wordmark">IMMSZKYY</h1>
            <p className="v1-px-sub">
              Ngoding, ngopi, motret, hingga video cinematik dalam satu alur visual.
            </p>
          </div>

          {/* Mid-ridge silhouette */}
          <svg
            className="v1-px-layer v1-px-ridge-mid"
            viewBox="0 0 1440 360"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              fill="#222226"
              d="M0,210 L160,140 L310,188 L470,110 L620,168 L760,152 L930,96 L1080,172 L1230,132 L1440,195 L1440,360 L0,360 Z"
            />
          </svg>

          {/* Portrait anchor plane behind foreground ridge */}
          <div className="v1-px-portrait" aria-hidden="true">
            <img
              src="/assets/hero-portrait.webp"
              alt=""
              width="733"
              height="1099"
              fetchPriority="high"
            />
          </div>

          {/* Foreground cliff silhouette sliding UP over the mid plane */}
          <svg
            className="v1-px-layer v1-px-ridge-front"
            viewBox="0 0 1440 340"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              fill="#0a0a0b"
              d="M0,80 L125,108 L250,184 L410,235 L580,252 L760,248 L960,222 L1145,168 L1295,112 L1440,74 L1440,340 L0,340 Z"
            />
          </svg>

          {/* Solid base cap to hide any seam while scrubbing */}
          <div className="v1-px-base-cap" aria-hidden="true" />

          {/* Clean grounded hero CTAs sitting on the dark foreground ridge */}
          <div className="v1-px-cta-bar">
            <a
              href="#karya-zoom"
              className="v1-btn-primary"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('#karya-zoom');
              }}
            >
              Jelajahi 6 Karya
            </a>
            <a
              href="#dalay"
              className="v1-btn-secondary"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('#dalay');
              }}
            >
              Model 3D Gelas
            </a>
          </div>
        </section>

        {/* 2. LINE-BY-LINE REVEAL (Lusion high-contrast monochrome editorial band) */}
        <section id="manifesto" className="v1-lusion" aria-labelledby="v1-manifesto-label">
          <div className="v1-container">
            <TextScramble
              id="v1-manifesto-label"
              className="v1-eyebrow v1-eyebrow--dark"
              text="01 / Pengantar Singkat"
              trigger="inView"
              durationMs={480}
            />

            <h2 className="v1-lusion-headline">
              <span className="v1-mask-line">
                <span className="v1-mask-inner">Ngoding, ngopi,</span>
              </span>
              <span className="v1-mask-line">
                <span className="v1-mask-inner">motret, hingga</span>
              </span>
              <span className="v1-mask-line">
                <span className="v1-mask-inner">video cinematik.</span>
              </span>
            </h2>

            <div className="v1-lusion-foot">
              <span className="v1-mono v1-lusion-tag">Immszkyy / D&apos; Alay Café / VS Code</span>
              <p className="v1-manifesto-aside">
                Saya mengerjakan hal-hal yang memang saya nikmati setiap hari: merangkai kode di VS
                Code, menyunting ritme di CapCut dan Alight Motion, memotret prewedding sampai jalur
                pendakian gunung, dan ikut mengelola racikan kopi di D&apos; Alay Café. Soal hati
                yang pernah terluka juga sudah selesai, sekarang waktunya fokus berkarya.
              </p>
            </div>
          </div>
        </section>

        {/* 3. SIDEWAYS TEXT (GSAP pinned horizontal scrolling sentence + tilted stickers) */}
        <section id="marquee" className="v1-sideways-stage" aria-label="Pita keahlian horizontal">
          <div className="v1-sideways-eyebrow">
            <TextScramble
              className="v1-eyebrow"
              text="02 / Alur Kerja"
              trigger="inView"
              durationMs={480}
            />
          </div>

          <div ref={sidewaysTrackRef} className="v1-sideways-track">
            <span>Dari</span>
            <span className="v1-sticker v1-sticker--light">CapCut</span>
            <span>ke</span>
            <span className="v1-sticker v1-sticker--dark">VS Code</span>
            <span>lalu meramu</span>
            <span className="v1-sticker v1-sticker--outline">Alight Motion</span>
            <span>kopi</span>
            <span className="v1-sticker v1-sticker--light">D&apos; Alay Café</span>
            <span>hingga jalur</span>
            <span className="v1-sticker v1-sticker--dark">Gunung</span>
            <span>&amp;</span>
            <span className="v1-sticker v1-sticker--outline">Prewedding</span>
          </div>

          <p className="v1-sideways-hint v1-mono">Gulir terus untuk membaca ke samping</p>
        </section>

        {/* 4. 3D CARD ZOOM (Zentry tilted portal card expanding full-bleed on scroll) */}
        <section id="karya-zoom" className="v1-zentry" aria-label="Sorotan 3D karya utama">
          <div className="v1-zentry-stage">
            <div className="v1-zentry-headline">
              <TextScramble
                className="v1-eyebrow v1-eyebrow--dark"
                text="03 / Karya Pilihan"
                trigger="inView"
                durationMs={480}
              />
              <h2 className="v1-zentry-title">
                ENAM PROYEK
                <br />
                DARI LAYAR KE
                <br />
                DUNIA NYATA
              </h2>
            </div>

            <div className="v1-zentry-perspective">
              <div className="v1-zentry-portal">
                <img
                  src="/assets/agustusan-thumb.jpg"
                  alt="Cuplikan Video Cinematik Immszkyy"
                  loading="eager"
                />
                <div className="v1-zentry-overlay">
                  <span className="v1-mono">05 / Videografi · CapCut &amp; Alight Motion</span>
                  <h3>Video Cinematik &amp; Enam Proyek Inti</h3>
                  <a
                    href="#karya"
                    className="v1-btn-primary"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#karya');
                    }}
                  >
                    Lihat Semua Proyek
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clickable 6-project monochrome index right below the Zentry zoom portal */}
        <section id="karya" className="v1-projects" aria-labelledby="v1-projects-heading">
          <div className="v1-container">
            <div className="v1-section-head">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="Indeks Proyek / 01 sampai 06"
                  trigger="inView"
                  durationMs={480}
                />
                <TextScramble
                  as="h2"
                  id="v1-projects-heading"
                  className="v1-h2"
                  text="Enam proyek inti"
                  trigger="inView"
                  durationMs={560}
                />
              </div>
              <p className="v1-lead">
                Dari kedai kopi sampai kode di VS Code, tiap kartu bisa diklik untuk melihat gambar
                penuh beserta keterangan singkatnya.
              </p>
            </div>

            <div className="v1-3d-grid">
              {V1_PROJECTS.map((project, idx) => (
                <button
                  key={project.id}
                  type="button"
                  className={`v1-project-card ${project.id === 'video-cinematik' ? 'v1-project-card--wide' : ''}`}
                  onClick={() => setModal({ kind: 'project', index: idx })}
                >
                  <div className="v1-project-media">
                    <img
                      src={project.src}
                      alt={project.title}
                      loading="lazy"
                      style={{ objectPosition: project.objectPosition ?? '50% 50%' }}
                    />
                  </div>
                  <div className="v1-project-body">
                    <div className="v1-project-meta">
                      <span>{project.index}</span>
                      <span>{project.category}</span>
                    </div>
                    <h3 className="v1-project-title">{project.title}</h3>
                    <p className="v1-project-summary">{project.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FIXED 3D MODEL (Dogstudio full-bleed unboxed cup behind scrolling giant titles) */}
        <section id="dalay" className="v1-dalay" aria-labelledby="v1-dalay-heading">
          <CupScene3D
            activeIndex={cupVariantIdx}
            scrollProgress={cupScrollProgress}
            onSelectIndex={setCupVariantIdx}
          />

          <div className="v1-dalay-scroll-overlay">
            <div className="v1-dalay-hero-block">
              <div className="v1-container">
                <TextScramble
                  className="v1-eyebrow"
                  text="04 / Bisnis Kopi & Model 3D"
                  trigger="inView"
                  durationMs={500}
                />
                <h2 id="v1-dalay-heading" className="v1-dalay-lead-title">
                  <TextScramble text="D' Alay Café" trigger="inView" durationMs={520} />
                </h2>
                <p className="v1-dalay-lead-copy">
                  Model gelas 3D melayang tepat di belakang daftar ini: tutup rapat ke bibir gelas,
                  cairan menyatu tanpa celah, dan stiker maupun logo menempel lurus. Gulir untuk
                  memutar gelas dan mengganti varian.
                </p>
              </div>
            </div>

            <div className="v1-dalay-list">
              {V1_COFFEE_VARIANTS.map((variant, idx) => {
                const isActive = cupVariantIdx === idx;
                return (
                  <button
                    key={variant.slug}
                    type="button"
                    className={`v1-dalay-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => setCupVariantIdx(idx)}
                  >
                    <span className="v1-dalay-row-meta v1-mono">
                      {variant.badge} / {variant.biji}
                    </span>
                    <span className="v1-dalay-row-title">{variant.displayName}</span>
                    <span className="v1-dalay-row-quote">
                      &ldquo;{variant.kalimat}&rdquo;
                    </span>
                    <span className="v1-dalay-row-desc">
                      {variant.cerita} Karakter rasa: {variant.rasa}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="v1-dalay-cta-wrap">
              <a href="/d-alay-cafe/" className="v1-btn-secondary">
                Buka Web D&apos; Alay Café
              </a>
            </div>
          </div>
        </section>

        {/* 6. PINNED HEADING (Lenis massive sticky left heading + spacious right blocks) */}
        <section id="tentang" className="v1-about" aria-labelledby="v1-about-heading">
          <div className="v1-container">
            <div className="v1-pinned-layout">
              <div className="v1-pinned-left">
                <TextScramble
                  className="v1-eyebrow"
                  text="05 / Tentang & Alat"
                  trigger="inView"
                  durationMs={480}
                />
                <h2 id="v1-about-heading" className="v1-lenis-heading">
                  KEAHLIAN
                  <br />
                  DAN CARA
                  <br />
                  KERJA
                </h2>
                <p className="v1-pinned-copy">
                  Saya mahir CapCut, jago Alight Motion, familiar VS Code, aktif sebagai
                  videographer &amp; photographer, dan spesialis hati yang terluka.
                </p>
              </div>

              <div className="v1-pinned-right">
                <div className="v1-lenis-blocks" role="list" aria-label="Daftar keahlian Immszkyy">
                  {V1_SKILLS.map((skill) => (
                    <div key={skill.id} className="v1-lenis-card" role="listitem">
                      <div className="v1-lenis-card-head">
                        <div
                          className={`v1-skill-icon ${skill.lightBg ? 'v1-skill-icon--light' : ''}`}
                        >
                          <img
                            src={skill.iconSrc}
                            alt=""
                            loading="lazy"
                            className={skill.cover ? 'is-cover' : undefined}
                          />
                        </div>
                        <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)' }}>
                          {skill.index} / {skill.level}
                        </span>
                      </div>
                      <h3>{skill.name}</h3>
                      <p>{skill.note}</p>
                    </div>
                  ))}
                </div>

                <div className="v1-workflow">
                  {V1_WORKFLOW.map((step) => (
                    <div key={step.index} className="v1-workflow-item">
                      <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)', paddingTop: 3 }}>
                        {step.index}
                      </span>
                      <div>
                        <h3>{step.title}</h3>
                        <p>{step.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. CARD ARC CAROUSEL (Osmo pinned sweeping dome arc of strictly 7 posters) */}
        <section id="arsip" className="v1-arc-section" aria-labelledby="v1-arc-heading">
          <div className="v1-arc-head">
            <TextScramble
              className="v1-eyebrow"
              text="06 / Arsip Poster"
              trigger="inView"
              durationMs={480}
            />
            <TextScramble
              as="h2"
              id="v1-arc-heading"
              className="v1-arc-heading"
              text="Tujuh poster visual"
              trigger="inView"
              durationMs={580}
            />
          </div>

          <div className="v1-arc-viewport" role="region" aria-label="Carousel poster melengkung">
            {V1_POSTERS.map((poster, idx) => {
              const offset = idx - arcProgress;
              const absOffset = Math.abs(offset);
              const isCenter = Math.abs(idx - activeArcIdx) === 0;
              // Sweeping edge-to-edge dome geometry matching Osmo reference
              const angleRad = offset * 0.3;
              const radius = 920;
              const x = Math.sin(angleRad) * radius;
              const y = (1 - Math.cos(angleRad)) * radius;
              const rotateDeg = offset * 17;
              const opacity = absOffset > 3.6 ? 0 : Math.max(0.24, 1 - absOffset * 0.2);

              return (
                <button
                  key={poster.id}
                  type="button"
                  className={`v1-arc-card ${isCenter ? 'is-center' : ''}`}
                  style={{
                    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotateDeg.toFixed(2)}deg)`,
                    opacity,
                    zIndex: 30 - Math.round(absOffset * 4),
                    pointerEvents: absOffset > 3.6 ? 'none' : 'auto',
                  }}
                  onClick={() => {
                    if (isCenter) {
                      setModal({ kind: 'poster', index: idx });
                    } else {
                      arcManualRef.current = true;
                      setArcProgress(idx);
                    }
                  }}
                  aria-label={`${poster.title}, ${poster.kind}`}
                >
                  <div className="v1-arc-media">
                    <img src={poster.src} alt={poster.title} loading="lazy" />
                  </div>
                  <div className="v1-arc-info">
                    <span className="v1-arc-title">{poster.title}</span>
                    <span className="v1-arc-kind">{poster.index}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="v1-arc-footer">
            <p className="v1-arc-active-label">
              {V1_POSTERS[activeArcIdx]?.title}
              <span className="v1-mono">
                {String(activeArcIdx + 1).padStart(2, '0')} / {String(V1_POSTERS.length).padStart(2, '0')}
              </span>
            </p>
            <div className="v1-arc-controls">
              <button
                type="button"
                className="v1-icon-btn"
                aria-label="Poster sebelumnya"
                onClick={() => handleArcStep(-1)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="v1-icon-btn"
                aria-label="Buka poster aktif"
                onClick={() => setModal({ kind: 'poster', index: activeArcIdx })}
                style={{ width: 'auto', paddingInline: 18, fontSize: 12.5, fontFamily: 'var(--v1-font-mono)' }}
              >
                Lihat Penuh
              </button>
              <button
                type="button"
                className="v1-icon-btn"
                aria-label="Poster berikutnya"
                onClick={() => handleArcStep(1)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* 8. DI LUAR LAYAR */}
        <section id="di-luar-layar" className="v1-offscreen" aria-labelledby="v1-offscreen-heading">
          <div className="v1-container">
            <div className="v1-section-head">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="07 / Di Luar Layar"
                  trigger="inView"
                  durationMs={480}
                />
                <TextScramble
                  as="h2"
                  id="v1-offscreen-heading"
                  className="v1-h2"
                  text="Jalur gunung dan ruang kopi"
                  trigger="inView"
                  durationMs={620}
                />
              </div>
              <p className="v1-lead">
                Sebagian besar ide justru muncul ketika jauh dari timeline editing atau layar kode.
              </p>
            </div>

            <div className="v1-offscreen-grid">
              <figure className="v1-offscreen-card">
                <img
                  src="/assets/aistudio/1798119656501_df0f42d0.png"
                  alt="Dokumentasi pendakian gunung"
                  loading="lazy"
                />
                <figcaption>Pendakian dan ruang tenang</figcaption>
              </figure>
              <figure className="v1-offscreen-card v1-offscreen-card--mid">
                <img
                  src="/d-alay-cafe/assets/img/ruko-eksterior.webp"
                  alt="Eksterior ruko D' Alay Café"
                  loading="lazy"
                />
                <figcaption>Ruang D&apos; Alay Café</figcaption>
              </figure>
              <figure className="v1-offscreen-card">
                <img
                  src="/assets/aistudio/1798121248392_924f9e32.png"
                  alt="Pahlawan Hati"
                  loading="lazy"
                />
                <figcaption>Sisi santai: Pahlawan Hati</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 9. AJAK NGOBROL & LAB WEB */}
        <section id="ngobrol" className="v1-collab" aria-labelledby="v1-collab-heading">
          <div className="v1-container">
            <div className="v1-collab-grid">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="08 / Kolaborasi"
                  trigger="inView"
                  durationMs={480}
                />
                <h2 id="v1-collab-heading" className="v1-h2" style={{ marginBottom: 14 }}>
                  <TextScramble text="Ajak ngobrol dulu" trigger="inView" durationMs={560} />
                </h2>
                <p className="v1-lead" style={{ marginBottom: 28 }}>
                  Tidak ada daftar harga kaku di sini. Ceritakan saja kebutuhan proyekmu lewat
                  WhatsApp atau email, kita bahas bersama sampai ketemu format yang pas.
                </p>

                <div className="v1-topic-list">
                  {V1_CONVERSATION_TOPICS.map((topic) => (
                    <div key={topic.index} className="v1-topic-row">
                      <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)', paddingTop: 4 }}>
                        {topic.index}
                      </span>
                      <div>
                        <h3>{topic.label}</h3>
                        <p>{topic.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="v1-hero-actions" style={{ marginTop: 28 }}>
                  <a
                    href={V1_CONTACT.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v1-btn-primary"
                  >
                    Ngobrol di WhatsApp
                  </a>
                  <a href={`mailto:${V1_CONTACT.email}`} className="v1-btn-secondary">
                    Kirim Email
                  </a>
                </div>
              </div>

              <div>
                <span className="v1-eyebrow">Arsip Versi Web</span>
                <h3 style={{ fontSize: 22, fontWeight: 600, margin: '0 0 18px', letterSpacing: '-0.02em' }}>
                  Lab Immszkyy
                </h3>
                <div className="v1-lab-list">
                  {V1_LAB_LINKS.map((link) => {
                    const isCurrent = link.path === '/v1/';
                    return (
                      <a
                        key={link.path}
                        href={link.path}
                        aria-current={isCurrent ? 'page' : undefined}
                        className="v1-lab-link"
                      >
                        <div>
                          <span style={{ fontWeight: 600 }}>{link.label}</span>
                          <span className="v1-lab-desc">{link.desc}</span>
                        </div>
                        <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)' }}>
                          {isCurrent ? 'Aktif' : link.path}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10. KONTAK & FOOTER */}
        <section id="kontak" className="v1-contact" aria-labelledby="v1-contact-heading">
          <div className="v1-container">
            <TextScramble
              className="v1-eyebrow"
              text="09 / Kontak"
              trigger="inView"
              durationMs={460}
            />
            <p id="v1-contact-heading" className="v1-lead" style={{ maxWidth: '42ch', fontSize: 18 }}>
              Ceritakan kebutuhanmu, saya balas secepatnya.
            </p>

            <button
              type="button"
              className="v1-email-btn"
              onClick={handleCopyEmail}
              aria-label={`Salin email ${V1_CONTACT.email}`}
            >
              <TextScramble
                text={V1_CONTACT.email}
                trigger="inView"
                replayOnHover
                durationMs={620}
              />
            </button>

            <div className="v1-contact-links">
              <a
                href={V1_CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="v1-contact-link"
              >
                <span>WhatsApp</span>
                <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)' }}>
                  {V1_CONTACT.whatsappDisplay}
                </span>
              </a>
              <a
                href={V1_CONTACT.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="v1-contact-link"
              >
                <span>Instagram</span>
                <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)' }}>
                  {V1_CONTACT.instagramHandle}
                </span>
              </a>
            </div>

            <footer className="v1-footer">
              <span>© 2026 Immszkyy. All Rights Reserved.</span>
              <a
                href="#hero"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('#hero');
                }}
              >
                Kembali ke atas
              </a>
            </footer>
          </div>
        </section>
      </main>

      {/* Project & Poster Lightbox Modal */}
      {modal && (activeModalProject || activeModalPoster) && (
        <div
          className="v1-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeModalProject?.title ?? activeModalPoster?.title ?? 'Pratinjau'}
          onClick={() => setModal(null)}
        >
          <div className="v1-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="v1-modal-close"
              aria-label="Tutup pratinjau"
              onClick={() => setModal(null)}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="v1-modal-media">
              <img
                src={activeModalProject?.src ?? activeModalPoster?.src}
                alt={activeModalProject?.title ?? activeModalPoster?.title ?? ''}
              />
            </div>

            <div className="v1-modal-info">
              <div>
                <span className="v1-eyebrow">
                  {activeModalProject
                    ? `${activeModalProject.index} / ${activeModalProject.category}`
                    : `${activeModalPoster?.index} / ${activeModalPoster?.kind}`}
                </span>
                <h3 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 12px', letterSpacing: '-0.02em' }}>
                  {activeModalProject?.title ?? activeModalPoster?.title}
                </h3>
                {activeModalProject && (
                  <>
                    <p style={{ fontSize: 14, lineHeight: 1.65, color: 'var(--v1-silver)', margin: '0 0 14px' }}>
                      {activeModalProject.summary}
                    </p>
                    <p className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)', margin: 0 }}>
                      {activeModalProject.detail}
                    </p>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="v1-icon-btn"
                  aria-label="Item sebelumnya"
                  onClick={() => {
                    const total = modal.kind === 'poster' ? V1_POSTERS.length : V1_PROJECTS.length;
                    setModal({ ...modal, index: (modal.index - 1 + total) % total });
                  }}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="v1-icon-btn"
                  aria-label="Item berikutnya"
                  onClick={() => {
                    const total = modal.kind === 'poster' ? V1_POSTERS.length : V1_PROJECTS.length;
                    setModal({ ...modal, index: (modal.index + 1) % total });
                  }}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="v1-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
