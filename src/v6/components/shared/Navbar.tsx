import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ThemeMode } from '../../lib/usePreferences';

interface NavbarProps {
  currentPath: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (hash: string) => void;
}

const NAV_ITEMS = [
  { label: 'Home', hash: '#/', match: '/' },
  { label: 'Explore', hash: '#/explore', match: '/explore' },
  { label: 'Photo', hash: '#/photo-lab', match: '/photo-lab' },
  { label: 'Video', hash: '#/video-lab', match: '/video-lab' },
  { label: 'Design', hash: '#/design-studio', match: '/design-studio' },
  { label: 'Docs', hash: '#/document-studio', match: '/document-studio' },
  { label: 'About', hash: '#/about', match: '/about' },
];

export function Navbar({ currentPath, theme, onToggleTheme, onNavigate }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

  const isActive = (match: string) => {
    if (match === '/') return currentPath === '/' || currentPath === '';
    return currentPath === match || currentPath.startsWith(`${match}/`);
  };

  return (
    <header className="v6-no-print sticky top-0 z-40 border-b border-[var(--v6-border)] bg-[var(--v6-bg)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('#/');
          }}
          className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[var(--v6-ink)] no-underline transition-opacity hover:opacity-75"
        >
          <span className="text-[15px] font-semibold tracking-tight">IMMSZKYY</span>
          <span className="font-mono text-[11px] font-medium tracking-wider text-[var(--v6-accent)]">V6</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.match);
            return (
              <a
                key={item.hash}
                href={item.hash}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.hash);
                }}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                  active
                    ? 'text-[var(--v6-ink)] bg-[var(--v6-surface-subtle)]'
                    : 'text-[var(--v6-ink-muted)] hover:text-[var(--v6-ink)] hover:bg-[var(--v6-surface-subtle)]/60'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] text-[var(--v6-ink-muted)] transition-colors hover:border-[var(--v6-border-strong)] hover:text-[var(--v6-ink)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] text-[var(--v6-ink-muted)] transition-colors hover:text-[var(--v6-ink)] md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--v6-border)] bg-[var(--v6-bg)] px-5 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.match);
              return (
                <a
                  key={item.hash}
                  href={item.hash}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.hash);
                  }}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--v6-surface-subtle)] text-[var(--v6-ink)]'
                      : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)]/60 hover:text-[var(--v6-ink)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
