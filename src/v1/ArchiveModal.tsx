import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { buildWhatsAppUrl, type ArchiveFrame } from './data';

interface ArchiveModalProps {
  frame: ArchiveFrame | null;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function ArchiveModal({
  frame,
  currentIndex,
  totalCount,
  onClose,
  onPrev,
  onNext,
}: ArchiveModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!frame) return;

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
  }, [frame, onClose, onPrev, onNext]);

  if (!frame) return null;

  const waUrl = buildWhatsAppUrl(
    `Halo kak, saya suka referensi desain "${frame.title}" (${frame.category}). Boleh pesan desain serupa?`
  );

  return (
    <div
      className="rw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rw-archive-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rw-archive-modal">
        <div className="flex items-center justify-between gap-4 border-b border-[#27272a] px-5 py-3.5">
          <div className="min-w-0">
            <span className="rw-micro text-[#767d88]">
              {frame.category} · {String(currentIndex + 1).padStart(2, '0')} /{' '}
              {String(totalCount).padStart(2, '0')}
            </span>
            <h2
              id="rw-archive-modal-title"
              className="truncate text-[16px] font-normal text-white"
            >
              {frame.title}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Tutup arsip"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
          >
            <X size={17} strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex items-center justify-center bg-black px-4 py-5">
          <img
            src={frame.image}
            alt={frame.alt}
            className="max-h-[68svh] w-auto rounded-[4px] object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#27272a] px-5 py-3.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rw-btn rw-btn-primary"
          >
            <span>Pesan gaya serupa</span>
            <ArrowUpRight size={14} strokeWidth={1.75} />
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Arsip sebelumnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
            >
              <ArrowLeft size={16} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Arsip berikutnya"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#27272a] bg-transparent text-white transition-colors hover:bg-white hover:text-black"
            >
              <ArrowRight size={16} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
