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
 * Keeps the exact main page layout/UI via v4.css visual rules (v4-snap-enabled +
 * v4-snap-desktop with scroll-snap disabled), and swaps ONLY the scroll engine from
 * forced page snapping to smooth Lenis + GSAP ScrollTrigger choreography.
 */
export function V1ScrollEngine() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('v4-snap-enabled', 'v4-snap-desktop');

    const updatePageHeight = () => {
      html.style.setProperty('--v4-page-h', `${window.innerHeight}px`);
    };
    updatePageHeight();
    window.addEventListener('resize', updatePageHeight, { passive: true });

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.matchMedia('(min-width: 769px)').matches;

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

    const ctx = gsap.context(() => {
      if (reduceMotion) return;

      // 1. Subtle parallax on inner hero wordmark & portrait (without moving #hero container)
      const heroWordmark = document.querySelector<HTMLElement>('#hero [data-build-slot="wordmark"]');
      if (heroWordmark) {
        gsap.to(heroWordmark, {
          y: -48,
          opacity: 0.72,
          ease: 'none',
          scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      const heroPortrait = document.querySelector<HTMLElement>('#hero [data-build-slot="portrait"]');
      if (heroPortrait) {
        gsap.to(heroPortrait, {
          y: 36,
          scale: 1.03,
          ease: 'none',
          scrollTrigger: {
            trigger: '#hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // 2. Pinned Tentang stage (desktop) while word-by-word reveal & skill zoom play cleanly
      if (isDesktop) {
        ScrollTrigger.create({
          trigger: '#tentang',
          start: 'top top',
          end: '+=460',
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
        });
      }

      // 3. Word-by-word / line-by-line reveal on Tentang statement
      const aboutWords = gsap.utils.toArray<HTMLElement>('.v2-about-text .v2-word');
      if (aboutWords.length) {
        gsap.fromTo(
          aboutWords,
          { opacity: 0.16, y: 12 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            stagger: 0.06,
            scrollTrigger: {
              trigger: '#tentang',
              start: 'top 74%',
              end: isDesktop ? 'top+=360 top' : 'center 48%',
              scrub: 0.45,
            },
          }
        );
      }

      // 4. 3D card zoom reveal on the inner skill frame (never transforming #helix-portfolio-root)
      const skillFrame = document.querySelector<HTMLElement>('#tentang .v2-skill-frame');
      if (skillFrame) {
        gsap.fromTo(
          skillFrame,
          { scale: 0.9, rotateX: 8, transformPerspective: 1100, opacity: 0.45 },
          {
            scale: 1,
            rotateX: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '#tentang',
              start: 'top 78%',
              end: isDesktop ? 'top+=280 top' : 'center 55%',
              scrub: 0.45,
            },
          }
        );
      }

      // 5. Subtle arc fan settle on skill badges
      const badges = gsap.utils.toArray<HTMLElement>('#tentang .v2-skill-badge');
      if (badges.length) {
        badges.forEach((badge, i) => {
          const offsetFromMid = i - Math.floor(badges.length / 2);
          gsap.fromTo(
            badge,
            {
              x: isDesktop ? Math.abs(offsetFromMid) * 16 : 0,
              rotate: isDesktop ? offsetFromMid * 2 : 0,
              opacity: 0.28,
            },
            {
              x: 0,
              rotate: 0,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '#tentang',
                start: `top ${80 - i * 4}%`,
                end: isDesktop ? `top+=${180 + i * 55} top` : `center ${58 - i * 3}%`,
                scrub: 0.4,
              },
            }
          );
        });
      }

      // 6. Contact word-by-word reveal + email char wave
      const contactWords = gsap.utils.toArray<HTMLElement>('.v2-contact-lead .v2-word');
      if (contactWords.length) {
        gsap.fromTo(
          contactWords,
          { opacity: 0.16, y: 12 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            stagger: 0.08,
            scrollTrigger: {
              trigger: '#kontak',
              start: 'top 82%',
              end: 'top 42%',
              scrub: 0.4,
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
            stagger: 0.028,
            scrollTrigger: {
              trigger: '#kontak',
              start: 'top 76%',
              end: 'top 38%',
              scrub: 0.4,
            },
          }
        );
      }

      // 7. Subtle one-shot Text Scramble on section labels
      ['#v2-about-label', '#v2-contact-label'].forEach((selector) => {
        const el = document.querySelector<HTMLElement>(selector);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 88%',
          once: true,
          onEnter: () => scrambleElement(el, 520),
        });
      });
    });

    const onRefresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', onRefresh, { once: true });
    window.addEventListener('immszkyy:intro-done', onRefresh, { once: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(onRefresh);
    }

    return () => {
      window.removeEventListener('resize', updatePageHeight);
      window.removeEventListener('load', onRefresh);
      window.removeEventListener('immszkyy:intro-done', onRefresh);
      ctx.revert();
      if (rafHandler) gsap.ticker.remove(rafHandler);
      lenis?.destroy();
      const win = window as unknown as { __v2Lenis?: Lenis | null };
      if (win.__v2Lenis === lenis) win.__v2Lenis = null;
      html.classList.remove('v4-snap-enabled', 'v4-snap-desktop');
      html.style.removeProperty('--v4-page-h');
    };
  }, []);

  return null;
}
