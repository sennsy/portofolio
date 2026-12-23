import React, { useEffect, useRef, useState } from 'react';

interface CursorSeed {
  id: string;
  label: string;
  baseX: number; // % of viewport width
  baseY: number; // % of viewport height
  ampX: number;
  ampY: number;
  speedX: number;
  speedY: number;
  phase: number;
}

const CURSOR_SEEDS: CursorSeed[] = [
  { id: 'c1', label: 'ART', baseX: 11, baseY: 22, ampX: 18, ampY: 14, speedX: 0.55, speedY: 0.42, phase: 0.0 },
  { id: 'c2', label: 'GRID', baseX: 88, baseY: 19, ampX: 20, ampY: 12, speedX: 0.48, speedY: 0.61, phase: 1.4 },
  { id: 'c3', label: 'TYPE', baseX: 8, baseY: 72, ampX: 16, ampY: 18, speedX: 0.41, speedY: 0.53, phase: 2.7 },
  { id: 'c4', label: 'LAYOUT', baseX: 90, baseY: 68, ampX: 22, ampY: 16, speedX: 0.58, speedY: 0.44, phase: 3.9 },
  { id: 'c5', label: 'PRINT', baseX: 52, baseY: 14, ampX: 24, ampY: 10, speedX: 0.37, speedY: 0.49, phase: 5.1 },
];

export function V2FloatingCursors() {
  const [enabled, setEnabled] = useState(false);
  const nodeRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pointerRef = useRef({ x: -9999, y: -9999 });
  const offsetsRef = useRef(CURSOR_SEEDS.map(() => ({ x: 0, y: 0 })));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqDesktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => setEnabled(mqDesktop.matches && !mqReduce.matches);
    sync();

    mqDesktop.addEventListener('change', sync);
    mqReduce.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqReduce.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let running = !document.hidden;
    let elapsed = 0;
    let lastTs = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
    };

    const onPointerLeave = () => {
      pointerRef.current.x = -9999;
      pointerRef.current.y = -9999;
    };

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const repelRadius = 150;

      for (let i = 0; i < CURSOR_SEEDS.length; i++) {
        const seed = CURSOR_SEEDS[i];
        const el = nodeRefs.current[i];
        if (!el) continue;

        const homeX = (seed.baseX / 100) * vw + Math.sin(elapsed * seed.speedX + seed.phase) * seed.ampX;
        const homeY = (seed.baseY / 100) * vh + Math.cos(elapsed * seed.speedY + seed.phase) * seed.ampY;

        let targetRepelX = 0;
        let targetRepelY = 0;

        const dx = homeX + offsetsRef.current[i].x - px;
        const dy = homeY + offsetsRef.current[i].y - py;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.01 && dist < repelRadius) {
          const force = (1 - dist / repelRadius) * 76;
          targetRepelX = (dx / dist) * force;
          targetRepelY = (dy / dist) * force;
        }

        const cur = offsetsRef.current[i];
        cur.x += (targetRepelX - cur.x) * 0.1;
        cur.y += (targetRepelY - cur.y) * 0.1;

        el.style.transform = `translate3d(${(homeX + cur.x).toFixed(1)}px, ${(homeY + cur.y).toFixed(1)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        running = false;
        if (rafId) window.cancelAnimationFrame(rafId);
      } else {
        running = true;
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (running) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="v2-cursors-layer" aria-hidden="true">
      {CURSOR_SEEDS.map((seed, idx) => (
        <div
          key={seed.id}
          ref={(el) => {
            nodeRefs.current[idx] = el;
          }}
          className="v2-floating-cursor"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 18 18"
            fill="none"
            className="v2-floating-cursor-arrow"
          >
            <path
              d="M2.2 2.2L15.4 7.4L9.2 9.4L7.2 15.6L2.2 2.2Z"
              fill="#ffffff"
              stroke="#080808"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
          <span className="v2-floating-cursor-tag">{seed.label}</span>
        </div>
      ))}
    </div>
  );
}
