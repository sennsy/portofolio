// D' Alay Café — Lenis + GSAP ScrollTrigger choreography (Gerbang C)

export function initScroll({ cupScene, onJourneyStep }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  let lenis = null;

  if (!reduceMotion && Lenis) {
    lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
    });
    if (gsap && ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  if (gsap && ScrollTrigger && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);

    // 1. Giant Roda Gerobak rotates strictly following scroll
    const wheel = document.getElementById('hero-wheel');
    if (wheel) {
      gsap.to(wheel, {
        rotation: 95,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
        },
      });
    }

    // 2. Hero 3D cup subtly rotates as user scrolls down
    if (cupScene) {
      ScrollTrigger.create({
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5,
        onUpdate: (self) => {
          cupScene.setScrollPose({
            rotY: -0.14 + self.progress * 0.95,
            tiltZ: self.progress * -0.045,
          });
        },
      });
    }

    // 3. Word-by-word reveal on detail quote paragraph (compositor only: opacity + transform)
    const storyEl = document.getElementById('detail-story');
    if (storyEl) {
      ScrollTrigger.create({
        trigger: '#detail',
        start: 'top 76%',
        once: true,
        onEnter: () => {
          const words = storyEl.querySelectorAll('.word');
          if (words.length) {
            gsap.fromTo(
              words,
              { opacity: 0.16, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.65,
                ease: 'power3.out',
                stagger: 0.045,
              }
            );
          }
        },
      });
    }

    // 4. Perjalanan Rasa circular text ring rotates & steps through 01 → 02 → 03 on desktop
    const ring = document.getElementById('journey-ring');
    const isDesktop = window.matchMedia('(min-width: 961px)').matches;
    if (ring) {
      gsap.to(ring, {
        rotation: 120,
        ease: 'none',
        scrollTrigger: {
          trigger: '#perjalanan-rasa',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
          onUpdate: (self) => {
            if (!onJourneyStep || !isDesktop) return;
            const idx = self.progress < 0.36 ? 0 : self.progress < 0.66 ? 1 : 2;
            onJourneyStep(idx);
          },
        },
      });
    }

    // 5. Gentle compositor-only reveals for Gerbang E sections
    const revealGroups = [
      { trigger: '#suasana', targets: '.suasana__item' },
      { trigger: '#papan-tulis', targets: '.papan-frame' },
      { trigger: '#tim', targets: '.tim-lead, .tim-server-row' },
    ];
    revealGroups.forEach(({ trigger, targets }) => {
      const trigEl = document.querySelector(trigger);
      const els = document.querySelectorAll(targets);
      if (!trigEl || !els.length) return;
      gsap.from(els, {
        opacity: 0,
        y: 18,
        duration: 0.65,
        ease: 'power3.out',
        stagger: 0.06,
        clearProps: 'opacity,transform',
        scrollTrigger: {
          trigger: trigEl,
          start: 'top 80%',
          once: true,
        },
      });
    });
  }

  return {
    lenis,
    scrollTo(target) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return;
      if (lenis) {
        lenis.scrollTo(el, { offset: -56, duration: 0.85 });
      } else {
        el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
    },
    stop() {
      if (lenis) lenis.stop();
    },
    start() {
      if (lenis) lenis.start();
    },
  };
}
