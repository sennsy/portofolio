/* =====================================================================
   INTERACTIVE LANYARD ID CARD
   Pure Canvas 2D + vanilla JS. No external libraries.
   Optimized: cached layout metrics (0 per-frame reflow), offscreen
   card+shadow caching, single-pass ribbon rendering, and automatic
   viewport/visibility rAF pausing.
   ===================================================================== */

import cardImgUrl from './assets/card.webp';
import logoImgUrl from './assets/logo.webp';
import ringImgUrl from './assets/ring.webp';

const canvas = document.getElementById('lanyardCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const containerEl = document.querySelector('.container');
const wrapperEl = document.querySelector('.hero-image-wrapper');
const hint = document.getElementById('hint');

const cardImg = new Image();
cardImg.decoding = 'async';
cardImg.src = cardImgUrl;

const logoImg = new Image();
logoImg.decoding = 'async';
logoImg.src = logoImgUrl;

const ringImg = new Image();
ringImg.decoding = 'async';
ringImg.src = ringImgUrl;

/* ---------------------------------------------------------------------
   1. SETUP & CONFIG
   --------------------------------------------------------------------- */

let width = 0, height = 0, dpr = 1;
let cachedAnchorX = 0;

const GRAVITY = 0.62;
const DAMPING = 0.985;
const CONSTRAINT_ITERATIONS = 10;
const ROPE_SEGMENTS = 7;

let CARD_W = 0, CARD_H = 0, SEG_LEN = 24, ANCHOR_REST_Y = -45;

let points = [];
let segLens = [];
let HOOK_INDEX = ROPE_SEGMENTS - 1;
let BOB_INDEX = ROPE_SEGMENTS;

let introStartTime = null;
const INTRO_DURATION = 950;

// Offscreen buffer holding the pre-rendered card + drop shadow so
// we avoid recomputing a 26px Gaussian shadow blur every frame.
const CARD_SHADOW_PAD = 44;
let cardBuffer = null;
let cardBufferReady = false;

function buildCardBuffer() {
  if (!CARD_W || !CARD_H || !cardImg.complete || cardImg.naturalWidth === 0) {
    cardBufferReady = false;
    return;
  }
  const pad = CARD_SHADOW_PAD;
  const bw = Math.ceil((CARD_W + pad * 2) * dpr);
  const bh = Math.ceil((CARD_H + pad * 2) * dpr);
  if (!cardBuffer) cardBuffer = document.createElement('canvas');
  cardBuffer.width = bw;
  cardBuffer.height = bh;
  const bctx = cardBuffer.getContext('2d');
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bctx.clearRect(0, 0, CARD_W + pad * 2, CARD_H + pad * 2);
  bctx.shadowColor = 'rgba(0,0,0,0.55)';
  bctx.shadowBlur = 26;
  bctx.shadowOffsetY = 14;
  bctx.drawImage(cardImg, pad, pad, CARD_W, CARD_H);
  cardBufferReady = true;
}

cardImg.addEventListener('load', buildCardBuffer);

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function resize() {
  if (!canvas || !ctx || !containerEl) return;

  const isMobile = window.innerWidth <= 768;
  dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

  const rect = containerEl.getBoundingClientRect();
  width = rect.width;
  height = rect.height;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  CARD_H = isMobile
    ? Math.max(260, Math.min(340, height * 0.42))
    : Math.max(400, Math.min(560, height * 0.60));
  CARD_W = CARD_H * 0.62;
  SEG_LEN = Math.max(18, Math.min(30, height * 0.035));

  if (wrapperEl) {
    const wrapperRect = wrapperEl.getBoundingClientRect();
    cachedAnchorX = wrapperRect.left - rect.left + wrapperRect.width / 2;
    ANCHOR_REST_Y = isMobile ? (wrapperRect.top - rect.top) + 20 : -45;
  } else {
    cachedAnchorX = width / 2;
    ANCHOR_REST_Y = -45;
  }

  if (segLens.length === ROPE_SEGMENTS) {
    for (let i = 0; i < ROPE_SEGMENTS - 1; i++) segLens[i] = SEG_LEN;
    segLens[ROPE_SEGMENTS - 1] = CARD_H;
  }

  buildCardBuffer();
}

/* ---------------------------------------------------------------------
   2. ROPE MODEL
   --------------------------------------------------------------------- */

function buildChain() {
  points = [];
  segLens = [];

  const startX = cachedAnchorX;
  const startY = -Math.max(260, height * 0.35);

  for (let i = 0; i < ROPE_SEGMENTS; i++) {
    const swingKick = -70 * (i / ROPE_SEGMENTS);
    const x = startX + swingKick;
    const y = startY + i * SEG_LEN;
    points.push({ x, y, oldx: x, oldy: y, pinned: i === 0 });
    if (i > 0) segLens.push(SEG_LEN);
  }
  HOOK_INDEX = ROPE_SEGMENTS - 1;

  const bobKick = -90;
  const hook = points[HOOK_INDEX];
  const bobX = hook.x + bobKick * 0.3;
  const bobY = hook.y + CARD_H * 0.60;
  points.push({ x: bobX, y: bobY, oldx: bobX, oldy: bobY, pinned: false });
  segLens.push(CARD_H);
  BOB_INDEX = points.length - 1;

  introStartTime = performance.now();
}

function integrate(now) {
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.pinned || p === dragged) continue;
    const localDamping = DAMPING - i * 0.002;
    const vx = (p.x - p.oldx) * localDamping;
    const vy = (p.y - p.oldy) * localDamping;
    p.oldx = p.x;
    p.oldy = p.y;
    p.x += vx + Math.sin(now * 0.001 + i * 0.6) * 0.03;
    p.y += vy + GRAVITY;
  }
}

function anchorY(now) {
  if (introStartTime === null) return ANCHOR_REST_Y;
  const t = Math.min(1, (now - introStartTime) / INTRO_DURATION);
  const startY = -Math.max(260, height * 0.35);
  return startY + (ANCHOR_REST_Y - startY) * easeOutCubic(t);
}

function satisfyConstraints(now) {
  const ax = cachedAnchorX;
  const ay = anchorY(now);
  const lenMinusOne = points.length - 1;

  for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
    for (let i = 0; i < lenMinusOne; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const restLen =
        segLens[i] *
        (1 + Math.min(0.015, Math.abs(p1.y - p2.y) * 0.00008));
      const stiffness = 1 - (i / HOOK_INDEX) * 0.25;

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
      const diff = (dist - restLen) / dist;

      const p1Locked = p1.pinned || p1 === dragged;
      const p2Locked = p2.pinned || p2 === dragged;
      if (p1Locked && p2Locked) continue;

      const offX = dx * 0.5 * diff * stiffness;
      const offY = dy * 0.5 * diff * stiffness;

      if (!p1Locked) { p1.x += offX; p1.y += offY; }
      if (!p2Locked) { p2.x -= offX; p2.y -= offY; }
    }
    points[0].x = ax;
    points[0].y = ay;
  }
}

/* ---------------------------------------------------------------------
   3. INPUT HANDLING (drag with released momentum)
   --------------------------------------------------------------------- */

let dragged = null;
let pointer = { x: 0, y: 0 };
let dragOffset = { x: 0, y: 0 };
let cardCorners = null;

function getPointer(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  const cy = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
  return { x: cx, y: cy };
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function onPointerDown(e) {
  if (!points.length) return;
  const p = getPointer(e);
  pointer = p;

  if (cardCorners && pointInPolygon(p.x, p.y, cardCorners)) {
    dragged = points[BOB_INDEX];
    dragOffset.x = p.x - dragged.x;
    dragOffset.y = p.y - dragged.y;
  } else {
    let best = null, bestDist = 34;
    for (let i = 1; i < points.length; i++) {
      const d = Math.hypot(points[i].x - p.x, points[i].y - p.y);
      if (d < bestDist) { bestDist = d; best = points[i]; }
    }
    dragged = best;
    if (dragged) {
      dragOffset.x = p.x - dragged.x;
      dragOffset.y = p.y - dragged.y;
    }
  }

  if (dragged) {
    canvas.classList.add('dragging');
    if (hint) hint.style.opacity = '0';
    e.preventDefault();
  }
}

function onPointerMove(e) {
  if (!dragged) return;
  pointer = getPointer(e);
  e.preventDefault();
}

function onPointerUp() {
  if (!dragged) return;
  dragged = null;
  canvas.classList.remove('dragging');
}

if (canvas) {
  canvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove, { passive: false });
  window.addEventListener('mouseup', onPointerUp, { passive: true });
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  window.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp, { passive: true });
}

function applyDrag() {
  if (!dragged) return;
  dragged.oldx = dragged.x;
  dragged.oldy = dragged.y;
  dragged.x = pointer.x - dragOffset.x;
  dragged.y = pointer.y - dragOffset.y;
}

/* ---------------------------------------------------------------------
   4. RENDERING (single-pass ribbon + cached card shadow buffer)
   --------------------------------------------------------------------- */

function drawLanyard() {
  const LAN_W = 45;
  const halfW = LAN_W * 0.5;
  const left = [];
  const right = [];

  for (let i = 0; i <= HOOK_INDEX; i++) {
    const prev = points[Math.max(i - 1, 0)];
    const next = points[Math.min(i + 1, HOOK_INDEX)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * halfW;
    const ny = (dx / len) * halfW;

    left.push({ x: points[i].x + nx, y: points[i].y + ny });
    right.push({ x: points[i].x - nx, y: points[i].y - ny });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  ctx.fillStyle = '#242424';
  ctx.fill();

  if (logoImg.complete && logoImg.naturalWidth > 0) {
    let carried = 0;
    const LABEL_GAP = 30;
    let labelIndex = 0;
    const logoW = 26;
    const logoH = 12;

    for (let i = 0; i < HOOK_INDEX; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const segLength = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx) + Math.PI / 2;

      let d = carried;
      while (d < segLength) {
        if (labelIndex % 2 === 0) {
          const t = d / segLength;
          ctx.save();
          ctx.translate(a.x + dx * t, a.y + dy * t);
          ctx.rotate(angle);
          ctx.scale(-1, -1);
          ctx.drawImage(logoImg, -logoW / 2, -logoH / 2, logoW, logoH);
          ctx.restore();
        }
        labelIndex++;
        d += LABEL_GAP;
      }
      carried = d - segLength;
    }
  }

  ctx.restore();
}

function drawRing() {
  if (!ringImg.complete || ringImg.naturalWidth === 0) return;
  const hook = points[HOOK_INDEX];
  const w = 50;
  const h = 42;
  ctx.drawImage(ringImg, hook.x - w / 2, hook.y - h / 2 + 8, w, h);
}

function drawCard() {
  const hook = points[HOOK_INDEX];
  const bob = points[BOB_INDEX];
  const dx = bob.x - hook.x;
  const dy = bob.y - hook.y;
  const angle = Math.atan2(dy, dx) - Math.PI / 2;

  ctx.save();
  ctx.translate(hook.x, hook.y + 10);
  ctx.rotate(angle);

  if (cardBufferReady && cardBuffer) {
    const pad = CARD_SHADOW_PAD;
    ctx.drawImage(
      cardBuffer,
      -CARD_W / 2 - pad,
      -pad,
      CARD_W + pad * 2,
      CARD_H + pad * 2
    );
  } else if (cardImg.complete && cardImg.naturalWidth > 0) {
    buildCardBuffer();
    if (cardBufferReady && cardBuffer) {
      const pad = CARD_SHADOW_PAD;
      ctx.drawImage(
        cardBuffer,
        -CARD_W / 2 - pad,
        -pad,
        CARD_W + pad * 2,
        CARD_H + pad * 2
      );
    }
  }
  ctx.restore();

  const w = CARD_W, h = CARD_H;
  const ox = hook.x, oy = hook.y + 10;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const corner = (lx, ly) => ({
    x: ox + lx * cos - ly * sin,
    y: oy + lx * sin + ly * cos,
  });
  cardCorners = [
    corner(-w / 2, 0),
    corner(w / 2, 0),
    corner(w / 2, h),
    corner(-w / 2, h),
  ];
}

function render() {
  ctx.clearRect(0, 0, width, height);
  drawLanyard();
  drawRing();
  drawCard();
}

/* ---------------------------------------------------------------------
   5. MAIN LOOP (viewport + tab visibility aware)
   --------------------------------------------------------------------- */

let started = false;
let isInViewport = true;
let rafId = null;

function tick(now) {
  rafId = null;
  if (!isInViewport || document.hidden) return;
  applyDrag();
  integrate(now);
  satisfyConstraints(now);
  render();
  rafId = requestAnimationFrame(tick);
}

function resumeLoop() {
  if (started && isInViewport && !document.hidden && rafId === null) {
    rafId = requestAnimationFrame(tick);
  }
}

function pauseLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

if (canvas && 'IntersectionObserver' in window) {
  const canvasObserver = new IntersectionObserver((entries) => {
    isInViewport = entries[0].isIntersecting;
    if (isInViewport) resumeLoop();
    else pauseLoop();
  }, { rootMargin: '120px 0px' });
  canvasObserver.observe(canvas);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseLoop();
  else resumeLoop();
});

let resizeRaf = null;
window.addEventListener('resize', () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = null;
    if (started) resize();
  });
}, { passive: true });

window.startLanyard = function () {
  if (started || !canvas || !ctx) return;
  started = true;
  resize();
  buildChain();
  introStartTime = performance.now();
  resumeLoop();
};

if (window.__introFinished || !document.getElementById('intro')) {
  window.startLanyard();
}
