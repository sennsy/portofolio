import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';

interface FileDropzoneProps {
  accept: string;
  title: string;
  description: string;
  buttonLabel?: string;
  compact?: boolean;
  onFile: (file: File) => void;
}

export function FileDropzone({
  accept,
  title,
  description,
  buttonLabel = 'Choose file',
  compact = false,
  onFile,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFile(files[0]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--v6-accent)] ${
        compact ? 'px-4 py-6' : 'px-6 py-14 sm:py-16'
      } ${
        isDragging
          ? 'border-[var(--v6-accent)] bg-[var(--v6-accent-soft)]'
          : 'border-[var(--v6-border-strong)] bg-[var(--v6-surface)] hover:border-[var(--v6-ink-muted)]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <Upload
        className={`mb-3 text-[var(--v6-ink-subtle)] transition-colors group-hover:text-[var(--v6-accent)] ${
          compact ? 'h-5 w-5' : 'h-6 w-6'
        }`}
      />
      <p className={`font-medium text-[var(--v6-ink)] ${compact ? 'text-sm' : 'text-[15px]'}`}>
        {title}
      </p>
      <p className="mt-1 max-w-sm text-xs text-[var(--v6-ink-muted)]">{description}</p>
      <span className="mt-4 inline-flex items-center rounded-md border border-[var(--v6-border-strong)] bg-[var(--v6-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--v6-ink)] transition-colors group-hover:border-[var(--v6-ink)]">
        {buttonLabel}
      </span>
    </div>
  );
}
