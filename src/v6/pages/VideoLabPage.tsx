import { useEffect, useState } from 'react';
import { PrivacyNote } from '../components/shared/PrivacyNote';
import { VideoCompressorTool } from '../features/video/VideoCompressorTool';
import { VideoStabilizerTool } from '../features/video/VideoStabilizerTool';

type VideoTab = 'compressor' | 'stabilizer';

interface VideoLabPageProps {
  initialTool?: string;
  onNavigate: (hash: string) => void;
  onOpenTool: (toolId: string) => void;
}

export function VideoLabPage({ initialTool, onNavigate, onOpenTool }: VideoLabPageProps) {
  const [tab, setTab] = useState<VideoTab>(initialTool === 'stabilizer' ? 'stabilizer' : 'compressor');

  useEffect(() => {
    if (initialTool === 'stabilizer' || initialTool === 'compressor') {
      setTab(initialTool);
    }
  }, [initialTool]);

  useEffect(() => {
    onOpenTool(tab === 'stabilizer' ? 'video-stabilizer' : 'video-compressor');
  }, [tab, onOpenTool]);

  const select = (next: VideoTab) => {
    setTab(next);
    onNavigate(`#/video-lab/${next}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--v6-border)] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Video Lab
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[var(--v6-ink)] sm:text-4xl">
            Local video workspace
          </h1>
        </div>
        <PrivacyNote text="Files stay on your device during encoding." />
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5 border-b border-[var(--v6-border)] pb-5" role="tablist" aria-label="Video Lab tools">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'compressor'}
          onClick={() => select('compressor')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            tab === 'compressor'
              ? 'bg-[var(--v6-ink)] text-[var(--v6-bg)]'
              : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)] hover:text-[var(--v6-ink)]'
          }`}
        >
          Compressor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'stabilizer'}
          onClick={() => select('stabilizer')}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
            tab === 'stabilizer'
              ? 'bg-[var(--v6-ink)] text-[var(--v6-bg)]'
              : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)] hover:text-[var(--v6-ink)]'
          }`}
        >
          Stabilizer <span className="ml-1 font-mono text-[10px] opacity-75">Exp.</span>
        </button>
      </div>

      <div className="mt-8">
        {tab === 'compressor' ? <VideoCompressorTool /> : <VideoStabilizerTool />}
      </div>
    </div>
  );
}
