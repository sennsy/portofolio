import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Menu,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import {
  ARCHIVE_FRAMES,
  buildWhatsAppUrl,
  MANIFESTO_TEXT,
  PROJECT_CATEGORIES,
  PROJECTS,
  SERVICES,
  SITE_CONTACT,
  SKILLS,
  STUDIO_NOTES,
  WORKFLOW_STEPS,
  type ProjectCategory,
  type ProjectItem,
} from './data';
import { ArchiveModal } from './ArchiveModal';
import { ProjectModal } from './ProjectModal';
import { useCinematicMotion } from './useCinematicMotion';

function getCardSpanClass(
  _project: ProjectItem,
  index: number,
  isFiltered: boolean
): string {
  if (isFiltered) {
    return 'rw-work-card rw-work-card--half';
  }
  if (index === 0) return 'rw-work-card rw-work-card--lead';
  if (index === 1) return 'rw-work-card rw-work-card--side';
  return 'rw-work-card rw-work-card--half';
}

function getFrameAspectClass(index: number, isFiltered: boolean): string {
  if (isFiltered) return 'rw-work-frame rw-work-frame--square';
  if (index === 0) return 'rw-work-frame rw-work-frame--lead';
  if (index === 1) return 'rw-work-frame rw-work-frame--portrait';
  return 'rw-work-frame rw-work-frame--square';
}

const NAV_ITEMS = [
  { id: 'karya', label: 'Karya' },
  { id: 'tentang', label: 'Tentang' },
  { id: 'layanan', label: 'Layanan' },
  { id: 'arsip', label: 'Arsip' },
  { id: 'kontak', label: 'Kontak' },
] as const;

export function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const lastArchiveTriggerRef = useRef<HTMLElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('beranda');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('Semua');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(
    null
  );
  const [openServiceIndex, setOpenServiceIndex] = useState<string>('01');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const visibleProjects = useMemo(() => {
    if (activeCategory === 'Semua') return PROJECTS;
    return PROJECTS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const selectedIndex = useMemo(() => {
    if (!selectedProjectId) return -1;
    return visibleProjects.findIndex((p) => p.id === selectedProjectId);
  }, [selectedProjectId, visibleProjects]);

  const selectedProject =
    selectedIndex >= 0 ? visibleProjects[selectedIndex] : null;

  const selectedArchiveIndex = useMemo(() => {
    if (!selectedArchiveId) return -1;
    return ARCHIVE_FRAMES.findIndex((f) => f.id === selectedArchiveId);
  }, [selectedArchiveId]);

  const selectedArchive =
    selectedArchiveIndex >= 0 ? ARCHIVE_FRAMES[selectedArchiveIndex] : null;

  const manifestoWords = useMemo(() => MANIFESTO_TEXT.split(/\s+/), []);

  const isOverlayOpen =
    menuOpen || Boolean(selectedProject) || Boolean(selectedArchive);

  useCinematicMotion({
    rootRef,
    depsKey: activeCategory,
    onActiveSection: setActiveSection,
    paused: isOverlayOpen,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const openProject = useCallback((id: string, trigger: HTMLElement | null) => {
    lastTriggerRef.current = trigger;
    setSelectedProjectId(id);
  }, []);

  const closeProject = useCallback(() => {
    setSelectedProjectId(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  const goPrevProject = useCallback(() => {
    if (visibleProjects.length === 0 || selectedIndex < 0) return;
    const nextIdx =
      (selectedIndex - 1 + visibleProjects.length) % visibleProjects.length;
    setSelectedProjectId(visibleProjects[nextIdx].id);
  }, [selectedIndex, visibleProjects]);

  const goNextProject = useCallback(() => {
    if (visibleProjects.length === 0 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + 1) % visibleProjects.length;
    setSelectedProjectId(visibleProjects[nextIdx].id);
  }, [selectedIndex, visibleProjects]);

  const openArchive = useCallback((id: string, trigger: HTMLElement | null) => {
    lastArchiveTriggerRef.current = trigger;
    setSelectedArchiveId(id);
  }, []);

  const closeArchive = useCallback(() => {
    setSelectedArchiveId(null);
    requestAnimationFrame(() => {
      lastArchiveTriggerRef.current?.focus();
    });
  }, []);

  const goPrevArchive = useCallback(() => {
    if (selectedArchiveIndex < 0) return;
    const prevIdx =
      (selectedArchiveIndex - 1 + ARCHIVE_FRAMES.length) %
      ARCHIVE_FRAMES.length;
    setSelectedArchiveId(ARCHIVE_FRAMES[prevIdx].id);
  }, [selectedArchiveIndex]);

  const goNextArchive = useCallback(() => {
    if (selectedArchiveIndex < 0) return;
    const nextIdx = (selectedArchiveIndex + 1) % ARCHIVE_FRAMES.length;
    setSelectedArchiveId(ARCHIVE_FRAMES[nextIdx].id);
  }, [selectedArchiveIndex]);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONTACT.email);
      setCopiedEmail(true);
    } catch {
      const area = document.createElement('textarea');
      area.value = SITE_CONTACT.email;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedEmail(true);
    }
    window.setTimeout(() => setCopiedEmail(false), 2200);
  }, []);

  const isFiltered = activeCategory !== 'Semua';

  return (
    <div ref={rootRef}>
      <a href="#karya" className="rw-skip-link">
        Lewati ke karya pilihan
      </a>

      {/* Header with live reel scroll progress hairline */}
      <header className={`rw-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="rw-container rw-nav-inner">
          <a href="#beranda" className="rw-brand">
            <img
              src={SITE_CONTACT.logoSrc}
              alt=""
              width="26"
              height="26"
              decoding="async"
            />
            <span>{SITE_CONTACT.brand}</span>
          </a>

          <nav className="rw-nav-links" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rw-nav-link"
                aria-current={activeSection === item.id ? 'true' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={SITE_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rw-btn rw-btn-primary rw-nav-cta-desktop"
            >
              <span>Order Now</span>
              <ArrowUpRight size={14} strokeWidth={1.75} />
            </a>

            <button
              type="button"
              className="rw-menu-toggle"
              aria-label="Buka menu navigasi"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} strokeWidth={1.6} />
            </button>
          </div>
        </div>
        <span
          className="rw-scroll-progress"
          data-scroll-progress
          aria-hidden="true"
        />
      </header>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          className="rw-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi seluler"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="rw-brand">
                <img src={SITE_CONTACT.logoSrc} alt="" width="26" height="26" />
                <span>{SITE_CONTACT.brand}</span>
              </span>
              <button
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white"
                aria-label="Tutup menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={20} strokeWidth={1.6} />
              </button>
            </div>

            <nav className="rw-drawer-links" aria-label="Menu layar penuh">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-3">
            <a
              href={SITE_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rw-btn rw-btn-primary w-full"
            >
              <span>Order via WhatsApp</span>
              <ArrowUpRight size={15} strokeWidth={1.75} />
            </a>
            <div className="flex items-center justify-between text-[13px] text-[#767d88]">
              <a
                href={SITE_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                IG {SITE_CONTACT.instagramHandle}
              </a>
              <a href="/">Versi Utama</a>
            </div>
          </div>
        </div>
      )}

      <main>
        {/* Chapter 01 — Full-Bleed Cinematic Hero */}
        <section id="beranda" className="rw-hero">
          <div className="rw-hero-media" aria-hidden="true">
            <img
              data-hero-parallax
              src={SITE_CONTACT.heroPortraitSrc}
              alt=""
              width="733"
              height="1099"
              className="rw-hero-img-primary"
              fetchPriority="high"
              decoding="async"
            />
            <div className="rw-hero-scrim-bottom" />
            <div className="rw-hero-scrim-left" />
          </div>

          <div className="rw-hero-rails" aria-hidden="true">
            <div className="rw-container rw-hero-rails-inner">
              <span className="rw-rail-mark rw-rail-mark--tl" />
              <span className="rw-rail-mark rw-rail-mark--tr" />
            </div>
          </div>

          <div className="rw-container rw-hero-content">
            <div className="rw-hero-grid">
              <div>
                <div className="rw-hero-eyebrow" data-hero-enter>
                  <span className="rw-hero-eyebrow-rule" aria-hidden="true" />
                  <span className="rw-label text-[#a7a7a7]">
                    Immszkyy · Visual &amp; Web Studio
                  </span>
                </div>

                <h1 className="rw-display text-white" data-hero-enter>
                  Ngoding, ngopi,
                  <br />
                  motret, dan
                  <br />
                  video cinematik.
                </h1>

                <p className="rw-hero-sub" data-hero-enter>
                  Dari mengelola D&apos; Alay Café, menulis antarmuka di VS Code,
                  memotret prewedding dan jalur gunung, hingga menyunting video
                  cinematik di CapCut &amp; Alight Motion.
                </p>

                <div className="rw-hero-actions" data-hero-enter>
                  <a href="#karya" className="rw-btn rw-btn-primary">
                    <span>Lihat 6 Karya Pilihan</span>
                  </a>
                  <a
                    href={SITE_CONTACT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rw-btn"
                  >
                    <span>Instagram {SITE_CONTACT.instagramHandle}</span>
                    <ArrowUpRight size={14} strokeWidth={1.75} />
                  </a>
                </div>
              </div>

              <aside
                className="rw-hero-rail-card"
                aria-label="Ringkasan fokus karya"
                data-hero-enter
              >
                <div className="rw-hero-rail-row">
                  <span className="rw-micro text-[#767d88]">Fokus</span>
                  <span className="text-[14px] text-white">
                    Foto · Video · Kode · Kopi
                  </span>
                </div>
                <div className="rw-hero-rail-row">
                  <span className="rw-micro text-[#767d88]">Perangkat</span>
                  <span className="text-[14px] text-[#d0d4d4]">
                    CapCut · Alight Motion · VS Code
                  </span>
                </div>
                <div className="rw-hero-rail-row">
                  <span className="rw-micro text-[#767d88]">Karya Utama</span>
                  <span className="text-[14px] text-white">06 Edisi</span>
                </div>
                <div className="rw-hero-rail-row">
                  <span className="rw-micro text-[#767d88]">Brand Aktif</span>
                  <a
                    href="/d-alay-cafe/"
                    className="inline-flex items-center gap-1 text-[14px] text-white underline-offset-4 hover:underline"
                  >
                    <span>D&apos; Alay Café</span>
                    <ArrowUpRight size={13} strokeWidth={1.6} />
                  </a>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Chapter 02 — Selected Works (Editorial Asymmetric Reel) */}
        <section id="karya" className="rw-section bg-black">
          <div className="rw-container">
            <div className="rw-section-header" data-reveal>
              <div>
                <p className="rw-label mb-3">01 / Karya Pilihan</p>
                <h2 className="rw-heading text-white">
                  Enam bab dari lensa,
                  <br />
                  kode, dan kedai kopi.
                </h2>
              </div>
              <p className="max-w-[40ch] text-[14px] leading-[1.5] text-[#a7a7a7]">
                Pilih salah satu karya untuk membuka pratinjau penuh, detail
                peran, perangkat yang digunakan, serta tautan pesan langsung.
              </p>
            </div>

            <div
              className="rw-filter-bar"
              role="group"
              aria-label="Filter kategori karya"
            >
              {PROJECT_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="rw-filter-tab"
                  aria-pressed={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="rw-works-grid">
              {visibleProjects.map((project, idx) => (
                <button
                  key={project.id}
                  type="button"
                  className={getCardSpanClass(project, idx, isFiltered)}
                  data-inspect-label="LIHAT KARYA"
                  onClick={(e) => openProject(project.id, e.currentTarget)}
                >
                  <div
                    className={getFrameAspectClass(idx, isFiltered)}
                    data-image-reveal
                  >
                    <img
                      src={project.image}
                      alt={project.alt}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      style={{ objectPosition: project.objectPosition }}
                    />
                  </div>

                  <div className="rw-work-meta">
                    <h3 className="rw-card-title text-white">
                      {project.title}
                    </h3>
                    <span className="rw-micro shrink-0 text-[#767d88]">
                      {project.edition} · {project.category}
                    </span>
                  </div>

                  <p className="rw-work-summary">{project.summary}</p>

                  <div className="rw-work-foot">
                    <span>{project.role}</span>
                    <span className="inline-flex items-center gap-1">
                      <span>Buka detail</span>
                      <ArrowUpRight size={14} strokeWidth={1.6} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 03 — Light Editorial Contrast Band (#tentang) */}
        <section id="tentang" className="rw-section rw-light-section">
          <div className="rw-container">
            <p className="rw-label rw-light-label mb-5">02 / Tentang</p>

            {/* Accessible static source for screen readers */}
            <p className="sr-only">{MANIFESTO_TEXT}</p>
            <p className="rw-manifesto" data-word-scrub aria-hidden="true">
              {manifestoWords.map((word, index) => (
                <span key={`${word}-${index}`}>
                  <span className="rw-scrub-word">{word}</span>
                  {index < manifestoWords.length - 1 ? ' ' : ''}
                </span>
              ))}
            </p>

            <div className="rw-about-grid">
              <figure className="rw-about-portrait-frame" data-image-reveal>
                <img
                  src={SITE_CONTACT.heroPortraitSrc}
                  alt="Potret Immszkyy"
                  width="733"
                  height="1099"
                  loading="lazy"
                  decoding="async"
                />
              </figure>

              <div>
                <div className="rw-notes-grid" data-reveal>
                  {STUDIO_NOTES.map((note) => (
                    <article key={note.label} className="rw-note-card">
                      <span className="rw-micro text-[#4b5563]">
                        {note.label}
                      </span>
                      <p className="rw-note-body">{note.body}</p>
                      <span className="mt-auto text-[12px] font-medium text-[#0c0c0c]">
                        {note.signoff}
                      </span>
                    </article>
                  ))}
                </div>

                <div className="rw-skill-list" data-reveal>
                  {SKILLS.map((skill) => (
                    <div key={skill.index} className="rw-skill-row">
                      <span className="rw-micro text-[#4b5563]">
                        {skill.index}
                      </span>
                      <span className="text-[17px] font-normal tracking-[-0.01em] text-[#0c0c0c]">
                        {skill.name}
                      </span>
                      <span className="rw-micro text-[#404040]">
                        {skill.level}
                      </span>
                      <span className="rw-skill-note text-[14px] text-[#404040]">
                        {skill.note}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <a href="/d-alay-cafe/" className="rw-btn rw-btn-dark">
                    <span>Lihat D&apos; Alay Café</span>
                    <ArrowUpRight size={14} strokeWidth={1.75} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 04 — Oversized Services Handoff + Process Timeline */}
        <section id="layanan" className="rw-section bg-black">
          <div className="rw-container">
            <div className="rw-section-header" data-reveal>
              <div>
                <p className="rw-label mb-3">03 / Layanan</p>
                <h2 className="rw-heading text-white">
                  Apa yang bisa kita
                  <br />
                  kerjakan bersama.
                </h2>
              </div>
              <p className="max-w-[38ch] text-[14px] leading-[1.5] text-[#a7a7a7]">
                Klik baris layanan untuk melihat cakupan pekerjaan, perangkat,
                serta tautan konsultasi langsung via WhatsApp.
              </p>
            </div>

            <div>
              {SERVICES.map((service) => {
                const isOpen = openServiceIndex === service.index;
                return (
                  <div key={service.index} className="rw-service-row">
                    <button
                      type="button"
                      className="rw-service-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`service-panel-${service.index}`}
                      onClick={() =>
                        setOpenServiceIndex(isOpen ? '' : service.index)
                      }
                    >
                      <span className="rw-micro text-[#767d88]">
                        {service.index}
                      </span>
                      <span className="rw-service-title">{service.title}</span>
                      <span className="rw-service-subtitle rw-micro text-[#767d88]">
                        {service.subtitle}
                      </span>
                      <span
                        className="inline-flex justify-end text-[#a7a7a7]"
                        aria-hidden="true"
                      >
                        {isOpen ? (
                          <Minus size={18} strokeWidth={1.6} />
                        ) : (
                          <Plus size={18} strokeWidth={1.6} />
                        )}
                      </span>
                    </button>

                    <div
                      id={`service-panel-${service.index}`}
                      className={`rw-service-panel${isOpen ? ' is-open' : ''}`}
                    >
                      <div className="rw-service-panel-inner">
                        <div className="rw-service-content">
                          <span aria-hidden="true" />
                          <div>
                            <p className="max-w-[54ch] text-[15px] leading-[1.55] text-[#c9ccd1]">
                              {service.description}
                            </p>
                            <a
                              href={buildWhatsAppUrl(service.waPrompt)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rw-btn mt-5"
                            >
                              <span>Diskusi layanan ini</span>
                              <ArrowUpRight size={14} strokeWidth={1.75} />
                            </a>
                          </div>

                          <div className="flex flex-col gap-3">
                            <span className="rw-micro text-[#767d88]">
                              Cakupan
                            </span>
                            <ul className="space-y-1.5 text-[14px] text-[#d0d4d4]">
                              {service.deliverables.map((item) => (
                                <li key={item}>· {item}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3-step scroll-progress workflow */}
            <div className="rw-workflow" data-workflow>
              <div className="rw-workflow-track" aria-hidden="true">
                <div
                  className="rw-workflow-progress"
                  data-workflow-progress
                />
              </div>
              <ol className="rw-workflow-grid">
                {WORKFLOW_STEPS.map((step) => (
                  <li
                    key={step.index}
                    className="rw-workflow-step"
                    data-workflow-step
                  >
                    <span className="rw-micro text-[#767d88]">
                      Langkah {step.index}
                    </span>
                    <h3 className="mt-2 text-[20px] font-normal tracking-[-0.015em] text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-[38ch] text-[14px] leading-[1.5] text-[#a7a7a7]">
                      {step.body}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Chapter 05 — Infinite Masked Visual Archive Reel */}
        <section
          id="arsip"
          className="rw-section border-t border-[#27272a] bg-[#030303]"
        >
          <div className="rw-container">
            <div className="rw-section-header" data-reveal>
              <div>
                <p className="rw-label mb-3">04 / Arsip Visual</p>
                <h2 className="rw-heading text-white">
                  Poster, feed, produk,
                  <br />
                  dan grafis pilihan.
                </h2>
              </div>
              <p className="max-w-[36ch] text-[14px] leading-[1.5] text-[#7d848e]">
                Arahkan kursor untuk menjeda reel. Klik gambar mana saja untuk
                membuka pratinjau penuh dan menavigasi antar arsip.
              </p>
            </div>
          </div>

          <div
            className="rw-marquee-viewport"
            aria-label="Reel arsip visual Immszkyy"
          >
            <div className="rw-marquee-track">
              {ARCHIVE_FRAMES.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  className="rw-archive-card"
                  data-inspect-label="PERBESAR"
                  onClick={(e) => openArchive(frame.id, e.currentTarget)}
                >
                  <div className="rw-archive-frame">
                    <img
                      src={frame.image}
                      alt={frame.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span className="text-[14px] text-white">
                      {frame.title}
                    </span>
                    <span className="rw-micro text-[#767d88]">
                      {frame.category}
                    </span>
                  </div>
                </button>
              ))}

              {/* Duplicate set for seamless infinite -50% marquee loop */}
              {ARCHIVE_FRAMES.map((frame) => (
                <button
                  key={`${frame.id}-dup`}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="rw-archive-card rw-archive-card--dup"
                  data-inspect-label="PERBESAR"
                  onClick={(e) => openArchive(frame.id, e.currentTarget)}
                >
                  <div className="rw-archive-frame">
                    <img
                      src={frame.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span className="text-[14px] text-white">
                      {frame.title}
                    </span>
                    <span className="rw-micro text-[#767d88]">
                      {frame.category}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 06 — High-Contrast Contact Finale */}
        <section id="kontak" className="rw-contact bg-black">
          <div className="rw-container" data-reveal>
            <p className="rw-label mb-5">05 / Kontak</p>
            <h2 className="rw-display max-w-[16ch] text-white">
              Ceritakan kebutuhanmu, saya balas dengan penawaran.
            </h2>

            <div>
              <button
                type="button"
                className="rw-email-button"
                onClick={handleCopyEmail}
                aria-label="Salin alamat email immszkyy@gmail.com"
              >
                <span>{SITE_CONTACT.email}</span>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium uppercase tracking-[0.06em] text-[#a7a7a7]">
                  {copiedEmail ? (
                    <>
                      <Check size={16} strokeWidth={1.8} />
                      <span>Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={16} strokeWidth={1.6} />
                      <span className="hidden sm:inline">Salin</span>
                    </>
                  )}
                </span>
              </button>
            </div>

            <div className="rw-contact-actions">
              <a
                href={SITE_CONTACT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rw-btn rw-btn-primary"
              >
                <span>Chat via WhatsApp</span>
                <ArrowUpRight size={15} strokeWidth={1.75} />
              </a>

              <a
                href={SITE_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rw-btn"
              >
                <span>Instagram {SITE_CONTACT.instagramHandle}</span>
                <ArrowUpRight size={15} strokeWidth={1.75} />
              </a>

              <a href={`mailto:${SITE_CONTACT.email}`} className="rw-btn">
                <span>Kirim Email</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="rw-footer bg-black">
        <div className="rw-container rw-footer-inner">
          <p>© 2026 Immszkyy. Hak cipta dilindungi.</p>

          <div className="rw-footer-links">
            <a href="/">Halaman Utama</a>
            <a href="/d-alay-cafe/">D&apos; Alay Café</a>
            <a
              href={SITE_CONTACT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram {SITE_CONTACT.instagramHandle}
            </a>
            <a href="#beranda">Kembali ke atas</a>
          </div>
        </div>
      </footer>

      {/* Case study modal */}
      <ProjectModal
        project={selectedProject}
        totalCount={visibleProjects.length}
        currentIndex={selectedIndex}
        onClose={closeProject}
        onPrev={goPrevProject}
        onNext={goNextProject}
      />

      {/* Archive reel lightbox modal */}
      <ArchiveModal
        frame={selectedArchive}
        currentIndex={selectedArchiveIndex}
        totalCount={ARCHIVE_FRAMES.length}
        onClose={closeArchive}
        onPrev={goPrevArchive}
        onNext={goNextArchive}
      />

      {/* Desktop inspection cursor badge */}
      <div className="rw-cursor" data-cursor aria-hidden="true">
        <span data-cursor-label />
      </div>
    </div>
  );
}

export default App;
