import { useMemo } from 'react';
import { detectCapabilities } from '../lib/fileUtils';
import { TOOLS_REGISTRY } from '../lib/toolsRegistry';

interface AboutPageProps {
  onNavigate: (hash: string) => void;
}

const LIBRARIES = [
  { name: 'React & Vite', license: 'MIT', role: 'Application UI, routing, and lazy code splitting.' },
  { name: 'Tailwind CSS v4', license: 'MIT', role: 'Editorial light/dark design system.' },
  { name: 'Fabric.js', license: 'MIT', role: 'Interactive vector canvas in Design Studio.' },
  { name: 'TipTap & ProseMirror', license: 'MIT', role: 'Rich-text document editor with tables & formatting.' },
  { name: 'Mammoth', license: 'BSD-2-Clause', role: 'Client-side DOCX to HTML import.' },
  { name: 'docx', license: 'MIT', role: 'Client-side DOCX generation & download.' },
  { name: 'jsPDF', license: 'MIT', role: 'PDF export for Design Studio canvases.' },
  { name: 'FFmpeg.wasm', license: 'MIT / LGPL', role: 'Single-threaded video compression loaded on demand.' },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  const caps = useMemo(() => detectCapabilities(), []);

  return (
    <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
        About IMMSZKYY V6
      </p>
      <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[var(--v6-ink)] sm:text-5xl">
        A quiet creative studio inside your browser.
      </h1>
      <p className="mt-5 text-[16px] leading-relaxed text-[var(--v6-ink-muted)]">
        Your files stay on your device. Processing happens locally in your browser using Canvas APIs, Web Workers, JavaScript libraries, and optional WebAssembly — with no backend servers, no databases, no accounts, and no paid processing APIs.
      </p>

      {/* Principles */}
      <section className="mt-14 border-t border-[var(--v6-border)] pt-10">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--v6-ink)]">
          Architecture &amp; Honest Capabilities
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--v6-border-strong)] font-mono text-[11px] uppercase tracking-wider text-[var(--v6-ink-subtle)]">
                <th className="py-2.5 pr-4 font-medium">Tool</th>
                <th className="py-2.5 pr-4 font-medium">Engine</th>
                <th className="py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--v6-border)]">
              {TOOLS_REGISTRY.map((tool) => (
                <tr key={tool.id}>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(tool.route)}
                      className="font-medium text-[var(--v6-ink)] hover:text-[var(--v6-accent)]"
                    >
                      {tool.name}
                    </button>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-[var(--v6-ink-muted)]">
                    {tool.engine}
                  </td>
                  <td className="py-3 font-mono text-xs">
                    <span className={tool.status === 'Experimental' ? 'text-[var(--v6-accent)]' : 'text-[var(--v6-ink-muted)]'}>
                      {tool.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Browser capabilities */}
      <section className="mt-14 border-t border-[var(--v6-border)] pt-10">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--v6-ink)]">
          This Browser&apos;s Support
        </h2>
        <p className="mt-2 text-xs text-[var(--v6-ink-muted)]">
          Checked locally on this device to show which browser features are available.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-[var(--v6-border)] pt-6 text-sm sm:grid-cols-3">
          {[
            ['Web Workers', caps.webWorker],
            ['WebAssembly', caps.webAssembly],
            ['MediaRecorder', caps.mediaRecorder],
            ['OffscreenCanvas', caps.offscreenCanvas],
            ['FaceDetector API', caps.faceDetector],
            ['WebGPU', caps.webGPU],
          ].map(([label, supported]) => (
            <div key={String(label)}>
              <dt className="text-xs text-[var(--v6-ink-subtle)]">{label}</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium text-[var(--v6-ink)]">
                {supported ? 'Available' : 'Not available'}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Known limitations */}
      <section className="mt-14 border-t border-[var(--v6-border)] pt-10">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--v6-ink)]">
          Known Browser Limitations
        </h2>
        <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--v6-ink-muted)]">
          <li>
            <strong className="text-[var(--v6-ink)]">Image Upscaler</strong> uses multi-pass Lanczos resampling with edge-aware sharpening — it does not hallucinate missing textures with a generative AI model.
          </li>
          <li>
            <strong className="text-[var(--v6-ink)]">Background Remover</strong> runs fast local color-similarity flood fill plus manual erase/restore brushes so it works offline without downloading multi-tens-of-megabytes neural models.
          </li>
          <li>
            <strong className="text-[var(--v6-ink)]">Video Compressor</strong> fetches single-threaded FFmpeg WASM core assets from a public CDN on first use. If your network blocks the CDN, it automatically offers a browser MediaRecorder WebM fallback.
          </li>
          <li>
            <strong className="text-[var(--v6-ink)]">Video Stabilizer</strong> is marked Experimental. Motion estimation runs locally in Canvas memory, so keep clips short (under ~20 seconds) for smooth performance.
          </li>
          <li>
            <strong className="text-[var(--v6-ink)]">DOCX Import/Export</strong> handles standard headings, paragraphs, bold/italic/underline, links, alignment, lists, and tables. Complex Word layouts, footnotes, or floating text boxes may simplify.
          </li>
        </ul>
      </section>

      {/* Open-source libraries */}
      <section className="mt-14 border-t border-[var(--v6-border)] pt-10">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--v6-ink)]">
          Open-Source Stack
        </h2>
        <div className="mt-5 divide-y divide-[var(--v6-border)] border-t border-[var(--v6-border)]">
          {LIBRARIES.map((lib) => (
            <div key={lib.name} className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <div>
                <span className="text-sm font-medium text-[var(--v6-ink)]">{lib.name}</span>
                <span className="ml-2 font-mono text-[11px] text-[var(--v6-ink-subtle)]">{lib.license}</span>
              </div>
              <p className="text-xs text-[var(--v6-ink-muted)]">{lib.role}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
