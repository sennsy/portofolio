// D' Alay Café — Full Menu Module (Kopi curved/list + search, Snack, JUS't, Paket mini)

export function formatRupiah(hargaRibu) {
  const amount = Number(hargaRibu) * 1000;
  return 'Rp ' + amount.toLocaleString('id-ID');
}

export function splitDisplayTitle(nama) {
  const words = String(nama || '').trim().split(/\s+/);
  if (words.length <= 1) {
    return { first: "D'", accent: words[0] || '' };
  }
  const last = words.pop();
  return { first: `D' ${words.join(' ')}`, accent: last };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Compute subtle liquid swatch visual matching menu.json hasCream/lowColor/topColor
function cupSwatchMarkup(item) {
  const topLayer = item.hasCream
    ? `<span class="cup-swatch__top" style="background:${escapeHtml(item.topColor)}"></span>`
    : `<span class="cup-swatch__top" style="background:${escapeHtml(item.lowColor)}"></span>`;
  return `
    <div class="cup-swatch" aria-hidden="true">
      <div class="cup-swatch__lid"></div>
      <div class="cup-swatch__body">
        ${topLayer}
        <span class="cup-swatch__low" style="background:${escapeHtml(item.lowColor)}"></span>
        <span class="cup-swatch__gloss"></span>
      </div>
    </div>`;
}

export function initMenu(menuData, { onAdd, onOpenStory } = {}) {
  const root = document.getElementById('menu-content');
  const countEl = document.getElementById('menu-count');
  const searchInput = document.getElementById('menu-search');
  const viewToggle = document.getElementById('menu-view-toggle');
  const ribbonWrap = document.getElementById('menu-ribbon-wrap');
  const paketNotice = document.getElementById('menu-paket-notice');
  if (!root || !menuData) return;

  let activeTab = 'kopi';
  let query = '';
  let kopiView = 'lengkung'; // 'lengkung' | 'daftar'

  function matches(item) {
    if (!query) return true;
    const hay = [
      item.nama,
      item.displayName,
      item.biji,
      item.komposisi,
      item.rasa,
      item.kalimat,
      item.deskripsi,
      item.isi,
      item.arabic,
      item.ceritaPanjang,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(query);
  }

  function renderKopiCurved(items) {
    const mid = (items.length - 1) / 2;
    const cards = items
      .map((item, i) => {
        const offset = i - mid;
        const arcY = Math.min(28, Math.abs(offset) * 6.5);
        const rot = Math.max(-5, Math.min(5, offset * 0.7));
        const badgeText = item.badge ? `<span class="mcard__meta">${escapeHtml(item.badge)}</span>` : '';
        return `
          <article class="mcard" style="--arc-y:${arcY}px; --arc-rot:${rot}deg;" data-slug="${escapeHtml(item.slug)}">
            <div class="mcard__visual">
              ${cupSwatchMarkup(item)}
              <span class="mcard__no tabular">${String(item.no).padStart(2, '0')}</span>
            </div>
            ${badgeText}
            <h3 class="mcard__title">${escapeHtml(item.displayName)}</h3>
            <p class="mcard__flavor">${escapeHtml(item.rasa)}</p>
            <p class="mcard__quote">${escapeHtml(item.kalimat)}</p>
            <div class="mcard__foot">
              <strong class="mcard__price tabular">${formatRupiah(item.harga)}</strong>
              <div class="mcard__actions">
                <button type="button" class="mbtn mbtn--ghost" data-story="${escapeHtml(item.slug)}">QR</button>
                <button type="button" class="mbtn mbtn--solid" data-add-cat="kopi" data-add-slug="${escapeHtml(item.slug)}">Pesan</button>
              </div>
            </div>
          </article>`;
      })
      .join('');

    return `<div class="menu-arc" role="list">${cards}</div>`;
  }

  function renderKopiList(items) {
    const rows = items
      .map(
        (item) => `
        <div class="mlist__row" role="listitem">
          <div class="mlist__num tabular">${String(item.no).padStart(2, '0')}</div>
          <div class="mlist__main">
            <div class="mlist__title-line">
              <h3 class="mlist__title">${escapeHtml(item.displayName)}</h3>
              ${item.badge ? `<span class="mlist__tag">${escapeHtml(item.badge)}</span>` : ''}
            </div>
            <p class="mlist__desc">${escapeHtml(item.komposisi)}</p>
            <p class="mlist__meta">${escapeHtml(item.rasa)} · ${escapeHtml(item.kalimat)}</p>
          </div>
          <div class="mlist__end">
            <strong class="mlist__price tabular">${formatRupiah(item.harga)}</strong>
            <div class="mlist__actions">
              <button type="button" class="mbtn mbtn--ghost" data-story="${escapeHtml(item.slug)}">QR</button>
              <button type="button" class="mbtn mbtn--solid" data-add-cat="kopi" data-add-slug="${escapeHtml(item.slug)}">Tambah</button>
            </div>
          </div>
        </div>`
      )
      .join('');
    return `<div class="mlist" role="list">${rows}</div>`;
  }

  function renderSimpleRows(cat, items) {
    const rows = items
      .map(
        (item, idx) => `
        <div class="mlist__row" role="listitem">
          <div class="mlist__num tabular">${String(idx + 1).padStart(2, '0')}</div>
          <div class="mlist__main">
            <h3 class="mlist__title">${escapeHtml(item.nama)}</h3>
            <p class="mlist__desc">${escapeHtml(item.isi || item.deskripsi || '')}</p>
            ${item.kalimat ? `<p class="mlist__meta">${escapeHtml(item.kalimat)}</p>` : ''}
          </div>
          <div class="mlist__end">
            <strong class="mlist__price tabular">${formatRupiah(item.harga)}</strong>
            <div class="mlist__actions">
              ${item.ceritaPanjang ? `<button type="button" class="mbtn mbtn--ghost" data-story="${escapeHtml(item.slug)}">Cerita</button>` : ''}
              <button type="button" class="mbtn mbtn--solid" data-add-cat="${cat}" data-add-slug="${escapeHtml(item.slug)}">Tambah</button>
            </div>
          </div>
        </div>`
      )
      .join('');
    return `<div class="mlist" role="list">${rows}</div>`;
  }

  function render() {
    const source = menuData[activeTab] || [];
    const filtered = source.filter(matches);

    if (countEl) {
      const labelMap = {
        kopi: 'Kopi · Filosofi 22 = Sering Diduakan',
        snack: 'Snack',
        just: "JUS't",
        paket: 'Paket Bundling Mini',
      };
      countEl.textContent = `${filtered.length} ${labelMap[activeTab] || ''}`;
    }

    if (viewToggle) {
      viewToggle.style.display = activeTab === 'kopi' ? 'inline-flex' : 'none';
    }
    if (ribbonWrap) {
      ribbonWrap.style.display = activeTab === 'kopi' && kopiView === 'lengkung' && filtered.length > 0 ? 'block' : 'none';
    }
    if (paketNotice) {
      paketNotice.style.display = activeTab === 'paket' ? 'block' : 'none';
    }

    if (!filtered.length) {
      root.innerHTML = `<p class="menu-empty">Tidak ada menu yang cocok dengan "${escapeHtml(query)}".</p>`;
      return;
    }

    if (activeTab === 'kopi') {
      root.innerHTML = kopiView === 'lengkung' ? renderKopiCurved(filtered) : renderKopiList(filtered);
    } else {
      root.innerHTML = renderSimpleRows(activeTab, filtered);
    }

    root.querySelectorAll('[data-add-slug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.addCat;
        const slug = btn.dataset.addSlug;
        const found = (menuData[cat] || []).find((x) => x.slug === slug);
        if (found && onAdd) onAdd(found);
      });
    });

    root.querySelectorAll('[data-story]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onOpenStory) onOpenStory(btn.dataset.story);
      });
    });
  }

  document.querySelectorAll('[data-menu-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.menuTab;
      document.querySelectorAll('[data-menu-tab]').forEach((b) => {
        const isAct = b.dataset.menuTab === activeTab;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      render();
    });
  });

  document.querySelectorAll('[data-kopi-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      kopiView = btn.dataset.kopiView;
      document.querySelectorAll('[data-kopi-view]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.kopiView === kopiView);
      });
      render();
    });
  });

  searchInput?.addEventListener('input', () => {
    query = searchInput.value.trim().toLowerCase();
    render();
  });

  render();
}
