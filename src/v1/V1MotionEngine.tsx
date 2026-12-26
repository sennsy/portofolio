import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __v1Lenis?: Lenis | null;
  }
}

/**
 * Tahap 2 backdrop rendered inside #hero (behind #elias-hero-root) for
 * Firewatch-inspired Layered Parallax:
 *   (a) soft black-grey gradient + grain
 *   (b) 3 monochrome SVG mountain silhouettes + mist bands
 *   (c) giant outline text from existing words
 *   (e) floating gallery tiles from existing assets at varied depths
 */
export function V1HeroParallaxLayers() {
  return (
    <div className="v1-hero-parallax" aria-hidden="true">
      {/* (a) Gradient sky + grain */}
      <div className="v1-parallax-sky" data-v1-depth="0.12" data-v1-mouse="6" />
      <div className="v1-parallax-grain" />

      {/* (c) Giant monochrome outline text */}
      <div className="v1-parallax-outline-wrap" data-v1-depth="0.22" data-v1-mouse="12">
        <span className="v1-parallax-outline-word">CREATIVE</span>
        <span className="v1-parallax-outline-word">CINEMA</span>
      </div>

      {/* (b) Far mountain silhouette + mist */}
      <div className="v1-mountain-layer v1-mountain-far" data-v1-depth="0.18" data-v1-mouse="8">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M0 220 L140 120 L270 175 L430 68 L610 155 L780 92 L960 164 L1120 74 L1290 148 L1440 96 L1440 320 L0 320 Z"
            fill="#1f1f22"
          />
        </svg>
      </div>
      <div className="v1-mist-band v1-mist-far" data-v1-depth="0.26" data-v1-mouse="10" />

      {/* (b) Mid mountain silhouette + mist */}
      <div className="v1-mountain-layer v1-mountain-mid" data-v1-depth="0.34" data-v1-mouse="14">
        <svg viewBox="0 0 1440 280" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M0 190 L190 95 L360 165 L520 82 L690 178 L880 104 L1050 168 L1230 88 L1440 158 L1440 280 L0 280 Z"
            fill="#161618"
          />
        </svg>
      </div>
      <div className="v1-mist-band v1-mist-mid" data-v1-depth="0.42" data-v1-mouse="16" />

      {/* (b) Near mountain silhouette */}
      <div className="v1-mountain-layer v1-mountain-near" data-v1-depth="0.54" data-v1-mouse="18">
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M0 150 L210 72 L400 138 L610 66 L820 148 L1040 78 L1250 132 L1440 82 L1440 220 L0 220 Z"
            fill="#0d0d0f"
          />
        </svg>
      </div>

      {/* (e) Floating gallery tiles from existing repo assets */}
      <div className="v1-parallax-tiles">
        <div className="v1-parallax-tile v1-tile-1" data-v1-depth="0.38" data-v1-mouse="15" data-v1-rot="-7">
          <img
            src="/assets/aistudio/1798121411459_fbc5ceaf.jpg"
            alt=""
            width={896}
            height={1600}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="v1-parallax-tile v1-tile-2" data-v1-depth="0.5" data-v1-mouse="19" data-v1-rot="6">
          <img
            src="/assets/aistudio/1798119049538__1__e746cab5.jpg"
            alt=""
            width={1200}
            height={1600}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="v1-parallax-tile v1-tile-3" data-v1-depth="0.62" data-v1-mouse="18" data-v1-rot="5">
          <img
            src="/assets/aistudio/1798119656501_df0f42d0.png"
            alt=""
            width={900}
            height={1600}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="v1-parallax-tile v1-tile-4" data-v1-depth="0.46" data-v1-mouse="16" data-v1-rot="-5">
          <img
            src="/assets/agustusan-thumb.jpg"
            alt=""
            width={1920}
            height={1080}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      <div className="v1-hero-bottom-fade" />
    </div>
  );
}

/**
 * Tahap 2 scroll controller (isolated to /v1):
 *   - Lenis smooth scroll (desktop fine-pointer only; mobile stays native)
 *   - GSAP ScrollTrigger sync
 *   - Layered Parallax on #hero (scroll scrub + desktop mouse parallax <= 20px)
 *   - Sideways Text on #v1-sideways-band (2 opposing rows + tilted stickers + velocity drift)
 */
export function V1MotionEngine() {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const isDesktop = window.matchMedia('(min-width: 769px) and (pointer: fine)').matches;

    // 1. Desktop-only Lenis + ScrollTrigger wiring
    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;
    let currentVelocity = 0;

    if (isDesktop) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        syncTouch: false,
      });
      window.__v1Lenis = lenis;
      lenis.on('scroll', (e) => {
        currentVelocity = e.velocity || 0;
        ScrollTrigger.update();
      });
      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    // Smooth anchor navigation inside .v1-root when Lenis is active
    const onAnchorClick = (e: MouseEvent) => {
      if (!lenis) return;
      const target = e.target as HTMLElement | null;
      const link = target?.closest<HTMLAnchorElement>('.v1-root a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector<HTMLElement>(hash);
      if (!dest) return;
      e.preventDefault();
      lenis.scrollTo(dest, { offset: 0 });
    };
    document.addEventListener('click', onAnchorClick);

    const mouseCleanups: Array<() => void> = [];

    const ctx = gsap.context(() => {
      const hero = document.querySelector<HTMLElement>('#hero');

      // ============================================================
      // EFFECT 1: LAYERED PARALLAX (Hero)
      // ============================================================
      if (hero) {
        const amp = isDesktop ? 220 : 68;
        const depthEls = hero.querySelectorAll<HTMLElement>('[data-v1-depth]');

        depthEls.forEach((el) => {
          const depth = parseFloat(el.dataset.v1Depth || '0.3');
          const baseRot = parseFloat(el.dataset.v1Rot || '0');

          gsap.fromTo(
            el,
            { y: 0, rotate: baseRot },
            {
              y: depth * amp,
              rotate: baseRot ? baseRot + (baseRot > 0 ? 4 : -4) : 0,
              ease: 'none',
              scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.45,
              },
            }
          );
        });

        // Native Hero wordmark & portrait at distinct speeds (layer d)
        const wordmark = hero.querySelector<HTMLElement>('[data-build-slot="wordmark"]');
        if (wordmark) {
          gsap.to(wordmark, {
            y: isDesktop ? -84 : -30,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.4,
            },
          });
        }

        const portrait = hero.querySelector<HTMLElement>('[data-build-slot="portrait"]');
        if (portrait) {
          gsap.to(portrait, {
            y: isDesktop ? 56 : 22,
            scale: 1.04,
            ease: 'none',
            scrollTrigger: {
              trigger: hero,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.4,
            },
          });
        }

        // Desktop-only subtle mouse parallax (clamped <= 20px, compositor-only CSS translate vars)
        if (isDesktop) {
          const mouseEls = Array.from(hero.querySelectorAll<HTMLElement>('[data-v1-mouse]'));
          const movers = mouseEls.map((el) => {
            const maxPx = Math.min(20, parseFloat(el.dataset.v1Mouse || '10'));
            const state = { x: 0, y: 0 };
            const apply = () => {
              el.style.setProperty('--v1-mx', `${state.x.toFixed(2)}px`);
              el.style.setProperty('--v1-my', `${state.y.toFixed(2)}px`);
            };
            const qx = gsap.quickTo(state, 'x', { duration: 0.55, ease: 'power3.out', onUpdate: apply });
            const qy = gsap.quickTo(state, 'y', { duration: 0.55, ease: 'power3.out', onUpdate: apply });
            return { el, maxPx, qx, qy };
          });

          const onPointerMove = (ev: PointerEvent) => {
            if (ev.pointerType !== 'mouse') return;
            const rect = hero.getBoundingClientRect();
            const nx = ((ev.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
            const ny = ((ev.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
            const cx = Math.max(-1, Math.min(1, nx));
            const cy = Math.max(-1, Math.min(1, ny));

            movers.forEach(({ maxPx, qx, qy }) => {
              qx(cx * maxPx);
              qy(cy * (maxPx * 0.6));
            });
          };

          const onPointerLeave = () => {
            movers.forEach(({ qx, qy }) => {
              qx(0);
              qy(0);
            });
          };

          hero.addEventListener('pointermove', onPointerMove, { passive: true });
          hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
          mouseCleanups.push(() => {
            hero.removeEventListener('pointermove', onPointerMove);
            hero.removeEventListener('pointerleave', onPointerLeave);
            movers.forEach(({ el }) => {
              el.style.removeProperty('--v1-mx');
              el.style.removeProperty('--v1-my');
            });
          });
        }
      }

      // ============================================================
      // EFFECT 2: SIDEWAYS TEXT (Pita kata) + Velocity Skew + Stickers
      // ============================================================
      const band = document.querySelector<HTMLElement>('#v1-sideways-band');
      if (band) {
        const rows = band.querySelectorAll<HTMLElement>('.v1-sideways-row');
        const skewSetters: Array<(val: number) => void> = [];

        rows.forEach((row) => {
          const track = row.querySelector<HTMLElement>('.v1-sideways-track');
          if (!track) return;
          const dir = row.dataset.v1Dir === 'right' ? 'right' : 'left';
          const fromX = dir === 'left' ? 0 : -34;
          const toX = dir === 'left' ? -34 : 0;

          gsap.fromTo(
            track,
            { xPercent: fromX },
            {
              xPercent: toX,
              ease: 'none',
              scrollTrigger: {
                trigger: band,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.4,
                onUpdate: (self) => {
                  if (!lenis) {
                    currentVelocity = self.getVelocity() * 0.008;
                  }
                },
              },
            }
          );

          const quickSkew = gsap.quickTo(row, 'skewX', { duration: 0.35, ease: 'power3.out' });
          skewSetters.push((v: number) => {
            const clamped = Math.max(-4.5, Math.min(4.5, v * (dir === 'left' ? -0.35 : 0.35)));
            quickSkew(clamped);
          });
        });

        // Subtle floating motion for tilted sticker chips tied to scroll
        const stickers = band.querySelectorAll<HTMLElement>('.v1-sticker');
        stickers.forEach((sticker, idx) => {
          const dir = idx % 2 === 0 ? -1 : 1;
          gsap.fromTo(
            sticker,
            { x: dir * (isDesktop ? -44 : -18), y: dir * 10 },
            {
              x: dir * (isDesktop ? 44 : 18),
              y: dir * -12,
              ease: 'none',
              scrollTrigger: {
                trigger: band,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5,
              },
            }
          );
        });

        // Smooth velocity skew decay loop
        const velTick = () => {
          const v = currentVelocity;
          skewSetters.forEach((fn) => fn(v));
          currentVelocity *= 0.88;
          if (Math.abs(currentVelocity) < 0.01) currentVelocity = 0;
        };
        gsap.ticker.add(velTick);
        mouseCleanups.push(() => gsap.ticker.remove(velTick));
      }

      // ============================================================
      // EFFECT 5: PINNED HEADING (Tentang) + Active Midpoint Skill
      // Desktop: GSAP pin left heading while right column scrolls.
      // Mobile: no GSAP pin (CSS position: sticky handles it cleanly).
      // ============================================================
      const tentangGrid = document.querySelector<HTMLElement>('#tentang .v2-about-grid');
      const headingInner = document.querySelector<HTMLElement>('.v1-about-heading-inner');
      if (isDesktop && tentangGrid && headingInner) {
        ScrollTrigger.create({
          trigger: headingInner,
          start: 'top 112px',
          endTrigger: tentangGrid,
          end: 'bottom 58%',
          pin: true,
          pinSpacing: false,
          anticipatePin: 1,
        });
      }

      const skillBadges = Array.from(document.querySelectorAll<HTMLElement>('#tentang .v2-skill-badge'));
      if (skillBadges.length) {
        const updateActiveSkill = () => {
          const viewportMid = window.innerHeight * 0.5;
          let bestIdx = 0;
          let bestDist = Number.POSITIVE_INFINITY;
          skillBadges.forEach((badge, idx) => {
            const rect = badge.getBoundingClientRect();
            const center = rect.top + rect.height * 0.5;
            const dist = Math.abs(center - viewportMid);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = idx;
            }
          });
          skillBadges.forEach((badge, idx) => {
            badge.classList.toggle('is-v1-active', idx === bestIdx);
          });
        };

        updateActiveSkill();
        ScrollTrigger.create({
          trigger: '#tentang',
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: updateActiveSkill,
        });
        window.addEventListener('resize', updateActiveSkill, { passive: true });
        mouseCleanups.push(() => {
          window.removeEventListener('resize', updateActiveSkill);
        });
      }
    });

    const onRefresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', onRefresh, { once: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(onRefresh);
    }

    return () => {
      document.removeEventListener('click', onAnchorClick);
      window.removeEventListener('load', onRefresh);
      mouseCleanups.forEach((fn) => fn());
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      lenis?.destroy();
      if (window.__v1Lenis === lenis) window.__v1Lenis = null;
    };
  }, []);

  return null;
}
