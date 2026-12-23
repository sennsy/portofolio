import React, { useEffect, useRef, useState } from 'react';

interface V2FloatingCursorsProps {
  introActive: boolean;
  filterKey: string;
}

type CursorRoleState = 'idle' | 'flying' | 'drawing' | 'releasing' | 'wandering';

interface BuilderCursor {
  id: string;
  label: string;
  x: number;
  y: number;
  state: CursorRoleState;
  targetEl: HTMLElement | null;
  stateStart: number;
  duration: number;
  fromX: number;
  fromY: number;
  // Aimless wander state
  wanderTargetX: number;
  wanderTargetY: number;
  wanderPauseUntil: number;
  wanderPhase: number;
  wanderSpeed: number;
  wanderDriftAmp: number;
  // Active wireframe dim readout
  lastW: number;
  lastH: number;
}

const CURSOR_CONFIGS = [
  { id: 'c1', label: 'LAYOUT', startX: 0.14, startY: 0.24, phase: 0.0, speed: 0.0095 },
  { id: 'c2', label: 'GRID', startX: 0.86, startY: 0.2, phase: 1.7, speed: 0.008 },
  { id: 'c3', label: 'TYPE', startX: 0.12, startY: 0.72, phase: 3.1, speed: 0.0072 },
  { id: 'c4', label: 'ART', startX: 0.85, startY: 0.68, phase: 4.6, speed: 0.0088 },
] as const;

const BUILD_TARGET_SELECTOR = [
  '.v2-cat-card',
  '.v2-section-head',
  '.v2-featured-card',
  '.v2-gallery-card',
  '.v2-about-statement',
  '.v2-skill-frame',
  '.v2-skill-row',
  '.v2-email-box',
  '.v2-contact-row',
  '.v2-footer-inner',
].join(', ');

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function V2FloatingCursors({ introActive, filterKey }: V2FloatingCursorsProps) {
  const [enabled, setEnabled] = useState(false);

  const cursorRefs = useRef<Array<HTMLDivElement | null>>([]);
  const boxRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dimRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pointerRef = useRef({ x: -9999, y: -9999 });
  const introActiveRef = useRef(introActive);
  introActiveRef.current = introActive;

  // Detect desktop fine-pointer non-reduced-motion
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

  // Whenever filter changes, immediately reveal newly mounted gallery cards so FLIP feels crisp
  useEffect(() => {
    if (!enabled) return;
    const cards = document.querySelectorAll<HTMLElement>('.v2-gallery-card');
    cards.forEach((card) => {
      card.dataset.v2Build = 'done';
      card.classList.add('v2-build-target', 'is-built');
    });
  }, [filterKey, enabled]);

  useEffect(() => {
    if (!enabled) {
      document.querySelector('.v2-root')?.classList.remove('v2-builder-active');
      return;
    }

    const root = document.querySelector<HTMLElement>('.v2-root');
    if (!root) return;
    root.classList.add('v2-builder-active');

    const vw0 = window.innerWidth;
    const vh0 = window.innerHeight;

    const cursors: BuilderCursor[] = CURSOR_CONFIGS.map((cfg) => ({
      id: cfg.id,
      label: cfg.label,
      x: vw0 * cfg.startX,
      y: vh0 * cfg.startY,
      state: 'idle',
      targetEl: null,
      stateStart: 0,
      duration: 500,
      fromX: vw0 * cfg.startX,
      fromY: vh0 * cfg.startY,
      wanderTargetX: randomBetween(vw0 * 0.08, vw0 * 0.92),
      wanderTargetY: randomBetween(vh0 * 0.1, vh0 * 0.88),
      wanderPauseUntil: 0,
      wanderPhase: cfg.phase,
      wanderSpeed: cfg.speed,
      wanderDriftAmp: randomBetween(18, 36),
      lastW: 0,
      lastH: 0,
    }));

    const queue: HTMLElement[] = [];
    const queuedSet = new WeakSet<HTMLElement>();
    let reachedBottom = false;
    let wanderingMode = false;
    let allBuilt = false;

    const targets = Array.from(root.querySelectorAll<HTMLElement>(BUILD_TARGET_SELECTOR));
    const totalTargets = targets.length;
    let builtCount = 0;

    const markElementBuilt = (el: HTMLElement) => {
      if (el.dataset.v2Build === 'done') return;
      el.dataset.v2Build = 'done';
      el.classList.add('is-built');
      builtCount += 1;
      if (builtCount >= totalTargets) {
        allBuilt = true;
      }
    };

    // Prepare targets: elements already above the fold start visible immediately
    // or queued lightly right after intro closes; elements below start ready to be built!
    targets.forEach((el) => {
      el.classList.add('v2-build-target');
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) {
        markElementBuilt(el);
      } else {
        el.dataset.v2Build = 'pending';
      }
    });

    const enqueue = (el: HTMLElement) => {
      if (el.dataset.v2Build === 'done' || queuedSet.has(el)) return;
      queuedSet.add(el);
      queue.push(el);
      // Keep build order naturally top-to-bottom as visitor scrolls
      queue.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (introActiveRef.current) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          if (el.dataset.v2Build !== 'done') {
            enqueue(el);
          }
          observer.unobserve(el);
        }
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.04 }
    );

    const observeRemaining = () => {
      const vh = window.innerHeight;
      targets.forEach((el) => {
        if (el.dataset.v2Build === 'done') return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0) {
          markElementBuilt(el);
        } else if (rect.top < vh * 0.98) {
          enqueue(el);
        } else {
          observer.observe(el);
        }
      });
    };

    let introReleased = false;

    const checkScrollBottom = () => {
      const doc = document.documentElement;
      const scrollBottom = window.scrollY + window.innerHeight;
      if (scrollBottom >= doc.scrollHeight - 90) {
        reachedBottom = true;
      }
      // Also fast-scroll safety: instantly finish anything scrolled completely past top
      for (let i = queue.length - 1; i >= 0; i--) {
        const el = queue[i];
        if (!el.isConnected || el.getBoundingClientRect().bottom < -40) {
          markElementBuilt(el);
          queue.splice(i, 1);
        }
      }
    };

    const onScroll = () => {
      if (!introActiveRef.current) {
        if (!introReleased) {
          introReleased = true;
          observeRemaining();
        }
        checkScrollBottom();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
    };

    const onPointerLeave = () => {
      pointerRef.current.x = -9999;
      pointerRef.current.y = -9999;
    };

    const hideBox = (idx: number) => {
      const box = boxRefs.current[idx];
      if (box) box.style.opacity = '0';
    };

    const showBox = (idx: number, x: number, y: number, w: number, h: number, opacity: number) => {
      const box = boxRefs.current[idx];
      if (!box) return;
      box.style.opacity = opacity.toFixed(3);
      box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      box.style.width = `${Math.max(4, w).toFixed(1)}px`;
      box.style.height = `${Math.max(4, h).toFixed(1)}px`;
    };

    const pickNextWanderTarget = (c: BuilderCursor, vw: number, vh: number, now: number) => {
      const padX = Math.min(90, vw * 0.08);
      const padY = Math.min(80, vh * 0.1);
      c.wanderTargetX = randomBetween(padX, vw - padX);
      c.wanderTargetY = randomBetween(padY, vh - padY);
      c.wanderPauseUntil = now + randomBetween(600, 2100);
    };

    let rafId = 0;
    let running = !document.hidden;
    let elapsed = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (introActiveRef.current) {
        // Keep builder cursors & boxes tucked away while the intro draws the hero
        for (let i = 0; i < cursors.length; i++) {
          const el = cursorRefs.current[i];
          if (el) el.style.opacity = '0';
          hideBox(i);
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (!introReleased) {
        introReleased = true;
        observeRemaining();
        checkScrollBottom();
      }

      // Check whether every active cursor is idle/wandering and nothing left to build
      const busyCount = cursors.filter(
        (c) => c.state === 'flying' || c.state === 'drawing' || c.state === 'releasing'
      ).length;

      if (queue.length === 0 && busyCount === 0 && (reachedBottom || allBuilt)) {
        wanderingMode = true;
      } else if (queue.length > 0) {
        wanderingMode = false;
      }

      // Assign queued elements to idle/wandering cursors
      for (let i = 0; i < cursors.length; i++) {
        const c = cursors[i];
        if ((c.state === 'idle' || c.state === 'wandering') && queue.length > 0) {
          let nextEl: HTMLElement | undefined;
          while (queue.length > 0 && !nextEl) {
            const candidate = queue.shift()!;
            if (candidate.isConnected && candidate.dataset.v2Build !== 'done') {
              const r = candidate.getBoundingClientRect();
              if (r.bottom < -20) {
                markElementBuilt(candidate);
              } else {
                nextEl = candidate;
              }
            }
          }

          if (nextEl) {
            c.targetEl = nextEl;
            c.state = 'flying';
            c.stateStart = now;
            // Speed up slightly if many elements are queued at once (e.g. jump nav)
            c.duration = queue.length > 4 ? 170 : 250;
            c.fromX = c.x;
            c.fromY = c.y;
            c.lastW = 0;
            c.lastH = 0;
            const el = cursorRefs.current[i];
            if (el) el.dataset.mode = 'building';
          }
        }
      }

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      for (let i = 0; i < cursors.length; i++) {
        const c = cursors[i];
        const cursorEl = cursorRefs.current[i];
        if (!cursorEl) continue;

        if (c.state === 'flying' && c.targetEl) {
          const rect = c.targetEl.getBoundingClientRect();
          if (!c.targetEl.isConnected || rect.bottom < -80) {
            markElementBuilt(c.targetEl);
            c.targetEl = null;
            c.state = 'idle';
            hideBox(i);
          } else {
            const rawT = Math.min(1, (now - c.stateStart) / c.duration);
            const t = easeInOutCubic(rawT);
            c.x = c.fromX + (rect.left - c.fromX) * t;
            c.y = c.fromY + (rect.top - c.fromY) * t;
            cursorEl.style.opacity = '0.92';
            hideBox(i);

            if (rawT >= 1) {
              c.state = 'drawing';
              c.stateStart = now;
              c.duration = queue.length > 4 ? 260 : 460;
              c.lastW = Math.round(rect.width);
              c.lastH = Math.round(rect.height);
              const dimEl = dimRefs.current[i];
              if (dimEl) dimEl.textContent = `${c.lastW} × ${c.lastH}`;
            }
          }
        } else if (c.state === 'drawing' && c.targetEl) {
          const rect = c.targetEl.getBoundingClientRect();
          if (!c.targetEl.isConnected || rect.bottom < -80) {
            markElementBuilt(c.targetEl);
            c.targetEl = null;
            c.state = 'idle';
            hideBox(i);
          } else {
            const rawT = Math.min(1, (now - c.stateStart) / c.duration);
            const t = easeOutCubic(rawT);
            const drawW = rect.width * t;
            const drawH = rect.height * t;
            c.x = rect.left + drawW;
            c.y = rect.top + drawH;

            cursorEl.style.opacity = '0.96';
            showBox(i, rect.left, rect.top, drawW, drawH, 0.85);

            const rw = Math.round(drawW);
            const rh = Math.round(drawH);
            if (Math.abs(rw - c.lastW) > 6 || Math.abs(rh - c.lastH) > 6 || rawT >= 1) {
              c.lastW = Math.round(rect.width * (rawT >= 1 ? 1 : t));
              c.lastH = Math.round(rect.height * (rawT >= 1 ? 1 : t));
              const dimEl = dimRefs.current[i];
              if (dimEl) dimEl.textContent = `${c.lastW} × ${c.lastH}`;
            }

            // Reveal the real element smoothly once frame is ~32% drawn
            if (rawT >= 0.32 && c.targetEl.dataset.v2Build !== 'done') {
              markElementBuilt(c.targetEl);
            }

            if (rawT >= 1) {
              markElementBuilt(c.targetEl);
              c.state = 'releasing';
              c.stateStart = now;
              c.duration = 260;
            }
          }
        } else if (c.state === 'releasing' && c.targetEl) {
          const rect = c.targetEl.getBoundingClientRect();
          const rawT = Math.min(1, (now - c.stateStart) / c.duration);
          showBox(i, rect.left, rect.top, rect.width, rect.height, 0.85 * (1 - rawT));
          c.x += (rect.right + 10 - c.x) * 0.16;
          c.y += (rect.bottom + 8 - c.y) * 0.16;
          cursorEl.style.opacity = '0.82';

          if (rawT >= 1) {
            hideBox(i);
            c.targetEl = null;
            c.state = wanderingMode ? 'wandering' : 'idle';
            if (wanderingMode) {
              pickNextWanderTarget(c, vw, vh, now);
            }
          }
        } else {
          hideBox(i);
          if (wanderingMode) {
            // Aimless wandering after everything / bottom is reached
            c.state = 'wandering';
            cursorEl.dataset.mode = 'wandering';

            const distToTarget = Math.hypot(c.wanderTargetX - c.x, c.wanderTargetY - c.y);
            if (distToTarget < 16) {
              if (now >= c.wanderPauseUntil) {
                pickNextWanderTarget(c, vw, vh, now);
              } else {
                // Soft hesitant sway while pausing aimlessly
                c.x += Math.sin(elapsed * 1.1 + c.wanderPhase) * 0.18;
                c.y += Math.cos(elapsed * 0.9 + c.wanderPhase) * 0.16;
              }
            } else {
              // Lazy curved drift toward random waypoint
              const curveX = Math.sin(elapsed * 0.65 + c.wanderPhase) * 0.35;
              const curveY = Math.cos(elapsed * 0.52 + c.wanderPhase) * 0.3;
              c.x += (c.wanderTargetX - c.x) * c.wanderSpeed + curveX;
              c.y += (c.wanderTargetY - c.y) * c.wanderSpeed + curveY;
            }

            // Gently step aside from real mouse cursor
            const dx = c.x - px;
            const dy = c.y - py;
            const distMouse = Math.hypot(dx, dy);
            if (distMouse > 0.1 && distMouse < 130) {
              const push = (1 - distMouse / 130) * 2.2;
              c.x += (dx / distMouse) * push;
              c.y += (dy / distMouse) * push;
            }

            // Clamp safely inside viewport bounds
            c.x = Math.max(20, Math.min(vw - 44, c.x));
            c.y = Math.max(20, Math.min(vh - 36, c.y));
            cursorEl.style.opacity = '0.46';
          } else {
            // Standby hover near edges while waiting for next scroll batch
            cursorEl.dataset.mode = 'standby';
            const seed = CURSOR_CONFIGS[i];
            const homeX = vw * seed.startX + Math.sin(elapsed * 0.55 + c.wanderPhase) * 20;
            const homeY = vh * seed.startY + Math.cos(elapsed * 0.45 + c.wanderPhase) * 16;
            c.x += (homeX - c.x) * 0.06;
            c.y += (homeY - c.y) * 0.06;
            cursorEl.style.opacity = '0.52';
          }
        }

        cursorEl.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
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

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (running) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      root.classList.remove('v2-builder-active');
      targets.forEach((el) => {
        el.classList.remove('v2-build-target', 'is-built');
        delete el.dataset.v2Build;
      });
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="v2-cursors-layer" aria-hidden="true">
      {/* Live selection wireframe boxes drawn by builder cursors */}
      {CURSOR_CONFIGS.map((seed, idx) => (
        <div
          key={`box-${seed.id}`}
          ref={(el) => {
            boxRefs.current[idx] = el;
          }}
          className="v2-builder-box"
        >
          <span className="v2-builder-handle v2-builder-handle-tl" />
          <span className="v2-builder-handle v2-builder-handle-tr" />
          <span className="v2-builder-handle v2-builder-handle-bl" />
          <span className="v2-builder-handle v2-builder-handle-br" />
          <span
            ref={(el) => {
              dimRefs.current[idx] = el;
            }}
            className="v2-builder-dim"
          />
        </div>
      ))}

      {/* Builder cursors */}
      {CURSOR_CONFIGS.map((seed, idx) => (
        <div
          key={seed.id}
          ref={(el) => {
            cursorRefs.current[idx] = el;
          }}
          className="v2-floating-cursor"
          data-mode="standby"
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
