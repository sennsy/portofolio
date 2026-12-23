// D' Alay Café — Main Application (Gerbang C–E: Loading, Hero, Detail, Perjalanan Rasa, Menu, Cerita, Suasana, Papan Tulis, Tim, Footer, Keranjang, QR)
import { createCupScene } from './scene-gelas.js';
import { initScroll } from './scroll.js';
import { formatRupiah, splitDisplayTitle, escapeHtml, initMenu } from './menu.js';
import { addToCart, onCartChange, initCartDrawer, openCartDrawer, closeCartDrawer } from './keranjang.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const SECTION_HASHES = new Set([
  'hero',
  'detail',
  'perjalanan-rasa',
  'menu',
  'cerita',
  'suasana',
  'papan-tulis',
  'tim',
  'kontak',
]);

const CHALKBOARD_QUOTES = [
  'Hujan hanya membasahi, bukan menyakiti.',
  'Dia hanya ingin ditemani, bukan ingin dimiliki.',
];

let menuData = null;
let bestSellers = [];
let activeBestIdx = 0;
let activeJourneyStep = 0;
let cupScene = null;
let scroller = null;
let toastTimer = 0;

function showToast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-show'), 2200);
}

function playSolidWipe(onMid) {
  const curtain = $('#wipe-curtain');
  const gsap = window.gsap;
  if (!curtain || reduceMotion || !gsap) {
    if (onMid) onMid();
    return;
  }
  const tl = gsap.timeline();
  tl.set(curtain, { yPercent: 100 })
    .to(curtain, { yPercent: 0, duration: 0.42, ease: 'power3.in' })
    .call(() => { if (onMid) onMid(); })
    .to(curtain, { yPercent: -100, duration: 0.56, ease: 'expo.out' });
}

function wrapStoryWords(text) {
  return String(text || '')
    .split(/\s+/)
    .map((w) => `<span class="word">${escapeHtml(w)}</span>`)
    .join(' ');
}

function buildRingText(item) {
  const pathEl = $('#journey-ring-text');
  if (!pathEl || !item || !item.perjalananRasa) return;
  const { awal, tengah, akhir } = item.perjalananRasa;
  const phrase = `${awal}  ·  ${tengah}  ·  ${akhir}  ·  `;
  pathEl.textContent = (phrase + phrase + phrase).toUpperCase();
}

function renderJourney(item) {
  if (!item || !item.perjalananRasa) return;
  const list = [
    { key: '01', label: 'Awal', val: item.perjalananRasa.awal },
    { key: '02', label: 'Tengah', val: item.perjalananRasa.tengah },
    { key: '03', label: 'Akhir', val: item.perjalananRasa.akhir },
  ];
  const stepsEl = $('#journey-steps');
  if (stepsEl) {
    stepsEl.innerHTML = list
      .map(
        (s, i) => `
        <button type="button" class="journey__step ${i === activeJourneyStep ? 'is-active' : ''}" data-jstep="${i}">
          <span class="journey__step-num">${s.key}</span>
          <span class="journey__step-label">${s.label}</span>
          <span class="journey__step-val">${escapeHtml(s.val)}</span>
        </button>`
      )
      .join('');
    $$('[data-jstep]').forEach((btn) => {
      btn.addEventListener('click', () => setJourneyStep(Number(btn.dataset.jstep)));
    });
  }
  const ingEl = $('#journey-ingredients');
  if (ingEl) {
    ingEl.innerHTML = (item.bahan || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('');
  }
  const titleEl = $('#journey-variant');
  if (titleEl) titleEl.textContent = item.displayName;
  buildRingText(item);
}

function setJourneyStep(idx) {
  activeJourneyStep = idx;
  $$('.journey__step').forEach((el, i) => {
    el.classList.toggle('is-active', i === idx);
  });
}

function renderDetail(item, animateWords = false) {
  if (!item) return;
  const parts = splitDisplayTitle(item.nama);
  const giantEl = $('#detail-giant');
  if (giantEl) {
    giantEl.innerHTML = `${escapeHtml(parts.first)} <em>${escapeHtml(parts.accent)}</em>`;
  }
  const kickerEl = $('#detail-kicker');
  if (kickerEl) {
    kickerEl.textContent = `${item.badge || 'Varian Kopi'} · ${item.biji}`;
  }
  const storyEl = $('#detail-story');
  if (storyEl) {
    storyEl.innerHTML = wrapStoryWords(item.kalimat);
    if (animateWords && window.gsap && !reduceMotion) {
      window.gsap.fromTo(
        storyEl.querySelectorAll('.word'),
        { opacity: 0.18, y: 10 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.03 }
      );
    }
  }
  if ($('#spec-biji')) $('#spec-biji').textContent = item.biji;
  if ($('#spec-komposisi')) $('#spec-komposisi').textContent = item.komposisi;
  if ($('#spec-rasa')) $('#spec-rasa').textContent = item.rasa;
  if ($('#detail-price')) $('#detail-price').textContent = formatRupiah(item.harga);
  if ($('#polaroid-origin')) $('#polaroid-origin').textContent = item.biji;
  if ($('#polaroid-note')) $('#polaroid-note').textContent = item.hasCream ? 'Lapisan krim lembut di atas' : 'Tanpa krim & tanpa susu';
  $('#detail-qr-link')?.setAttribute('href', `#${item.slug}`);

  $$('[data-detail-tab]').forEach((tab) => {
    const isAct = tab.dataset.detailTab === item.slug;
    tab.classList.toggle('is-active', isAct);
    tab.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });

  renderJourney(item);
}

function updateHero(index, animate = true) {
  if (!bestSellers.length) return;
  activeBestIdx = (index + bestSellers.length) % bestSellers.length;
  const current = bestSellers[activeBestIdx];
  const prev = bestSellers[(activeBestIdx - 1 + bestSellers.length) % bestSellers.length];
  const next = bestSellers[(activeBestIdx + 1) % bestSellers.length];

  const nameEl = $('#hero-variant-name');
  const priceEl = $('#hero-variant-price');
  const badgeEl = $('#hero-badge');

  const applyCopy = () => {
    if (nameEl) nameEl.textContent = current.displayName;
    if (priceEl) priceEl.textContent = `${formatRupiah(current.harga)} · ${current.rasa}`;
    if (badgeEl) badgeEl.textContent = current.badge || 'Best Seller';
  };

  if (animate && window.gsap && !reduceMotion && nameEl) {
    window.gsap.to(nameEl, {
      opacity: 0,
      y: -10,
      duration: 0.22,
      ease: 'power2.in',
      onComplete: () => {
        applyCopy();
        window.gsap.fromTo(
          nameEl,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out' }
        );
      },
    });
  } else {
    applyCopy();
  }

  const leftBtn = $('#flank-left');
  const rightBtn = $('#flank-right');
  if (leftBtn) {
    leftBtn.querySelector('span').textContent = prev.nama;
    leftBtn.dataset.jumpIdx = String((activeBestIdx - 1 + bestSellers.length) % bestSellers.length);
  }
  if (rightBtn) {
    rightBtn.querySelector('span').textContent = next.nama;
    rightBtn.dataset.jumpIdx = String((activeBestIdx + 1) % bestSellers.length);
  }

  $$('.hero__dot').forEach((dot, i) => {
    dot.classList.toggle('is-active', i === activeBestIdx);
    dot.setAttribute('aria-current', i === activeBestIdx ? 'true' : 'false');
  });

  if (cupScene) cupScene.setVariant(current);
  renderDetail(current, false);
}

// Direct Story Sheet for QR links (/d-alay-cafe/#gemati, etc.) and Cerita buttons across all 38 items
function findMenuItem(slug) {
  if (!menuData) return null;
  for (const cat of ['kopi', 'snack', 'just', 'paket']) {
    const found = (menuData[cat] || []).find((x) => x.slug === slug);
    if (found) return { item: found, cat };
  }
  return null;
}

function openStorySheet(slug) {
  const found = findMenuItem(slug);
  if (!found) return false;
  const { item, cat } = found;
  const isKopi = cat === 'kopi';

  const titleText = item.arabic
    ? `${item.displayName || item.nama} (${item.arabic})`
    : item.displayName || item.nama;
  $('#story-title').textContent = titleText;
  $('#story-biji').textContent = isKopi
    ? item.biji
    : cat === 'paket'
      ? 'Paket Bundling (Porsi Mini 150 ml)'
      : cat === 'just'
        ? "JUS't Segar"
        : 'Snack / Makanan Ringan';
  $('#story-komposisi').textContent = item.komposisi || item.isi || item.deskripsi || '—';
  $('#story-rasa').textContent = item.rasa || (cat === 'paket' ? 'Trio porsi paket/mini' : '—');
  $('#story-quote').textContent = item.kalimat || '';
  $('#story-price').textContent = formatRupiah(item.harga);
  $('#story-long').textContent = item.ceritaPanjang || '';

  const qrBox = $('.story-qr-box');
  if (qrBox) {
    qrBox.style.display = isKopi ? 'flex' : 'none';
  }
  if (isKopi) {
    const qrImg = $('#story-qr-img');
    if (qrImg) {
      qrImg.src = `./assets/qr/${item.slug}.svg`;
      qrImg.alt = `QR code untuk ${item.displayName}`;
    }
    const qrUrl = $('#story-qr-url');
    if (qrUrl) qrUrl.textContent = `https://www.immszky.my.id/d-alay-cafe/#${item.slug}`;
    const dlPng = $('#story-qr-png');
    const dlSvg = $('#story-qr-svg');
    if (dlPng) dlPng.href = `./assets/qr/${item.slug}.png`;
    if (dlSvg) dlSvg.href = `./assets/qr/${item.slug}.svg`;
  }

  $('#story-add-btn').onclick = () => {
    addToCart(item, 1);
    showToast(`${item.displayName || item.nama} ditambahkan ke keranjang`);
  };

  if (isKopi && cupScene) cupScene.setVariant(item);
  $('#story-sheet').classList.add('is-open');
  document.body.style.overflow = 'hidden';
  if (scroller) scroller.stop();
  return true;
}

function closeStorySheet() {
  const sheet = $('#story-sheet');
  if (!sheet || !sheet.classList.contains('is-open')) return;
  sheet.classList.remove('is-open');
  document.body.style.overflow = '';
  if (scroller) scroller.start();
  if (window.location.hash && !SECTION_HASHES.has(window.location.hash.replace(/^#/, ''))) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

function handleHashChange() {
  const slug = window.location.hash.replace(/^#/, '').trim();
  if (!slug || SECTION_HASHES.has(slug)) {
    closeStorySheet();
    return;
  }
  const opened = openStorySheet(slug);
  if (opened) $('#loader')?.classList.add('is-done');
}

function wireInteractions() {
  $('#hero-prev')?.addEventListener('click', () => updateHero(activeBestIdx - 1));
  $('#hero-next')?.addEventListener('click', () => updateHero(activeBestIdx + 1));

  $('#flank-left')?.addEventListener('click', (e) => updateHero(Number(e.currentTarget.dataset.jumpIdx)));
  $('#flank-right')?.addEventListener('click', (e) => updateHero(Number(e.currentTarget.dataset.jumpIdx)));

  $$('.hero__dot').forEach((dot) => {
    dot.addEventListener('click', () => updateHero(Number(dot.dataset.idx)));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('#cart-drawer')?.classList.contains('is-open')) {
        closeCartDrawer();
        scroller?.start();
        return;
      }
      if ($('#story-sheet')?.classList.contains('is-open')) {
        closeStorySheet();
        return;
      }
      $('#nav-drawer')?.classList.remove('is-open');
      return;
    }
    if ($('#story-sheet')?.classList.contains('is-open') || $('#cart-drawer')?.classList.contains('is-open')) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    const rect = $('#hero')?.getBoundingClientRect();
    if (rect && rect.bottom > 120 && rect.top < window.innerHeight * 0.6) {
      if (e.key === 'ArrowLeft') updateHero(activeBestIdx - 1);
      if (e.key === 'ArrowRight') updateHero(activeBestIdx + 1);
    }
  });

  const stage = $('#hero-stage');
  let startX = 0;
  let dragging = false;
  stage?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    startX = e.clientX;
    dragging = true;
  });
  stage?.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 42) updateHero(dx < 0 ? activeBestIdx + 1 : activeBestIdx - 1);
  });

  stage?.addEventListener('pointermove', (e) => {
    if (!cupScene || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    cupScene.setPointerParallax(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
  });
  stage?.addEventListener('pointerleave', () => cupScene?.setPointerParallax(0, 0));

  $('#hero-detail-btn')?.addEventListener('click', () => {
    playSolidWipe(() => scroller?.scrollTo('#detail'));
  });

  $$('[data-detail-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = bestSellers.findIndex((b) => b.slug === tab.dataset.detailTab);
      if (idx >= 0) {
        updateHero(idx, false);
        renderDetail(bestSellers[idx], true);
      }
    });
  });

  $('#detail-add-btn')?.addEventListener('click', () => {
    const item = bestSellers[activeBestIdx];
    if (!item) return;
    addToCart(item, 1);
    showToast(`${item.displayName} ditambahkan ke keranjang`);
  });

  $('#story-close-btn')?.addEventListener('click', closeStorySheet);
  $('#story-home-btn')?.addEventListener('click', closeStorySheet);

  // Full Cart Drawer (Gerbang D)
  $('#cart-btn')?.addEventListener('click', () => {
    scroller?.stop();
    openCartDrawer();
  });

  $('#promo-close')?.addEventListener('click', () => $('#promo-strip')?.classList.add('is-hidden'));

  $('#nav-open')?.addEventListener('click', () => $('#nav-drawer')?.classList.add('is-open'));
  $('#nav-close')?.addEventListener('click', () => $('#nav-drawer')?.classList.remove('is-open'));
  $$('.nav-drawer__links a').forEach((a) => {
    a.addEventListener('click', (e) => {
      $('#nav-drawer')?.classList.remove('is-open');
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        scroller?.scrollTo(href);
      }
    });
  });

  $$('.topbar__link, .footer__nav a, .footer__btns a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        scroller?.scrollTo(href);
      }
    });
  });

  $('#footer-cart-btn')?.addEventListener('click', () => {
    scroller?.stop();
    openCartDrawer();
  });

  onCartChange((_, count) => {
    const btn = $('#cart-btn');
    if (btn) btn.textContent = `Keranjang (${count})`;
  });

  window.addEventListener('hashchange', handleHashChange);
}

function initChalkboard() {
  const quoteEl = $('#papan-quote');
  const dateEl = $('#papan-date');
  const nextBtn = $('#papan-next-btn');
  if (!quoteEl) return;

  const now = new Date();
  const localDayNumber = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  );
  let activeIdx = ((localDayNumber % CHALKBOARD_QUOTES.length) + CHALKBOARD_QUOTES.length) % CHALKBOARD_QUOTES.length;

  quoteEl.textContent = CHALKBOARD_QUOTES[activeIdx];
  if (dateEl) {
    try {
      dateEl.textContent = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now);
    } catch {
      dateEl.textContent = now.toISOString().slice(0, 10);
    }
  }

  nextBtn?.addEventListener('click', () => {
    activeIdx = (activeIdx + 1) % CHALKBOARD_QUOTES.length;
    if (reduceMotion) {
      quoteEl.textContent = CHALKBOARD_QUOTES[activeIdx];
      return;
    }
    quoteEl.style.opacity = '0';
    window.setTimeout(() => {
      quoteEl.textContent = CHALKBOARD_QUOTES[activeIdx];
      quoteEl.style.opacity = '1';
    }, 180);
  });
}

function syncFooterContact(waRaw, waDisplay = '') {
  const clean = String(waRaw || '').replace(/\D+/g, '');
  const statusEl = $('#footer-wa-status');
  const linkEl = $('#footer-wa-link');
  if (!statusEl || !linkEl) return;
  if (clean) {
    const shown = waDisplay || clean;
    statusEl.textContent = `Tanya stok, jam buka, atau pesan langsung lewat WhatsApp (${shown}).`;
    linkEl.href = `https://wa.me/${clean}`;
    linkEl.textContent = `Chat WhatsApp · ${shown}`;
    linkEl.hidden = false;
  } else {
    statusEl.textContent = 'Nomor WhatsApp menyusul dari pemilik. Pesanan sementara bisa disalin dari keranjang.';
    linkEl.hidden = true;
  }
}

async function boot() {
  const loaderEl = $('#loader');
  const numEl = $('#loader-num');
  const initialHash = window.location.hash.replace(/^#/, '').trim();
  const isDirectQr = initialHash && !SECTION_HASHES.has(initialHash);

  if (isDirectQr && loaderEl) loaderEl.classList.add('is-done');

  let progress = 0;
  let shownProgress = 0;
  let loaderFinished = isDirectQr;

  const setProgress = (val) => {
    progress = Math.max(progress, Math.min(100, Math.round(val)));
  };

  const finishLoader = () => {
    if (loaderFinished) return;
    loaderFinished = true;
    setProgress(100);
    if (numEl) numEl.textContent = '100';
    window.setTimeout(() => {
      loaderEl?.classList.add('is-done');
      if (window.gsap && !reduceMotion) {
        window.gsap.from('.hero__head, .hero__controls', {
          opacity: 0,
          y: 16,
          duration: 0.75,
          ease: 'expo.out',
          stagger: 0.08,
        });
      }
    }, 180);
  };

  const tickNum = () => {
    if (loaderFinished) return;
    shownProgress += Math.max(1, Math.ceil((progress - shownProgress) * 0.22));
    if (shownProgress > progress) shownProgress = progress;
    if (numEl) numEl.textContent = String(shownProgress).padStart(3, '0');
    requestAnimationFrame(tickNum);
  };
  if (!isDirectQr) requestAnimationFrame(tickNum);

  const maxTimer = window.setTimeout(finishLoader, 4000);

  try {
    const res = await fetch('./data/menu.json', { cache: 'no-cache' });
    menuData = await res.json();
    bestSellers = menuData.kopi.filter((k) => k.bestSeller).sort((a, b) => a.bestSeller - b.bestSeller);
    setProgress(35);
  } catch {
    showToast('Gagal memuat data/menu.json');
    finishLoader();
    return;
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => setProgress(52));
  }

  updateHero(0, false);

  const canvasBox = $('#hero-canvas-box');
  cupScene = createCupScene($('#cup-canvas-host'), {
    initialItem: bestSellers[0],
    onProgress: (ratio) => setProgress(45 + ratio * 52),
    onReady: (ok) => {
      if (ok && canvasBox) canvasBox.classList.add('is-webgl-ready');
      window.clearTimeout(maxTimer);
      finishLoader();
    },
  });

  scroller = initScroll({
    cupScene,
    onJourneyStep: (idx) => setJourneyStep(idx),
  });

  // Gerbang D: Menu + Cart Drawer + QR Story
  initMenu(menuData, {
    onAdd: (item) => {
      addToCart(item, 1);
      showToast(`${item.displayName || item.nama} ditambahkan ke keranjang`);
    },
    onOpenStory: (slug) => {
      window.location.hash = slug;
    },
  });

  initCartDrawer({
    whatsappNumber: menuData.whatsappNumber || '',
    grandOpening: menuData.grandOpening || null,
    onToast: showToast,
    scroller,
  });

  initChalkboard();
  syncFooterContact(menuData.whatsappNumber || '', menuData.whatsappDisplay || '');
  wireInteractions();

  if (isDirectQr) openStorySheet(initialHash);
}

boot();
