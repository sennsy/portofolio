import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_';

function scrambleElement(el: HTMLElement, durationMs = 520) {
  const original = el.dataset.scrambleText ?? el.textContent?.trim() ?? '';
  if (!original) return;
  el.dataset.scrambleText = original;
  el.setAttribute('aria-label', original);

  const start = performance.now();
  const len = original.length;

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / durationMs);
    const settled = Math.floor(progress * len);
    let next = '';
    for (let i = 0; i < len; i++) {
      const ch = original[i];
      if (ch === ' ' || i < settled) {
        next += ch;
      } else if (i < settled + 4) {
        next += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      } else {
        next += ch;
      }
    }
    el.textContent = next;
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = original;
    }
  };

  requestAnimationFrame(tick);
}

/**
 * Unwraps any previously created .v1-line-mask / .v1-line-inner wrappers so the
 * original .v2-word nodes sit directly inside the paragraph element again.
 */
function unwrapLineMasks(container: HTMLElement) {
  const masks = container.querySelectorAll<HTMLElement>('.v1-line-mask');
  if (!masks.length) return;
  const words: HTMLElement[] = [];
  masks.forEach((mask) => {
    mask.querySelectorAll<HTMLElement>('.v2-word').forEach((w) => words.push(w));
  });
  container.innerHTML = '';
  words.forEach((w, idx) => {
    container.appendChild(w);
    if (idx < words.length - 1) {
      container.appendChild(document.createTextNode(' '));
    }
  });
}

/**
 * Groups .v2-word spans into real rendered visual rows (by offsetTop) and wraps
 * each row in a crisp clip mask for the lusion.co-style line-by-line reveal.
 */
function buildLineMasks(container: HTMLElement): HTMLElement[] {
  unwrapLineMasks(container);
  const words = Array.from(container.querySelectorAll<HTMLElement>('.v2-word'));
  if (!words.length) return [];

  const rows: HTMLElement[][] = [];
  let currentRow: HTMLElement[] = [];
  let currentTop: number | null = null;

  words.forEach((word) => {
    const top = word.offsetTop;
    if (currentTop === null || Math.abs(top - currentTop) <= 8) {
      currentRow.push(word);
      if (currentTop === null) currentTop = top;
    } else {
      rows.push(currentRow);
      currentRow = [word];
      currentTop = top;
    }
  });
  if (currentRow.length) rows.push(currentRow);

  const inners: HTMLElement[] = [];
  const frag = document.createDocumentFragment();

  rows.forEach((rowWords) => {
    const mask = document.createElement('span');
    mask.className = 'v1-line-mask';

    const inner = document.createElement('span');
    inner.className = 'v1-line-inner';

    rowWords.forEach((w, idx) => {
      inner.appendChild(w);
      if (idx < rowWords.length - 1) {
        inner.appendChild(document.createTextNode(' '));
      }
    });

    mask.appendChild(inner);
    frag.appendChild(mask);
    inners.push(inner);
  });

  container.innerHTML = '';
  container.appendChild(frag);
  return inners;
}

/**
 * Keeps the exact main page layout/UI via v4.css visual rules (v4-snap-enabled +
 * v4-snap-desktop with scroll-snap disabled), and applies ONLY the first 5 scroll
 * effects from the reference video using smooth Lenis + GSAP ScrollTrigger:
 *   1. Layered Parallax (firewatchgame.com)
 *   2. Pinned Heading (lenis.dev)
 *   3. 3D Card Zoom (zentry.com)
 *   4. Line-by-line Reveal (lusion.co)
 *   5. Sideways Text (gsap.com)
 */
export function V1ScrollEngine() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('v4-snap-enabled', 'v4-snap-desktop', 'v1-scroll-fx');

    const updatePageHeight = () => {
      html.style.setProperty('--v4-page-h', `${window.innerHeight}px`);
    };
    updatePageHeight();
    window.addEventListener('resize', updatePageHeight, { passive: true });

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = () => window.matchMedia('(min-width: 769px)').matches;

    let lenis: Lenis | null = null;
    let rafHandler: ((time: number) => void) | null = null;

    if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
      lenis = new Lenis({
        lerp: 0.082,
        smoothWheel: true,
        syncTouch: false,
      });
      (window as unknown as { __v2Lenis?: Lenis | null }).__v2Lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      rafHandler = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafHandler);
      gsap.ticker.lagSmoothing(0);
    }

    const aboutTextEl = document.querySelector<HTMLElement>('.v2-about-text');
    const contactLeadEl = document.querySelector<HTMLElement>('.v2-contact-lead');

    let ctx: gsap.Context | null = null;
    let resizeTimer: number | undefined;
    let lastWidth = window.innerWidth;

    const setupScrollEffects = () => {
      ctx?.revert();
      if (aboutTextEl) unwrapLineMasks(aboutTextEl);
      if (contactLeadEl) unwrapLineMasks(contactLeadEl);

      if (reduceMotion) return;

      const desktop = isDesktop();

      // Prepare crisp visual line masks BEFORE creating ScrollTriggers
      const aboutLines = aboutTextEl ? buildLineMasks(aboutTextEl) : [];
      const contactLines = contactLeadEl ? buildLineMasks(contactLeadEl) : [];

      ctx = gsap.context(() => {
        // ============================================================
        // 1. LAYERED PARALLAX (firewatchgame.com)
        // Multiple foreground/mid/background layers moving at distinct speeds.
        // Never moves #hero or #helix-portfolio-root containers directly.
        // ============================================================
        const heroWordmark = document.querySelector<HTMLElement>('#hero [data-build-slot="wordmark"]');
        const heroPortrait = document.querySelector<HTMLElement>('#hero [data-build-slot="portrait"]');
        const heroLeftCol = document.querySelector<HTMLElement>('#hero [data-build-slot="left-col"]');
        const heroRightCol = document.querySelector<HTMLElement>('#hero [data-build-slot="right-col"]');

        if (heroWordmark) {
          gsap.to(heroWordmark, {
            y: desktop ? -96 : -54,
            scale: 0.95,
            opacity: 0.6,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.35,
            },
          });
        }

        if (heroPortrait) {
          gsap.to(heroPortrait, {
            y: desktop ? 74 : 42,
            scale: 1.09,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.35,
            },
          });
        }

        if (heroLeftCol) {
          gsap.to(heroLeftCol, {
            y: -120,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.3,
            },
          });
        }

        if (heroRightCol) {
          gsap.to(heroRightCol, {
            y: -64,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.3,
            },
          });
        }

        // Depth parallax on existing .v2-decor-layer images & words inside #tentang & #kontak
        const bindDepthLayers = (sectionSelector: string) => {
          const section = document.querySelector<HTMLElement>(sectionSelector);
          if (!section) return;
          const layers = section.querySelectorAll<HTMLElement>('.v2-decor-layer [data-speed]');
          layers.forEach((el, idx) => {
            const speed = parseFloat(el.dataset.speed || '1');
            const drift = parseFloat(el.dataset.drift || '0');
            const dir = idx % 2 === 0 ? 1 : -1;
            const travel = (desktop ? 150 : 75) * speed;

            gsap.fromTo(
              el,
              {
                y: travel * 0.45,
                x: dir * drift * -0.8,
                rotate: dir * (speed - 0.8) * 3,
              },
              {
                y: -travel * 0.65,
                x: dir * drift * 0.8,
                rotate: dir * (speed - 0.8) * -2,
                ease: 'none',
                scrollTrigger: {
                  trigger: section,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.5,
                },
              }
            );
          });
        };

        bindDepthLayers('#tentang');
        bindDepthLayers('#kontak');

        // ============================================================
        // 5. SIDEWAYS TEXT (gsap.com)
        // Scrub the existing native .v2-marquee-band horizontally with vertical scroll.
        // ============================================================
        const marqueeBand = document.querySelector<HTMLElement>('.v2-marquee-band');
        if (marqueeBand) {
          const rows = marqueeBand.querySelectorAll<HTMLElement>('.v2-marquee-row');
          rows.forEach((row) => {
            const track = row.querySelector<HTMLElement>('.v2-marquee-track');
            if (!track) return;
            const dir = row.dataset.marqueeDir === 'right' ? 'right' : 'left';
            const fromX = dir === 'left' ? 0 : -32;
            const toX = dir === 'left' ? -32 : 0;

            gsap.fromTo(
              track,
              { xPercent: fromX },
              {
                xPercent: toX,
                ease: 'none',
                scrollTrigger: {
                  trigger: marqueeBand,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.45,
                },
              }
            );
          });
        }

        // ============================================================
        // 2. PINNED HEADING (lenis.dev)
        // 3. 3D CARD ZOOM (zentry.com)
        // 4. LINE-BY-LINE REVEAL (lusion.co)
        // Combined cleanly on #tentang without changing layout or UI.
        // ============================================================
        const tentang = document.querySelector<HTMLElement>('#tentang');
        const skillFrame = document.querySelector<HTMLElement>('#tentang .v2-skill-frame');
        const badges = gsap.utils.toArray<HTMLElement>('#tentang .v2-skill-badge');

        if (tentang && desktop) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: tentang,
              start: 'top top',
              end: '+=1100',
              pin: true,
              pinSpacing: true,
              anticipatePin: 1,
              scrub: 0.65,
            },
          });

          // Effect 4: Masked line-by-line reveal on the pinned left column
          if (aboutLines.length) {
            gsap.set(aboutLines, { yPercent: 112, opacity: 0.08 });
            tl.to(
              aboutLines,
              {
                yPercent: 0,
                opacity: 1,
                ease: 'power3.out',
                duration: 0.45,
                stagger: 0.09,
              },
              0.02
            );
          }

          // Effect 3: Dramatic tilted 3D card zoom straightening flat into view
          if (skillFrame) {
            gsap.set(skillFrame, {
              transformPerspective: 1150,
              rotateX: 22,
              rotateY: -18,
              scale: 0.72,
              y: 88,
              opacity: 0.45,
            });
            tl.to(
              skillFrame,
              {
                rotateX: 0,
                rotateY: 0,
                scale: 1.04,
                y: 0,
                opacity: 1,
                ease: 'power2.out',
                duration: 0.56,
              },
              0
            );
            // Effect 2 continuation: while left heading stays pinned, right card column glides subtly past
            tl.to(
              skillFrame,
              {
                y: -36,
                scale: 1,
                ease: 'power1.inOut',
                duration: 0.44,
              },
              0.56
            );
          }

          // Subtle staggered emphasis on each skill row as the right column moves past the pinned heading
          if (badges.length) {
            gsap.set(badges, { opacity: 0.3, x: 18 });
            tl.to(
              badges,
              {
                opacity: 1,
                x: 0,
                ease: 'power2.out',
                duration: 0.34,
                stagger: 0.08,
              },
              0.12
            );
          }
        } else if (tentang) {
          // Mobile: smooth unpinned scroll triggers so nothing clips on small screens
          if (aboutLines.length) {
            gsap.fromTo(
              aboutLines,
              { yPercent: 110, opacity: 0.1 },
              {
                yPercent: 0,
                opacity: 1,
                ease: 'power3.out',
                stagger: 0.12,
                scrollTrigger: {
                  trigger: aboutTextEl,
                  start: 'top 86%',
                  end: 'top 42%',
                  scrub: 0.45,
                },
              }
            );
          }

          if (skillFrame) {
            gsap.fromTo(
              skillFrame,
              {
                transformPerspective: 1000,
                rotateX: 18,
                rotateY: -10,
                scale: 0.82,
                opacity: 0.45,
              },
              {
                rotateX: 0,
                rotateY: 0,
                scale: 1,
                opacity: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: skillFrame,
                  start: 'top 90%',
                  end: 'top 45%',
                  scrub: 0.5,
                },
              }
            );
          }

          if (badges.length) {
            gsap.fromTo(
              badges,
              { opacity: 0.3, y: 16 },
              {
                opacity: 1,
                y: 0,
                ease: 'power2.out',
                stagger: 0.08,
                scrollTrigger: {
                  trigger: skillFrame ?? tentang,
                  start: 'top 88%',
                  end: 'bottom 68%',
                  scrub: 0.45,
                },
              }
            );
          }
        }

        // Effect 4 (continued): Crisp masked line-by-line reveal on #kontak lead
        if (contactLines.length) {
          gsap.fromTo(
            contactLines,
            { yPercent: 112, opacity: 0.08 },
            {
              yPercent: 0,
              opacity: 1,
              ease: 'power3.out',
              stagger: 0.12,
              scrollTrigger: {
                trigger: '#kontak',
                start: 'top 82%',
                end: 'top 42%',
                scrub: 0.45,
              },
            }
          );
        }

        const emailChars = gsap.utils.toArray<HTMLElement>('.v2-email-chars .v2-char');
        if (emailChars.length) {
          gsap.fromTo(
            emailChars,
            { opacity: 0.14, y: 20 },
            {
              opacity: 1,
              y: 0,
              ease: 'power3.out',
              stagger: 0.025,
              scrollTrigger: {
                trigger: '#kontak',
                start: 'top 76%',
                end: 'top 38%',
                scrub: 0.4,
              },
            }
          );
        }

        // Subtle one-shot label scramble (kept from previous pass)
        ['#v2-about-label', '#v2-contact-label'].forEach((selector) => {
          const el = document.querySelector<HTMLElement>(selector);
          if (!el || el.dataset.scrambled === '1') return;
          ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              el.dataset.scrambled = '1';
              scrambleElement(el, 520);
            },
          });
        });
      });

      ScrollTrigger.refresh();
    };

    // Initial build after layout/fonts settle
    setupScrollEffects();

    const onRefresh = () => {
      setupScrollEffects();
    };

    const onResize = () => {
      const nextWidth = window.innerWidth;
      if (Math.abs(nextWidth - lastWidth) < 24) return;
      lastWidth = nextWidth;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        setupScrollEffects();
      }, 180);
    };

    window.addEventListener('load', onRefresh, { once: true });
    window.addEventListener('immszkyy:intro-done', onRefresh, { once: true });
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(onRefresh);
    }

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', updatePageHeight);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onRefresh);
      window.removeEventListener('immszkyy:intro-done', onRefresh);
      ctx?.revert();
      if (aboutTextEl) unwrapLineMasks(aboutTextEl);
      if (contactLeadEl) unwrapLineMasks(contactLeadEl);
      if (rafHandler) gsap.ticker.remove(rafHandler);
      lenis?.destroy();
      const win = window as unknown as { __v2Lenis?: Lenis | null };
      if (win.__v2Lenis === lenis) win.__v2Lenis = null;
      html.classList.remove('v4-snap-enabled', 'v4-snap-desktop', 'v1-scroll-fx');
      html.style.removeProperty('--v4-page-h');
    };
  }, []);

  return null;
}
