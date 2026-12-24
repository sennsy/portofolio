// D' Alay Café — Lenis + GSAP ScrollTrigger Choreography (Video-matched beats)

export function initScroll({ cupScene, onJourneyStep, onOrbitStep }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  let lenis = null;

  if (!reduceMotion && Lenis) {
    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
    });
    if (gsap && ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(500, 33);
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
    const isDesktop = window.matchMedia('(min-width: 961px)').matches;

    // 1. Giant Roda Gerobak rotates strictly following scroll (video 00:04–00:08)
    const wheel = document.getElementById('hero-wheel');
    if (wheel) {
      gsap.to(wheel, {
        rotation: 96,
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

    // 3. Detail Hero polaroids & giant title parallax (video 00:13–00:15)
    const polTr = document.querySelector('.polaroid--tr');
    const polBr = document.querySelector('.polaroid--br');
    if (polTr) {
      gsap.to(polTr, {
        y: -44,
        rotation: 12,
        ease: 'none',
        scrollTrigger: { trigger: '#detail', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    }
    if (polBr) {
      gsap.to(polBr, {
        y: 36,
        rotation: -13,
        ease: 'none',
        scrollTrigger: { trigger: '#detail', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    }

    // 4. Word-by-word reveal on detail quote paragraph (video 00:16–00:18)
    const storyEl = document.getElementById('detail-story');
    if (storyEl) {
      ScrollTrigger.create({
        trigger: '#detail-story-sec',
        start: 'top 76%',
        once: true,
        onEnter: () => {
          const words = storyEl.querySelectorAll('.word');
          if (words.length) {
            gsap.fromTo(
              words,
              { opacity: 0.14, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.65,
                ease: 'power3.out',
                stagger: 0.042,
              }
            );
          }
        },
      });
    }

    // 5. Scattered Ingredients Orbit + Counter 01/04 -> 04/04 (video 00:25–00:34)
    const orbitSec = document.getElementById('komposisi-orbit');
    if (orbitSec) {
      ScrollTrigger.create({
        trigger: orbitSec,
        start: 'top 78%',
        end: 'bottom 22%',
        scrub: 0.55,
        onUpdate: (self) => {
          const words = orbitSec.querySelectorAll('.orbit-word');
          words.forEach((w, idx) => {
            const dir = idx % 2 === 0 ? 1 : -1;
            const xMove = (self.progress - 0.5) * 84 * dir;
            const yMove = (self.progress - 0.5) * -32 * (idx < 2 ? 1 : -0.7);
            gsap.set(w, { x: xMove, y: yMove });
          });
          if (onOrbitStep) {
            const step = Math.min(4, Math.max(1, Math.floor(self.progress * 4) + 1));
            onOrbitStep(step);
          }
        },
      });
    }

    // 6. Perjalanan Rasa circular text ring rotates & steps 01 -> 02 -> 03 (video 00:35–00:39)
    const ring = document.getElementById('journey-ring');
    if (ring) {
      gsap.to(ring, {
        rotation: 126,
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

    // 7. Horizontal Scroll-Pinned Big Panels on Desktop (video 00:46–00:53)
    const panelsViewport = document.querySelector('.panels-viewport');
    const panelsTrack = document.getElementById('panels-track');
    if (isDesktop && panelsViewport && panelsTrack) {
      const getMaxScroll = () => Math.max(0, panelsTrack.scrollWidth - window.innerWidth + 40);
      if (getMaxScroll() > 80) {
        panelsViewport.style.overflow = 'hidden';
        gsap.to(panelsTrack, {
          x: () => -getMaxScroll(),
          ease: 'none',
          scrollTrigger: {
            trigger: '#di-balik-meja',
            start: 'top top',
            end: () => `+=${getMaxScroll()}`,
            pin: true,
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });
      }
    }
  }

  return {
    lenis,
    scrollTo(target) {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return;
      if (lenis) {
        lenis.scrollTo(el, { offset: -54, duration: 0.9 });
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
