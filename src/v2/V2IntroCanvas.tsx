import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { V2_BRAND } from './v2-data';

const INTRO_STORAGE_KEY = 'v2_noir_intro_seen';

interface V2IntroCanvasProps {
  onIntroChange?: (active: boolean) => void;
}

interface BoxDims {
  w: number;
  h: number;
}

export function shouldPlayV2Intro(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // Ignore storage failures (private mode / restricted sandbox)
  }
}

export function V2IntroCanvas({ onIntroChange }: V2IntroCanvasProps) {
  const [visible, setVisible] = useState<boolean>(() => shouldPlayV2Intro());
  const [leaving, setLeaving] = useState(false);
  const [viewportDims, setViewportDims] = useState<BoxDims>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [dims, setDims] = useState<{ b1: BoxDims; b2: BoxDims; b3: BoxDims }>({
    b1: { w: 0, h: 0 },
    b2: { w: 0, h: 0 },
    b3: { w: 0, h: 0 },
  });

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const box1Ref = useRef<HTMLDivElement | null>(null);
  const box2Ref = useRef<HTMLDivElement | null>(null);
  const box3Ref = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const doneRef = useRef(false);

  const measureBoxes = useCallback(() => {
    const read = (el: HTMLDivElement | null): BoxDims => {
      if (!el) return { w: 0, h: 0 };
      return { w: Math.round(el.offsetWidth), h: Math.round(el.offsetHeight) };
    };
    setViewportDims({ w: window.innerWidth, h: window.innerHeight });
    setDims({
      b1: read(box1Ref.current),
      b2: read(box2Ref.current),
      b3: read(box3Ref.current),
    });
  }, []);

  const finishIntro = useCallback(
    (fast = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      markIntroSeen();
      setLeaving(true);
      onIntroChange?.(false);

      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = window.setTimeout(
        () => {
          setVisible(false);
        },
        fast ? 260 : 520
      );
    },
    [onIntroChange]
  );

  useEffect(() => {
    if (!visible) {
      onIntroChange?.(false);
      return;
    }

    onIntroChange?.(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    measureBoxes();

    const onResize = () => measureBoxes();
    window.addEventListener('resize', onResize, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureBoxes());
      if (box1Ref.current) ro.observe(box1Ref.current);
      if (box2Ref.current) ro.observe(box2Ref.current);
      if (box3Ref.current) ro.observe(box3Ref.current);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishIntro(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const hardTimeoutMs = isMobile ? 3100 : 6200;
    const fallbackTimer = window.setTimeout(() => finishIntro(false), hardTimeoutMs);

    const getCenter = (el: HTMLDivElement | null, fx = 0.5, fy = 0.5) => {
      if (!el) return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left + r.width * fx), y: Math.round(r.top + r.height * fy) };
    };

    const ctx = gsap.context(() => {
      const b1 = box1Ref.current;
      const b2 = box2Ref.current;
      const b3 = box3Ref.current;
      const cur = cursorRef.current;

      const startPos = { x: window.innerWidth * 0.14, y: window.innerHeight * 0.18 };
      const b1Start = getCenter(b1, 0.04, 0.08);
      const b1End = getCenter(b1, 0.96, 0.92);
      const b2Start = getCenter(b2, 0.04, 0.08);
      const b2End = getCenter(b2, 0.96, 0.92);
      const b3Start = getCenter(b3, 0.04, 0.08);
      const b3End = getCenter(b3, 0.96, 0.92);

      if (cur) {
        gsap.set(cur, { x: startPos.x, y: startPos.y, opacity: 1 });
      }
      if (b1) gsap.set(b1, { opacity: 0, scale: 0.92, transformOrigin: 'top left' });
      if (b2) gsap.set(b2, { opacity: 0, scale: 0.92, transformOrigin: 'top left' });
      if (b3) gsap.set(b3, { opacity: 0, scale: 0.92, transformOrigin: 'top left' });

      const tl = gsap.timeline({
        onComplete: () => finishIntro(false),
      });

      if (isMobile) {
        // Mobile timeline: <= 2.5s total
        tl.to(cur, { x: b1Start.x, y: b1Start.y, duration: 0.25, ease: 'power2.out' })
          .to(b1, { opacity: 1, scale: 1, duration: 0.65, ease: 'power3.out' }, '<')
          .to(cur, { x: b1End.x, y: b1End.y, duration: 0.65, ease: 'power3.out' }, '<')
          .to(cur, { x: b3Start.x, y: b3Start.y, duration: 0.2, ease: 'power2.inOut' })
          .to(b3, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, '<')
          .to(cur, { x: b3End.x, y: b3End.y, duration: 0.6, ease: 'power3.out' }, '<')
          .to({}, { duration: 0.2 });
      } else {
        // Desktop timeline: ~5.1s active + fade = ~5.6s total (within 5–7s target)
        tl.to(cur, { x: b1Start.x, y: b1Start.y, duration: 0.45, ease: 'power2.out' })
          .to(b1, { opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' }, '+=0.05')
          .to(cur, { x: b1End.x, y: b1End.y, duration: 0.95, ease: 'power3.out' }, '<')
          .to(cur, { x: b2Start.x, y: b2Start.y, duration: 0.35, ease: 'power2.inOut' })
          .to(b2, { opacity: 1, scale: 1, duration: 0.9, ease: 'power3.out' })
          .to(cur, { x: b2End.x, y: b2End.y, duration: 0.9, ease: 'power3.out' }, '<')
          .to(cur, { x: b3Start.x, y: b3Start.y, duration: 0.35, ease: 'power2.inOut' })
          .to(b3, { opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out' })
          .to(cur, { x: b3End.x, y: b3End.y, duration: 0.95, ease: 'power3.out' }, '<')
          .to({}, { duration: 0.35 });
      }
    }, overlayRef);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(fallbackTimer);
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      ro?.disconnect();
      ctx.revert();
    };
  }, [visible, measureBoxes, finishIntro, onIntroChange]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      className={`v2-intro${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Intro kanvas desain Immszkyy"
    >
      <div className="v2-intro-grid" aria-hidden="true" />

      <div className="v2-intro-topbar">
        <span className="v2-intro-meta" aria-hidden="true">
          CANVAS · {viewportDims.w} × {viewportDims.h} PX
        </span>
        <button
          type="button"
          className="v2-intro-skip"
          onClick={() => finishIntro(true)}
        >
          Skip intro
        </button>
      </div>

      <div className="v2-intro-stage" aria-hidden="true">
        <div className="v2-intro-layout">
          <div className="v2-intro-col-main">
            {/* Box 1: Brand block */}
            <div ref={box1Ref} className="v2-intro-box v2-intro-box-brand">
              <span className="v2-intro-handle v2-intro-handle-tl" />
              <span className="v2-intro-handle v2-intro-handle-tr" />
              <span className="v2-intro-handle v2-intro-handle-bl" />
              <span className="v2-intro-handle v2-intro-handle-br" />
              <span className="v2-intro-dim">
                {dims.b1.w} × {dims.b1.h} PX
              </span>
              <span className="v2-intro-word-solid">{V2_BRAND.displayBlock}</span>
            </div>

            {/* Box 2: Outline wordmark (desktop focus) */}
            <div ref={box2Ref} className="v2-intro-box v2-intro-box-outline">
              <span className="v2-intro-handle v2-intro-handle-tl" />
              <span className="v2-intro-handle v2-intro-handle-tr" />
              <span className="v2-intro-handle v2-intro-handle-bl" />
              <span className="v2-intro-handle v2-intro-handle-br" />
              <span className="v2-intro-dim">
                {dims.b2.w} × {dims.b2.h} PX
              </span>
              <span className="v2-intro-word-outline">{V2_BRAND.wordmark}</span>
            </div>
          </div>

          {/* Box 3: Portrait frame */}
          <div ref={box3Ref} className="v2-intro-box v2-intro-box-portrait">
            <span className="v2-intro-handle v2-intro-handle-tl" />
            <span className="v2-intro-handle v2-intro-handle-tr" />
            <span className="v2-intro-handle v2-intro-handle-bl" />
            <span className="v2-intro-handle v2-intro-handle-br" />
            <span className="v2-intro-dim">
              {dims.b3.w} × {dims.b3.h} PX
            </span>
            <div className="v2-intro-portrait-guides">
              <span className="v2-intro-guide-x" />
              <span className="v2-intro-guide-y" />
              <span className="v2-intro-portrait-label">01 / {V2_BRAND.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Animated monochrome cursor drawing the selection boxes */}
      <div ref={cursorRef} className="v2-intro-cursor" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M2.2 2.2L15.4 7.4L9.2 9.4L7.2 15.6L2.2 2.2Z"
            fill="#ffffff"
            stroke="#080808"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
        <span className="v2-intro-cursor-tag">{V2_BRAND.name}</span>
      </div>
    </div>
  );
}
