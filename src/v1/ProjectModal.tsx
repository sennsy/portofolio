import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { buildWhatsAppUrl, type ProjectItem } from './data';

interface ProjectModalProps {
  project: ProjectItem | null;
  totalCount: number;
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function ProjectModal({
  project,
  totalCount,
  currentIndex,
  onClose,
  onPrev,
  onNext,
}: ProjectModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!project) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onPrev();
      } else if (e.key === 'ArrowRight') {
        onNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose, onPrev, onNext]);

  if (!project) return null;

  const waUrl = buildWhatsAppUrl(
    `Halo kak, saya tertarik dengan karya "${project.title}" (${project.category}). Boleh diskusi proyek serupa?`
  );

  return (
    <div
      className="rw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rw-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rw-modal">
        <div className="rw-modal-grid">
          <div className="rw-modal-media">
            <img
              src={project.image}
              alt={project.alt}
              style={{ objectPosition: project.objectPosition }}
            />
          </div>

          <div className="rw-modal-body">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="rw-micro text-[#767d88]">
                    {project.edition} · {project.category} · {project.year}
                  </span>
                  <h2 id="rw-modal-title" className="rw-subheading text-white">
                    {project.title}
                  </h2>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup pratinjau karya"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
                >
                  <X size={18} strokeWidth={1.6} />
                </button>
              </div>

              <p className="mt-6 text-[15px] leading-[1.55] text-[#d0d4d4]">
                {project.story}
              </p>

              <dl className="mt-7 divide-y divide-[#27272a] border-y border-[#27272a] text-[13px]">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="rw-micro text-[#767d88]">Peran</dt>
                  <dd className="text-white">{project.role}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="rw-micro text-[#767d88]">Perangkat / Fokus</dt>
                  <dd className="text-right text-[#d0d4d4]">
                    {project.tools.join(' · ')}
                  </dd>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rw-btn rw-btn-primary"
                >
                  <span>Order serupa via WA</span>
                  <ArrowUpRight size={15} strokeWidth={1.75} />
                </a>

                {project.externalHref && (
                  <a
                    href={project.externalHref}
                    className="rw-btn"
                  >
                    <span>{project.externalLabel || 'Buka Proyek'}</span>
                    <ArrowUpRight size={15} strokeWidth={1.75} />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#27272a] pt-4">
              <span className="rw-micro text-[#767d88]">
                {String(currentIndex + 1).padStart(2, '0')} /{' '}
                {String(totalCount).padStart(2, '0')}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Karya sebelumnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
                >
                  <ArrowLeft size={16} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Karya berikutnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
                >
                  <ArrowRight size={16} strokeWidth={1.6} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
