// D' Alay Café — Persistent LocalStorage Cart + Slide-over Drawer + WhatsApp Checkout
import { formatRupiah, escapeHtml } from './menu.js';

const STORAGE_KEY = 'dalay_cart_v1';
const NAME_KEY = 'dalay_customer_name_v1';
const listeners = new Set();

let drawerConfig = {
  whatsappNumber: '6281586917099',
  grandOpening: {
    discountPercent: 30,
    startMonth: 1,
    startDay: 1,
    endDay: 7,
    label: '1–7 Januari',
  },
};

function isGrandOpeningActive(date = new Date()) {
  const cfg = drawerConfig.grandOpening;
  if (!cfg) return false;
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return month === cfg.startMonth && day >= cfg.startDay && day <= cfg.endDay;
}

function formatIdrExact(amount) {
  return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
}

function computeTotals(rawRibu) {
  const subtotal = Number(rawRibu) * 1000;
  const pct = drawerConfig.grandOpening?.discountPercent || 30;
  const discount = Math.round(subtotal * (pct / 100));
  const afterDiscount = subtotal - discount;
  return {
    active: isGrandOpeningActive(),
    pct,
    subtotal,
    discount,
    afterDiscount,
  };
}

function readCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
  const count = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  listeners.forEach((fn) => fn(items, count));
}

export function getCartItems() {
  return readCart();
}

export function getCartCount() {
  return readCart().reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
}

export function getCartTotal() {
  return readCart().reduce((sum, it) => sum + (Number(it.harga) || 0) * (Number(it.qty) || 0), 0);
}

export function addToCart(item, qty = 1, note = '') {
  const items = readCart();
  const cleanNote = String(note || '').trim();
  const existing = items.find((x) => x.slug === item.slug && (x.note || '') === cleanNote);
  if (existing) {
    existing.qty += qty;
  } else {
    items.push({
      slug: item.slug,
      nama: item.displayName || item.nama,
      harga: Number(item.harga) || 0,
      qty,
      note: cleanNote,
    });
  }
  writeCart(items);
  return getCartCount();
}

export function updateQty(index, delta) {
  const items = readCart();
  if (!items[index]) return;
  items[index].qty += delta;
  if (items[index].qty <= 0) {
    items.splice(index, 1);
  }
  writeCart(items);
}

export function updateNote(index, note) {
  const items = readCart();
  if (!items[index]) return;
  items[index].note = String(note || '').slice(0, 120);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function removeCartItem(index) {
  const items = readCart();
  if (!items[index]) return;
  items.splice(index, 1);
  writeCart(items);
}

export function clearCart() {
  writeCart([]);
}

export function onCartChange(fn) {
  listeners.add(fn);
  fn(readCart(), getCartCount());
  return () => listeners.delete(fn);
}

function getCustomerName() {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
}

function saveCustomerName(val) {
  try {
    localStorage.setItem(NAME_KEY, String(val || '').trim());
  } catch {
    // ignore
  }
}

export function buildOrderText(customerName = '') {
  const items = readCart();
  const totalRibu = getCartTotal();
  const promo = computeTotals(totalRibu);
  const label = drawerConfig.grandOpening?.label || '1–7 Januari';

  const lines = [
    "Halo D' Alay Café, saya mau pesan:",
    '',
    ...items.map((it, i) => {
      const sub = formatRupiah(it.harga * it.qty);
      const note = it.note ? ` (catatan: ${it.note})` : '';
      return `${i + 1}. ${it.nama} × ${it.qty} — ${sub}${note}`;
    }),
    '',
    `Subtotal normal: ${formatIdrExact(promo.subtotal)}`,
  ];

  if (promo.active) {
    lines.push(`Diskon Grand Opening ${promo.pct}% (${label}): -${formatIdrExact(promo.discount)}`);
    lines.push(`Total setelah diskon: ${formatIdrExact(promo.afterDiscount)}`);
  } else {
    lines.push(`Promo Grand Opening ${promo.pct}% berlaku ${label} (estimasi saat promo: ${formatIdrExact(promo.afterDiscount)}).`);
  }

  if (customerName.trim()) {
    lines.push(`Nama pemesan: ${customerName.trim()}`);
  }
  return lines.join('\n');
}

function renderDrawer() {
  const listEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const emptyEl = document.getElementById('cart-empty');
  const waBtn = document.getElementById('cart-wa-btn');
  const waNote = document.getElementById('cart-wa-note');
  const clearBtn = document.getElementById('cart-clear-btn');
  const copyBtn = document.getElementById('cart-copy-btn');
  if (!listEl || !totalEl) return;

  const items = readCart();
  const total = getCartTotal();
  const promo = computeTotals(total);
  const promoLabel = drawerConfig.grandOpening?.label || '1–7 Januari';
  const totalLabelEl = document.getElementById('cart-total-label');
  if (totalLabelEl) {
    totalLabelEl.textContent = promo.active ? `Total setelah diskon ${promo.pct}%` : 'Total normal';
  }
  totalEl.textContent = promo.active ? formatIdrExact(promo.afterDiscount) : formatIdrExact(promo.subtotal);

  if (!items.length) {
    listEl.innerHTML = '';
    if (emptyEl) emptyEl.style.display = 'block';
    if (waBtn) waBtn.disabled = true;
    if (copyBtn) copyBtn.disabled = true;
    if (clearBtn) clearBtn.style.display = 'none';
    if (waNote) waNote.textContent = 'Tambahkan minimal satu item dari hero atau menu untuk melanjutkan.';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (waBtn) waBtn.disabled = false;
  if (copyBtn) copyBtn.disabled = false;
  if (clearBtn) clearBtn.style.display = 'inline-block';

  const hasWa = Boolean(String(drawerConfig.whatsappNumber || '').replace(/\D/g, ''));
  if (waNote) {
    const promoText = promo.active
      ? `Diskon Grand Opening ${promo.pct}% (${promoLabel}) aktif: hemat ${formatIdrExact(promo.discount)} dari ${formatIdrExact(promo.subtotal)}. `
      : `Grand Opening diskon ${promo.pct}% berlaku ${promoLabel} (estimasi saat promo: ${formatIdrExact(promo.afterDiscount)}). `;
    waNote.textContent = hasWa
      ? `${promoText}Checkout membuka WhatsApp D' Alay Café (0815-8691-7099) dengan ringkasan pesanan ini.`
      : `${promoText}Gunakan tombol salin untuk menyalin ringkasan pesanan.`;
  }

  listEl.innerHTML = items
    .map(
      (it, idx) => `
      <li class="cart-item" data-cidx="${idx}">
        <div class="cart-item__top">
          <div>
            <p class="cart-item__name">${escapeHtml(it.nama)}</p>
            <p class="cart-item__sub tabular">${formatRupiah(it.harga)} / item</p>
          </div>
          <button type="button" class="cart-item__remove" data-remove="${idx}" aria-label="Hapus ${escapeHtml(it.nama)}">Hapus</button>
        </div>
        <div class="cart-item__controls">
          <div class="qty-stepper" aria-label="Ubah jumlah">
            <button type="button" data-dec="${idx}" aria-label="Kurangi jumlah">−</button>
            <span class="tabular">${it.qty}</span>
            <button type="button" data-inc="${idx}" aria-label="Tambah jumlah">+</button>
          </div>
          <span class="cart-item__line-total tabular">${formatRupiah(it.harga * it.qty)}</span>
        </div>
        <input class="cart-item__note" type="text" data-note="${idx}" value="${escapeHtml(it.note || '')}" placeholder="Catatan (mis. es sedikit, tanpa gula)">
      </li>`
    )
    .join('');

  listEl.querySelectorAll('[data-dec]').forEach((btn) => {
    btn.addEventListener('click', () => updateQty(Number(btn.dataset.dec), -1));
  });
  listEl.querySelectorAll('[data-inc]').forEach((btn) => {
    btn.addEventListener('click', () => updateQty(Number(btn.dataset.inc), 1));
  });
  listEl.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => removeCartItem(Number(btn.dataset.remove)));
  });
  listEl.querySelectorAll('[data-note]').forEach((inp) => {
    inp.addEventListener('input', () => updateNote(Number(inp.dataset.note), inp.value));
  });
}

export function openCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (!drawer) return;
  renderDrawer();
  drawer.classList.add('is-open');
  backdrop?.classList.add('is-open');
  document.body.style.overflow = 'hidden';
}

export function closeCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (!drawer) return;
  drawer.classList.remove('is-open');
  backdrop?.classList.remove('is-open');
  document.body.style.overflow = '';
}

export function initCartDrawer({ whatsappNumber = '', grandOpening = null, onToast, scroller } = {}) {
  drawerConfig.whatsappNumber = whatsappNumber;
  if (grandOpening) drawerConfig.grandOpening = grandOpening;

  const nameInput = document.getElementById('cart-customer-name');
  if (nameInput) {
    nameInput.value = getCustomerName();
    nameInput.addEventListener('input', () => saveCustomerName(nameInput.value));
  }

  document.getElementById('cart-close-btn')?.addEventListener('click', () => {
    closeCartDrawer();
    scroller?.start();
  });
  document.getElementById('cart-backdrop')?.addEventListener('click', () => {
    closeCartDrawer();
    scroller?.start();
  });
  document.getElementById('cart-clear-btn')?.addEventListener('click', () => {
    clearCart();
    if (onToast) onToast('Keranjang dikosongkan');
  });

  document.getElementById('cart-copy-btn')?.addEventListener('click', async () => {
    const text = buildOrderText(nameInput?.value || '');
    try {
      await navigator.clipboard.writeText(text);
      if (onToast) onToast('Ringkasan pesanan disalin');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (onToast) onToast('Ringkasan pesanan disalin');
    }
  });

  document.getElementById('cart-wa-btn')?.addEventListener('click', () => {
    const digits = String(drawerConfig.whatsappNumber || '').replace(/\D/g, '');
    if (!digits) {
      if (onToast) onToast('Nomor WhatsApp kafe belum diisi di data/menu.json');
      return;
    }
    const text = buildOrderText(nameInput?.value || '');
    const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  });

  onCartChange(() => {
    if (document.getElementById('cart-drawer')?.classList.contains('is-open')) {
      renderDrawer();
    }
  });
}
