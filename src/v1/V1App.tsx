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
  V1_MANIFESTO_LINES,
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
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const lenisRef = useRef<Lenis | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const arcDraggedRef = useRef(false);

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
  const [arcIndex, setArcIndex] = useState(Math.floor(V1_POSTERS.length / 2));
  const [modal, setModal] = useState<ModalPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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
      lenis.scrollTo(target, { offset: -12, duration: 0.95 });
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

  // Lenis smooth scroll + GSAP ScrollTrigger choreography for all 7 scroll styles
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = rootRef.current;
    if (!root) return;

    let lenis: Lenis | null = null;
    let rafHandler: ((time: number) => void) | null = null;

    if (!reduceMotion && window.matchMedia('(min-width: 768px) and (pointer: fine)').matches) {
      lenis = new Lenis({
        lerp: 0.085,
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

      const probe = window.scrollY + window.innerHeight * 0.34;
      let current = 'hero';
      for (const item of V1_NAV) {
        const el = document.getElementById(item.id);
        if (el && probe >= el.offsetTop) current = item.id;
      }
      setActiveNav((prev) => (prev === current ? prev : current));
    };

    window.addEventListener('scroll', onScrollProgress, { passive: true });
    onScrollProgress();

    const ctx = gsap.context(() => {
      if (reduceMotion) return;

      // 1. Layered Parallax (Hero + Offscreen)
      gsap.to('.v1-hero-bg-word', {
        yPercent: 28,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to('.v1-hero-float--left', {
        y: -90,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to('.v1-hero-float--right', {
        y: 85,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
      gsap.to('.v1-hero-portrait-wrap', {
        y: -36,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Offscreen Layered Parallax
      gsap.utils.toArray<HTMLElement>('.v1-offscreen-card').forEach((card, i) => {
        const shift = i === 0 ? -42 : i === 1 ? 38 : -28;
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

      // 2. Line-by-line Reveal (Manifesto)
      gsap.utils.toArray<HTMLElement>('.v1-reveal-line').forEach((line) => {
        gsap.to(line, {
          opacity: 1,
          y: 0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: line,
            start: 'top 86%',
            end: 'top 52%',
            scrub: 0.4,
          },
        });
      });

      // 3. Sideways Text (Scroll-linked horizontal rows)
      gsap.fromTo(
        '.v1-sideways-row--left',
        { xPercent: 4 },
        {
          xPercent: -26,
          ease: 'none',
          scrollTrigger: {
            trigger: '#marquee',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
      gsap.fromTo(
        '.v1-sideways-row--right',
        { xPercent: -24 },
        {
          xPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: '#marquee',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      // 4. 3D Card Zoom (6 Proyek Utama)
      gsap.utils.toArray<HTMLElement>('.v1-project-card').forEach((card) => {
        gsap.fromTo(
          card,
          { scale: 0.86, rotateX: 9, y: 36, opacity: 0.55 },
          {
            scale: 1,
            rotateX: 0,
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              end: 'top 46%',
              scrub: 0.35,
            },
          }
        );
      });

      // 5. Fixed 3D Model progress + active beat sync (D' Alay Café)
      ScrollTrigger.create({
        trigger: '#dalay',
        start: 'top 70%',
        end: 'bottom 45%',
        scrub: true,
        onUpdate: (self) => {
          setCupScrollProgress(self.progress);
          const nextIdx = Math.min(
            V1_COFFEE_VARIANTS.length - 1,
            Math.floor(self.progress * V1_COFFEE_VARIANTS.length)
          );
          setCupVariantIdx((prev) => (prev === nextIdx ? prev : nextIdx));
        },
      });

      // 7. Card Arc Carousel gentle scroll-linked fan update
      ScrollTrigger.create({
        trigger: '#arsip',
        start: 'top 65%',
        end: 'bottom 35%',
        onUpdate: (self) => {
          if (arcDraggedRef.current) return;
          const idx = Math.min(
            V1_POSTERS.length - 1,
            Math.max(0, Math.round(self.progress * (V1_POSTERS.length - 1)))
          );
          setArcIndex(idx);
        },
      });
    }, root);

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

  // Pause Lenis while lightbox or mobile menu is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (modal || mobileMenuOpen) lenis.stop();
    else lenis.start();
  }, [modal, mobileMenuOpen]);

  const handleArcStep = (dir: -1 | 1) => {
    arcDraggedRef.current = true;
    setArcIndex((prev) => (prev + dir + V1_POSTERS.length) % V1_POSTERS.length);
  };

  const activeModalProject = modal?.kind === 'project' ? V1_PROJECTS[modal.index] : null;
  const activeModalPoster = modal?.kind === 'poster' ? V1_POSTERS[modal.index] : null;

  return (
    <div ref={rootRef} className="v1-shell">
      {/* Scroll progress hairline */}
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
        {/* 1. HERO: Layered Parallax */}
        <section id="hero" className="v1-hero" aria-label="Beranda Immszkyy v1">
          <div className="v1-hero-bg-word" aria-hidden="true">
            IMMSZKYY
          </div>

          <div className="v1-hero-float v1-hero-float--left" aria-hidden="true">
            <img src="/assets/aistudio/1798121411459_fbc5ceaf.jpg" alt="" loading="eager" />
          </div>

          <div className="v1-hero-float v1-hero-float--right" aria-hidden="true">
            <img src="/assets/aistudio/1798119656501_df0f42d0.png" alt="" loading="eager" />
          </div>

          <div className="v1-container">
            <div className="v1-hero-stage">
              <div>
                <TextScramble
                  as="p"
                  className="v1-hero-kicker"
                  text="Immszkyy v1 / Monokrom / CapCut, VS Code, Video & Foto"
                  trigger="mount"
                  durationMs={760}
                  replayOnHover
                />
                <h1 className="v1-hero-title">
                  Ngoding, ngopi,
                  <br />
                  motret, hingga
                  <br />
                  video cinematik.
                </h1>
                <p className="v1-hero-desc">
                  Duplikat diperluas dari beranda utama dalam nuansa monokrom gelap. Berisi enam
                  proyek inti, gelas 3D D&apos; Alay Café yang sudah dirapikan, arsip poster, dan
                  jalur langsung buat ngobrol soal proyek.
                </p>
                <div className="v1-hero-actions">
                  <a
                    href="#karya"
                    className="v1-btn-primary"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#karya');
                    }}
                  >
                    Lihat 6 Karya
                  </a>
                  <a
                    href="#dalay"
                    className="v1-btn-secondary"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#dalay');
                    }}
                  >
                    Buka Gelas 3D
                  </a>
                </div>
              </div>

              <div className="v1-hero-portrait-wrap">
                <img
                  src="/assets/hero-portrait.webp"
                  alt="Potret Immszkyy"
                  width="733"
                  height="1099"
                  fetchPriority="high"
                />
                <div className="v1-hero-portrait-fade" aria-hidden="true" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. MANIFESTO: Line-by-line Reveal */}
        <section id="manifesto" className="v1-manifesto" aria-labelledby="v1-manifesto-label">
          <div className="v1-container">
            <TextScramble
              id="v1-manifesto-label"
              className="v1-eyebrow"
              text="01 / Pengantar Singkat"
              trigger="inView"
              durationMs={480}
            />
            <div className="v1-manifesto-lines">
              {V1_MANIFESTO_LINES.map((line) => (
                <p key={line} className="v1-reveal-line" style={{ margin: 0 }}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* 3. SIDEWAYS TEXT */}
        <div id="marquee" className="v1-sideways" aria-hidden="true">
          <div className="v1-sideways-row v1-sideways-row--left">
            <span className="v1-sideways-word v1-sideways-word--solid">IMMSZKYY</span>
            <span className="v1-sideways-word v1-sideways-word--outline">COFFEE</span>
            <span className="v1-sideways-word v1-sideways-word--solid">CODING</span>
            <span className="v1-sideways-word v1-sideways-word--outline">CINEMA</span>
            <span className="v1-sideways-word v1-sideways-word--solid">IMMSZKYY</span>
          </div>
          <div className="v1-sideways-row v1-sideways-row--right">
            <span className="v1-sideways-word v1-sideways-word--outline">PREWEDDING</span>
            <span className="v1-sideways-word v1-sideways-word--solid">GUNUNG</span>
            <span className="v1-sideways-word v1-sideways-word--outline">POSTER</span>
            <span className="v1-sideways-word v1-sideways-word--solid">VISUAL</span>
            <span className="v1-sideways-word v1-sideways-word--outline">PREWEDDING</span>
          </div>
        </div>

        {/* 4. 6 PROYEK UTAMA: 3D Card Zoom */}
        <section id="karya" className="v1-projects" aria-labelledby="v1-projects-heading">
          <div className="v1-container">
            <div className="v1-section-head">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="02 / Karya Pilihan"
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

        {/* 5. D' ALAY CAFÉ: Fixed 3D Model */}
        <section id="dalay" className="v1-dalay" aria-labelledby="v1-dalay-heading">
          <div className="v1-container">
            <div className="v1-dalay-grid">
              <CupScene3D
                activeIndex={cupVariantIdx}
                scrollProgress={cupScrollProgress}
                onSelectIndex={setCupVariantIdx}
              />

              <div className="v1-dalay-steps">
                <div className="v1-dalay-intro">
                  <TextScramble
                    className="v1-eyebrow"
                    text="03 / Bisnis Kopi & Model 3D"
                    trigger="inView"
                    durationMs={500}
                  />
                  <h2 id="v1-dalay-heading" className="v1-h2" style={{ marginBottom: 14 }}>
                    <TextScramble text="D' Alay Café" trigger="inView" durationMs={520} />
                  </h2>
                  <p className="v1-lead" style={{ marginBottom: 18 }}>
                    Model 3D gelas ini sudah dirapikan ulang: tutup rapat ke bibir gelas, lapisan
                    kopi menyatu sampai atas tanpa celah, dan stiker maupun logo menempel lurus di
                    dinding gelas. Gulir atau pilih varian di bawah gelas.
                  </p>
                  <a href="/d-alay-cafe/" className="v1-btn-secondary">
                    Buka Web D&apos; Alay Café
                  </a>
                </div>

                {V1_COFFEE_VARIANTS.map((variant, idx) => (
                  <article
                    key={variant.slug}
                    className={`v1-dalay-step ${cupVariantIdx === idx ? 'is-active' : ''}`}
                    onClick={() => setCupVariantIdx(idx)}
                  >
                    <div className="v1-dalay-step-top">
                      <span>{variant.badge}</span>
                      <span>{variant.biji}</span>
                    </div>
                    <h3>{variant.displayName}</h3>
                    <p className="v1-dalay-quote">&ldquo;{variant.kalimat}&rdquo;</p>
                    <p className="v1-dalay-desc">{variant.cerita}</p>
                    <p className="v1-dalay-notes">Karakter rasa: {variant.rasa}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. TENTANG & ALAT: Pinned Heading */}
        <section id="tentang" className="v1-about" aria-labelledby="v1-about-heading">
          <div className="v1-container">
            <div className="v1-pinned-layout">
              <div className="v1-pinned-left">
                <TextScramble
                  className="v1-eyebrow"
                  text="04 / Tentang & Alat"
                  trigger="inView"
                  durationMs={480}
                />
                <h2 id="v1-about-heading" className="v1-h2">
                  Keahlian dan
                  <br />
                  cara kerja
                </h2>
                <p className="v1-pinned-copy">
                  Saya mahir CapCut, jago Alight Motion, familiar VS Code, aktif sebagai
                  videographer &amp; photographer, dan spesialis hati yang terluka.
                </p>
              </div>

              <div>
                <div className="v1-skill-list" role="list" aria-label="Daftar keahlian Immszkyy">
                  {V1_SKILLS.map((skill) => (
                    <div key={skill.id} className="v1-skill-row" role="listitem">
                      <span className="v1-mono" style={{ fontSize: 12, color: 'var(--v1-muted)', paddingTop: 10 }}>
                        {skill.index}
                      </span>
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
                      <div>
                        <div className="v1-skill-head">
                          <h3 className="v1-skill-name">{skill.name}</h3>
                          <span className="v1-skill-level">{skill.level}</span>
                        </div>
                        <p className="v1-skill-note">{skill.note}</p>
                      </div>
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

        {/* 7. ARSIP POSTER: Card Arc Carousel (strictly 7 posters, zero client logos) */}
        <section id="arsip" className="v1-arc-section" aria-labelledby="v1-arc-heading">
          <div className="v1-container">
            <div className="v1-section-head">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="05 / Arsip Poster"
                  trigger="inView"
                  durationMs={480}
                />
                <TextScramble
                  as="h2"
                  id="v1-arc-heading"
                  className="v1-h2"
                  text="Tujuh poster visual"
                  trigger="inView"
                  durationMs={580}
                />
              </div>
              <p className="v1-lead">
                Koleksi poster film pendek, grafis, dan produk yang tersimpan di arsip. Klik poster
                di tengah untuk melihat ukuran penuh.
              </p>
            </div>
          </div>

          <div className="v1-arc-viewport" role="region" aria-label="Carousel poster melengkung">
            {V1_POSTERS.map((poster, idx) => {
              const offset = idx - arcIndex;
              const absOffset = Math.abs(offset);
              const isCenter = offset === 0;
              const spreadX = offset * 215;
              const arcY = absOffset * absOffset * 20;
              const rotateDeg = offset * 7;
              const scale = isCenter ? 1 : Math.max(0.76, 1 - absOffset * 0.09);
              const opacity = absOffset > 3 ? 0 : isCenter ? 1 : Math.max(0.28, 0.85 - absOffset * 0.22);

              return (
                <button
                  key={poster.id}
                  type="button"
                  className={`v1-arc-card ${isCenter ? 'is-center' : ''}`}
                  style={{
                    transform: `translate3d(${spreadX}px, ${arcY}px, 0) rotate(${rotateDeg}deg) scale(${scale})`,
                    opacity,
                    zIndex: 20 - absOffset,
                    pointerEvents: absOffset > 3 ? 'none' : 'auto',
                  }}
                  onClick={() => {
                    if (isCenter) {
                      setModal({ kind: 'poster', index: idx });
                    } else {
                      arcDraggedRef.current = true;
                      setArcIndex(idx);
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

          <div className="v1-arc-controls">
            <button
              type="button"
              className="v1-icon-btn"
              aria-label="Poster sebelumnya"
              onClick={() => handleArcStep(-1)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span className="v1-mono" style={{ fontSize: 13, color: 'var(--v1-silver)', minWidth: 68, textAlign: 'center' }}>
              {String(arcIndex + 1).padStart(2, '0')} / {String(V1_POSTERS.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="v1-icon-btn"
              aria-label="Poster berikutnya"
              onClick={() => handleArcStep(1)}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 8. DI LUAR LAYAR: Layered Parallax */}
        <section id="di-luar-layar" className="v1-offscreen" aria-labelledby="v1-offscreen-heading">
          <div className="v1-container">
            <div className="v1-section-head">
              <div>
                <TextScramble
                  className="v1-eyebrow"
                  text="06 / Di Luar Layar"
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
                  text="07 / Kolaborasi"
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
              text="08 / Kontak"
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
