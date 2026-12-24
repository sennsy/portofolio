import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Film, Layers, Mail, MessageCircle, X } from "lucide-react";
import { KageLandingPage } from "../shaders/landing-pages/LandingPages";
import "../shaders/threeui.css";
import {
  V2_ASSETS,
  V2_BRAND,
  V2_CONTACT,
  V2_SKILLS,
  WORKS_DATA,
  type V2WorkItem,
} from "../v2/v2-data";

export function Scene() {
  const applyScene = useCallback((frame: HTMLIFrameElement) => {
    const doc = frame.contentDocument;
    if (!doc) return;

    // Preserve ThreeUI Kage Three.js scene (#gl), chapters, and typography intact;
    // gently weave Immszkyy studio links into Kage's colophon & elsewhere column.
    const footBase = doc.querySelector<HTMLElement>(".foot-base");
    if (footBase && !footBase.dataset.immszkyyBlended) {
      footBase.dataset.immszkyyBlended = "true";
      const spans = footBase.querySelectorAll("span");
      if (spans[0]) spans[0].textContent = "© 2026 Kage × Immszkyy";
      if (spans[2]) spans[2].textContent = "WebGL · Onest · Kyoto × Studio";
    }

    const cols = doc.querySelectorAll<HTMLElement>(".foot-grid > div");
    const elsewhere = cols[3];
    if (elsewhere && !elsewhere.dataset.immszkyyBlended) {
      elsewhere.dataset.immszkyyBlended = "true";
      const h4 = elsewhere.querySelector("h4");
      const ul = elsewhere.querySelector("ul");
      if (h4) h4.textContent = "Immszkyy";
      if (ul) {
        ul.innerHTML = `
          <li><a href="/" target="_top" data-cursor>Utama (v1)</a></li>
          <li><a href="/v2/" target="_top" data-cursor>Edisi v2</a></li>
          <li><a href="/v3/" target="_top" data-cursor>Galeri v3</a></li>
          <li><a href="${V2_CONTACT.whatsappHref}" target="_blank" rel="noopener noreferrer" data-cursor>WhatsApp Order</a></li>
        `;
      }
    }
  }, []);

  return (
    <div className="shader-frame">
      <KageLandingPage
        headingFont="onest"
        bodyFont="onest"
        headingWeight="400"
        bodyWeight="300"
        primaryColor="#e0231c"
        headingSize={46}
        bodySize={17}
        headingLetterSpacing={-0.012}
        applyScene={applyScene}
      />
    </div>
  );
}

export function V4KageApp() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeWork, setActiveWork] = useState<V2WorkItem | null>(null);

  useEffect(() => {
    if (!drawerOpen && !activeWork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeWork) setActiveWork(null);
        else setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, activeWork]);

  return (
    <>
      <Scene />

      <button
        type="button"
        className="kage-studio-trigger"
        onClick={() => setDrawerOpen(true)}
        aria-label="Buka Arsip Karya Immszkyy"
      >
        <span className="kage-studio-dot">
          <img src={V2_ASSETS.logoNavbar} alt="Immszkyy" width={24} height={24} />
        </span>
        <span>Immszkyy · Arsip 06</span>
        <span className="kage-studio-accent" aria-hidden="true" />
      </button>

      {drawerOpen && (
        <div
          className="kage-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Arsip Studio Immszkyy"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="kage-drawer-panel">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={V2_ASSETS.logoNavbar}
                  alt="Logo Immszkyy"
                  className="h-7 w-7 rounded-md object-contain"
                />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#e0231c]">
                    Studio × Kage v4
                  </p>
                  <p className="text-sm font-medium tracking-tight text-[#dfe7e0]">
                    {V2_BRAND.name} — Arsip Terpilih
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#dfe7e0] transition hover:border-[#e0231c]/70 hover:bg-[#e0231c]/15"
                aria-label="Tutup Arsip"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="kage-drawer-scroll space-y-6">
              {/* Profil Ringkas */}
              <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <img
                  src={V2_ASSETS.portrait.src}
                  alt={V2_ASSETS.portrait.alt}
                  className="h-20 w-16 shrink-0 rounded-lg border border-white/10 object-cover object-top"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#e0231c]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#e0231c]" />
                    <span>Terima Order</span>
                  </div>
                  <p className="text-[13px] font-light leading-relaxed text-[#dfe7e0]/85">
                    {V2_BRAND.aboutText}
                  </p>
                </div>
              </div>

              {/* 5 Keahlian Inti */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#dfe7e0]/60">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#e0231c]" /> Keahlian
                  </span>
                  <span>05 Tools & Fokus</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {V2_SKILLS.map((skill) => (
                    <div
                      key={skill.id}
                      className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2"
                    >
                      <img
                        src={skill.iconSrc}
                        alt={skill.name}
                        className={`h-7 w-7 shrink-0 rounded ${
                          skill.cover ? "object-cover" : "object-contain"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#dfe7e0]">
                          {skill.shortLabel}
                        </p>
                        <p className="text-[11px] text-[#dfe7e0]/55">{skill.level}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6 Karya Nyata */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#dfe7e0]/60">
                  <span>06 Karya Pilihan</span>
                  <span>Klik untuk detail</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {WORKS_DATA.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveWork(item)}
                      className="group overflow-hidden rounded-xl border border-white/10 bg-[#0b0d0f] text-left transition hover:border-[#e0231c]/60"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                        <img
                          src={item.src}
                          alt={item.title}
                          decoding="async"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        {item.videoSrc && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#dfe7e0]">
                            <Film className="h-2.5 w-2.5 text-[#e0231c]" /> Video
                          </span>
                        )}
                        <span className="absolute bottom-1.5 left-2 text-[10px] tracking-[0.14em] text-[#dfe7e0]/75">
                          0{idx + 1}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-xs font-medium text-[#dfe7e0]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-[#dfe7e0]/55">
                          {item.category} · {item.tag}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Kontak & Navigasi Edisi */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap gap-2">
                  <a
                    href={V2_CONTACT.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#e0231c] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#c51d17]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Order via WhatsApp
                  </a>
                  <a
                    href={`mailto:${V2_CONTACT.email}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-[#dfe7e0] transition hover:border-white/30"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {V2_CONTACT.email}
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#dfe7e0]/65">
                  <span className="uppercase tracking-[0.14em] text-[#dfe7e0]/45">Edisi:</span>
                  <a
                    href="/"
                    className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 transition hover:border-[#e0231c]/60 hover:text-white"
                  >
                    v1 <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href="/v2/"
                    className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 transition hover:border-[#e0231c]/60 hover:text-white"
                  >
                    v2 <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href="/v3/"
                    className="inline-flex items-center gap-1 rounded border border-white/10 px-2.5 py-1 transition hover:border-[#e0231c]/60 hover:text-white"
                  >
                    v3 <ArrowUpRight className="h-3 w-3" />
                  </a>
                  <a
                    href={V2_CONTACT.instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[#dfe7e0]/75 hover:text-[#e0231c]"
                  >
                    {V2_CONTACT.instagramHandle} <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {activeWork && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeWork.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveWork(null);
          }}
        >
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0a0c0e] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveWork(null)}
              className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white transition hover:border-[#e0231c]"
              aria-label="Tutup preview"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex max-h-[68vh] items-center justify-center bg-black">
              {activeWork.videoSrc ? (
                <video
                  src={activeWork.videoSrc}
                  poster={activeWork.src}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[68vh] w-full object-contain"
                />
              ) : (
                <img
                  src={activeWork.src}
                  alt={activeWork.title}
                  className="max-h-[68vh] w-full object-contain"
                />
              )}
            </div>
            <div className="space-y-1.5 border-t border-white/10 p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#e0231c]">
                {activeWork.category} · {activeWork.tag}
              </p>
              <h3 className="text-base font-medium text-[#dfe7e0]">{activeWork.title}</h3>
              <p className="text-sm font-light leading-relaxed text-[#dfe7e0]/75">
                {activeWork.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default V4KageApp;
