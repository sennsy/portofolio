import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface CinematicMotionOptions {
  rootRef: RefObject<HTMLElement | null>;
  depsKey: string;
  onActiveSection?: (sectionId: string) => void;
  paused?: boolean;
}

const SECTION_IDS = ['beranda', 'karya', 'tentang', 'layanan', 'arsip', 'kontak'];

export function useCinematicMotion({
  rootRef,
  depsKey,
  onActiveSection,
  paused = false,
}: CinematicMotionOptions) {
  const lenisRef = useRef<Lenis | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
    if (!lenisRef.current) return;
    if (paused) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [paused]);

  // Active chapter tracker via IntersectionObserver
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !onActiveSection) return;

    const sections = SECTION_IDS.map((id) =>
      document.getElementById(id)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          onActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-28% 0px -52% 0px',
        threshold: [0.05, 0.2, 0.45],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [rootRef, onActiveSection]);

  // One-time Lenis, hero entrance, scroll progress, manifesto scrub, workflow, and desktop cursor
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    if (reduceMotion) {
      root.querySelectorAll<HTMLElement>('.rw-scrub-word').forEach((el) => {
        el.style.setProperty('--wp', '1');
      });
      const progressBar = root.querySelector<HTMLElement>(
        '[data-scroll-progress]'
      );
      if (progressBar) progressBar.style.transform = 'scaleX(1)';
      const workflowBar = root.querySelector<HTMLElement>(
        '[data-workflow-progress]'
      );
      if (workflowBar) workflowBar.style.transform = 'scaleX(1)';
      return;
    }

    let lenis: Lenis | null = null;
    let tickFn: ((time: number) => void) | null = null;

    if (!isTouch) {
      lenis = new Lenis({
        lerp: 0.08,
        smoothWheel: true,
        wheelMultiplier: 0.92,
      });
      lenisRef.current = lenis;
      if (pausedRef.current) lenis.stop();

      lenis.on('scroll', ScrollTrigger.update);
      tickFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickFn);
      gsap.ticker.lagSmoothing(0);
    }

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]');
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href || href.length < 2) return;
      const el = document.getElementById(href.slice(1));
      if (!el) return;

      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(el, { offset: -64, duration: 0.95 });
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    root.addEventListener('click', handleAnchorClick);

    const ctx = gsap.context(() => {
      // Header reel scroll progress hairline
      const progressBar = root.querySelector<HTMLElement>(
        '[data-scroll-progress]'
      );
      if (progressBar) {
        gsap.fromTo(
          progressBar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.25,
            },
          }
        );
      }

      // Hero entrance (runs once on initial mount)
      const heroItems = root.querySelectorAll('[data-hero-enter]');
      if (heroItems.length) {
        gsap.fromTo(
          heroItems,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power4.out',
            stagger: 0.075,
            clearProps: 'transform',
          }
        );
      }

      // Subtle hero parallax
      const heroImg = root.querySelector<HTMLElement>('[data-hero-parallax]');
      if (heroImg) {
        gsap.to(heroImg, {
          yPercent: 9,
          ease: 'none',
          scrollTrigger: {
            trigger: '.rw-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 1.1,
            invalidateOnRefresh: true,
          },
        });
      }

      // Section fade reveals
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });

      // Scroll-scrubbed word-by-word reveal for manifesto (#tentang)
      const manifestoContainer = root.querySelector<HTMLElement>(
        '[data-word-scrub]'
      );
      if (manifestoContainer) {
        const words = Array.from(
          manifestoContainer.querySelectorAll<HTMLElement>('.rw-scrub-word')
        );
        const total = words.length;

        const applyProgress = (progress: number) => {
          for (let i = 0; i < total; i += 1) {
            const start = (i / total) * 0.82;
            const span = 0.22;
            const local = Math.min(1, Math.max(0, (progress - start) / span));
            words[i].style.setProperty('--wp', local.toFixed(3));
          }
        };

        applyProgress(0.08);

        ScrollTrigger.create({
          trigger: manifestoContainer,
          start: 'top 86%',
          end: 'bottom 44%',
          scrub: 0.6,
          onUpdate: (self) => applyProgress(self.progress),
        });
      }

      // Scroll progress timeline for 3-step workflow
      const workflow = root.querySelector<HTMLElement>('[data-workflow]');
      const workflowBar = root.querySelector<HTMLElement>(
        '[data-workflow-progress]'
      );
      if (workflow && workflowBar) {
        const steps = Array.from(
          workflow.querySelectorAll<HTMLElement>('[data-workflow-step]')
        );
        const updateSteps = (p: number) => {
          workflowBar.style.transform = `scaleX(${p.toFixed(3)})`;
          steps.forEach((step, idx) => {
            const threshold = idx / Math.max(1, steps.length - 0.1);
            step.classList.toggle('is-active', p >= threshold - 0.08);
          });
        };
        updateSteps(0.18);

        ScrollTrigger.create({
          trigger: workflow,
          start: 'top 82%',
          end: 'bottom 58%',
          scrub: 0.5,
          onUpdate: (self) => updateSteps(self.progress),
        });
      }
    }, root);

    // Subtle desktop inspection cursor badge
    let cleanupCursor: (() => void) | null = null;
    if (!isTouch) {
      const cursor = root.querySelector<HTMLElement>('[data-cursor]');
      const cursorLabel = cursor?.querySelector<HTMLElement>(
        '[data-cursor-label]'
      );
      if (cursor && cursorLabel) {
        const xTo = gsap.quickTo(cursor, 'x', {
          duration: 0.24,
          ease: 'power3.out',
        });
        const yTo = gsap.quickTo(cursor, 'y', {
          duration: 0.24,
          ease: 'power3.out',
        });

        const onPointerMove = (e: PointerEvent) => {
          xTo(e.clientX + 16);
          yTo(e.clientY + 16);
          const trigger = (e.target as HTMLElement | null)?.closest(
            '[data-inspect-label]'
          ) as HTMLElement | null;
          if (trigger && !pausedRef.current) {
            cursorLabel.textContent = trigger.dataset.inspectLabel || '';
            cursor.classList.add('is-visible');
          } else {
            cursor.classList.remove('is-visible');
          }
        };

        const onPointerLeave = () => {
          cursor.classList.remove('is-visible');
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('pointerleave', onPointerLeave);
        cleanupCursor = () => {
          window.removeEventListener('pointermove', onPointerMove);
          document.removeEventListener('pointerleave', onPointerLeave);
          cursor.classList.remove('is-visible');
        };
      }
    }

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad, { once: true });

    return () => {
      window.removeEventListener('load', onLoad);
      root.removeEventListener('click', handleAnchorClick);
      cleanupCursor?.();
      ctx.revert();
      if (tickFn) gsap.ticker.remove(tickFn);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [rootRef]);

  // Re-run only image reveals & ScrollTrigger refresh when category filter changes
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-image-reveal]').forEach((frame) => {
        const img = frame.querySelector('img');
        gsap.fromTo(
          frame,
          { clipPath: 'inset(0 0 100% 0)' },
          {
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.78,
            ease: 'power4.out',
            clearProps: 'clipPath',
            scrollTrigger: {
              trigger: frame,
              start: 'top 92%',
              once: true,
            },
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.04 },
            {
              scale: 1,
              duration: 0.9,
              ease: 'power4.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: frame,
                start: 'top 92%',
                once: true,
              },
            }
          );
        }
      });
    }, root);

    const rafId = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [rootRef, depsKey]);
}
