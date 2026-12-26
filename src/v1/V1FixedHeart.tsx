import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { HeartController, HeartPoseState } from './V1HeartScene3D';

gsap.registerPlugin(ScrollTrigger);

interface SectionRigPose {
  /** Horizontal offset relative to viewport center (vw) */
  xVw: number;
  /** Vertical offset relative to viewport center (vh) */
  yVh: number;
  scale: number;
  opacity: number;
  heart: HeartPoseState;
}

const POSES = {
  hero: {
    xVw: 30,
    yVh: -20,
    scale: 0.58,
    opacity: 0.9,
    heart: { rotX: 0.14, rotY: -0.45, rotZ: -0.08, bandageLift: 0, spin: 0 },
  },
  kategori: {
    xVw: 0,
    yVh: -4,
    scale: 0.92,
    opacity: 0.42,
    heart: { rotX: -0.06, rotY: 0.28, rotZ: 0.04, bandageLift: 0.15, spin: 0 },
  },
  tentang: {
    xVw: -30,
    yVh: 6,
    scale: 0.78,
    opacity: 0.78,
    heart: { rotX: 0.12, rotY: 0.56, rotZ: -0.05, bandageLift: 0.25, spin: 0 },
  },
  manifesto: {
    xVw: 0,
    yVh: 0,
    scale: 1.14,
    opacity: 0.36,
    heart: { rotX: 0.08, rotY: 0.0, rotZ: 0.0, bandageLift: 0.42, spin: 0.52 },
  },
  kontak: {
    xVw: 26,
    yVh: 4,
    scale: 0.88,
    opacity: 0.9,
    heart: { rotX: 0.04, rotY: -0.22, rotZ: 0.02, bandageLift: 0, spin: 0 },
  },
} as const satisfies Record<string, SectionRigPose>;

const MOBILE_POSES: readonly HeartPoseState[] = [
  POSES.hero.heart,
  POSES.kategori.heart,
  POSES.tentang.heart,
  POSES.kontak.heart,
];

function HeartSvgFallback() {
  return (
    <svg
      className="v1-heart-svg-fallback"
      viewBox="0 0 240 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="v1HeartGloss" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#3c3c42" />
          <stop offset="32%" stopColor="#141417" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
        <linearGradient id="v1HeartSpec" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M120 198 C102 178 24 128 24 72 C24 38 52 16 82 16 C100 16 113 26 120 38 C127 26 140 16 158 16 C188 16 216 38 216 72 C216 128 138 178 120 198 Z"
        fill="url(#v1HeartGloss)"
        stroke="rgba(237,237,237,0.22)"
        strokeWidth="2"
      />
      <path
        d="M52 72 C52 48 68 34 86 34 C72 44 64 58 64 74 C64 80 52 80 52 72 Z"
        fill="url(#v1HeartSpec)"
      />
      {/* Monochrome bandage tilted diagonally */}
      <g transform="translate(132 92) rotate(-28)">
        <rect x="-46" y="-15" width="92" height="30" rx="9" fill="#dcdce0" stroke="#85858b" strokeWidth="1.5" />
        <rect x="-17" y="-12" width="34" height="24" rx="4" fill="#f1f1f4" stroke="rgba(25,25,28,0.18)" strokeWidth="1" />
        <circle cx="-34" cy="-6" r="2" fill="rgba(25,25,28,0.3)" />
        <circle cx="-34" cy="6" r="2" fill="rgba(25,25,28,0.3)" />
        <circle cx="34" cy="-6" r="2" fill="rgba(25,25,28,0.3)" />
        <circle cx="34" cy="6" r="2" fill="rgba(25,25,28,0.3)" />
      </g>
    </svg>
  );
}

/**
 * 7. FIXED 3D MODEL (dogstudio.co)
 * Desktop: dynamically imports Three.js procedural glossy black heart + bandage
 * and transitions poses per section via ScrollTrigger.
 * Mobile: NO live WebGL — bakes 4 tiny 320px PNG poses once and crossfades them.
 * Fallback / reduced-motion: crisp monochrome SVG heart with bandage.
 */
export function V1FixedHeart() {
  const rigRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'desktop-3d' | 'mobile-baked' | 'svg'>('svg');
  const [bakedUrls, setBakedUrls] = useState<string[] | null>(null);
  const [activeMobilePose, setActiveMobilePose] = useState(0);

  // Step 1: Detect platform mode once (reduced-motion -> svg, desktop -> desktop-3d, mobile -> one-shot bake)
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setMode('svg');
      return;
    }

    const isDesktop = window.matchMedia('(min-width: 769px) and (pointer: fine)').matches;
    if (isDesktop) {
      setMode('desktop-3d');
      return;
    }

    let cancelled = false;
    const triggers: ScrollTrigger[] = [];

    import('./V1HeartScene3D')
      .then((mod) => {
        if (cancelled) return;
        const urls = mod.bakeHeartPoses(MOBILE_POSES);
        if (urls && urls.length === MOBILE_POSES.length) {
          setBakedUrls(urls);
          setMode('mobile-baked');
        } else {
          setMode('svg');
        }
      })
      .catch(() => {
        if (!cancelled) setMode('svg');
      });

    const sectionIds = ['#hero', '#v1-kategori', '#tentang', '#kontak'];
    sectionIds.forEach((sel, idx) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top 60%',
          end: 'bottom 40%',
          onEnter: () => setActiveMobilePose(idx),
          onEnterBack: () => setActiveMobilePose(idx),
        })
      );
    });

    return () => {
      cancelled = true;
      triggers.forEach((t) => t.kill());
    };
  }, []);

  // Step 2: Mount live Three.js heart strictly on desktop after canvas has committed
  useEffect(() => {
    if (mode !== 'desktop-3d') return;
    let cancelled = false;
    let controller: HeartController | null = null;
    const cleanups: Array<() => void> = [];

    import('./V1HeartScene3D')
      .then((mod) => {
        if (cancelled || !canvasRef.current || !rigRef.current) return;
        controller = mod.mountHeartScene(canvasRef.current);
        if (!controller) {
          setMode('svg');
          return;
        }

        const rig = rigRef.current;
        const syncSize = () => {
          const rect = rig.getBoundingClientRect();
          controller?.setSize(Math.max(120, rect.width), Math.max(120, rect.height));
        };
        syncSize();
        window.addEventListener('resize', syncSize, { passive: true });
        cleanups.push(() => window.removeEventListener('resize', syncSize));

        const poseState: SectionRigPose = {
          ...POSES.hero,
          heart: { ...POSES.hero.heart },
        };

        const applyState = () => {
          const xPx = (poseState.xVw / 100) * window.innerWidth;
          const yPx = (poseState.yVh / 100) * window.innerHeight;
          rig.style.transform = `translate3d(${xPx.toFixed(1)}px, ${yPx.toFixed(
            1
          )}px, 0) scale(${poseState.scale.toFixed(3)})`;
          rig.style.opacity = poseState.opacity.toFixed(3);
          controller?.setPose(poseState.heart);
        };
        applyState();

        const ctx = gsap.context(() => {
          const transitions: Array<{
            trigger: string;
            pose: SectionRigPose;
            start: string;
            end: string;
          }> = [
            { trigger: '#v1-kategori', pose: POSES.kategori, start: 'top 80%', end: 'top 20%' },
            { trigger: '#tentang', pose: POSES.tentang, start: 'top 80%', end: 'top 20%' },
            { trigger: '#v1-manifesto', pose: POSES.manifesto, start: 'top 80%', end: 'center 50%' },
            { trigger: '#kontak', pose: POSES.kontak, start: 'top 85%', end: 'top 30%' },
          ];

          transitions.forEach(({ trigger, pose, start, end }) => {
            const el = document.querySelector<HTMLElement>(trigger);
            if (!el) return;
            gsap.to(poseState, {
              xVw: pose.xVw,
              yVh: pose.yVh,
              scale: pose.scale,
              opacity: pose.opacity,
              ease: 'power2.inOut',
              scrollTrigger: {
                trigger: el,
                start,
                end,
                scrub: 0.6,
              },
              onUpdate: applyState,
            });
            gsap.to(poseState.heart, {
              rotX: pose.heart.rotX,
              rotY: pose.heart.rotY,
              rotZ: pose.heart.rotZ,
              bandageLift: pose.heart.bandageLift,
              spin: pose.heart.spin,
              ease: 'power2.inOut',
              scrollTrigger: {
                trigger: el,
                start,
                end,
                scrub: 0.6,
              },
              onUpdate: applyState,
            });
          });

          // Kontak bandage final "sticking" settle animation
          const kontakEl = document.querySelector<HTMLElement>('#kontak');
          if (kontakEl) {
            ScrollTrigger.create({
              trigger: kontakEl,
              start: 'top 55%',
              onEnter: () => {
                gsap.fromTo(
                  poseState.heart,
                  { bandageLift: 0.9 },
                  { bandageLift: 0, duration: 0.95, ease: 'bounce.out', onUpdate: applyState }
                );
              },
            });
          }
        });
        cleanups.push(() => ctx.revert());
        ScrollTrigger.refresh();
      })
      .catch(() => {
        if (!cancelled) setMode('svg');
      });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      controller?.dispose();
    };
  }, [mode]);

  const mobileRigStyle =
    mode === 'mobile-baked' || mode === 'svg'
      ? {
          transform:
            activeMobilePose === 0
              ? 'translate3d(24vw, -22vh, 0) scale(0.72)'
              : activeMobilePose === 1
                ? 'translate3d(0vw, 0vh, 0) scale(0.86)'
                : activeMobilePose === 2
                  ? 'translate3d(-22vw, 10vh, 0) scale(0.76)'
                  : 'translate3d(20vw, 12vh, 0) scale(0.82)',
          opacity: activeMobilePose === 1 ? 0.28 : 0.62,
          transition: 'transform 0.65s ease, opacity 0.5s ease',
        }
      : undefined;

  return (
    <div className="v1-heart-layer" aria-hidden="true">
      <div ref={rigRef} className="v1-heart-rig" style={mobileRigStyle}>
        {mode === 'desktop-3d' && (
          <canvas ref={canvasRef} className="v1-heart-canvas" />
        )}

        {mode === 'mobile-baked' && bakedUrls && (
          <div className="v1-heart-baked-wrap">
            {bakedUrls.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt=""
                width={320}
                height={320}
                className={`v1-heart-baked-img${idx === activeMobilePose ? ' is-active' : ''}`}
              />
            ))}
          </div>
        )}

        {mode === 'svg' && <HeartSvgFallback />}
      </div>
    </div>
  );
}
