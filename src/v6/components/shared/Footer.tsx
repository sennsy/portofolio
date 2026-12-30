import { Lock } from 'lucide-react';

interface FooterProps {
  onNavigate: (hash: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="v6-no-print mt-auto border-t border-[var(--v6-border)] bg-[var(--v6-bg)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="space-y-2">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-tight text-[var(--v6-ink)]">IMMSZKYY</span>
            <span className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">V6 Studio</span>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-[var(--v6-ink-muted)]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--v6-accent)]" />
            <span>Your files stay on your device. Processing happens locally in your browser.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--v6-ink-muted)]">
          <a
            href="#/explore"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#/explore');
            }}
            className="hover:text-[var(--v6-ink)]"
          >
            Explore Tools
          </a>
          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('#/about');
            }}
            className="hover:text-[var(--v6-ink)]"
          >
            About &amp; Privacy
          </a>
          <a href="/" className="hover:text-[var(--v6-ink)]">
            Portfolio ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
