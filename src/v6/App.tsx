import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Footer } from './components/shared/Footer';
import { Navbar } from './components/shared/Navbar';
import { useRecentTools, useTheme } from './lib/usePreferences';
import { AboutPage } from './pages/AboutPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';

const PhotoLabPage = lazy(() =>
  import('./pages/PhotoLabPage').then((m) => ({ default: m.PhotoLabPage })),
);
const VideoLabPage = lazy(() =>
  import('./pages/VideoLabPage').then((m) => ({ default: m.VideoLabPage })),
);
const DesignStudioPage = lazy(() =>
  import('./pages/DesignStudioPage').then((m) => ({ default: m.DesignStudioPage })),
);
const DocumentStudioPage = lazy(() =>
  import('./pages/DocumentStudioPage').then((m) => ({ default: m.DocumentStudioPage })),
);

function parseHash(): { path: string; sub: string } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const cleaned = raw.startsWith('/') ? raw : `/${raw}`;
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length === 0) return { path: '/', sub: '' };
  return { path: `/${parts[0]}`, sub: parts[1] || '' };
}

function WorkspaceFallback() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-5 py-28 sm:px-8">
      <div className="space-y-2 text-center">
        <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-[var(--v6-border-strong)] border-t-[var(--v6-accent)]" />
        <p className="font-mono text-xs text-[var(--v6-ink-muted)]">Loading workspace…</p>
      </div>
    </div>
  );
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { recentIds, pushRecent } = useRecentTools();
  const [route, setRoute] = useState(parseHash);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((hash: string) => {
    const normalized = hash.startsWith('#') ? hash : `#${hash}`;
    if (window.location.hash !== normalized) {
      window.location.hash = normalized;
    } else {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const renderPage = () => {
    switch (route.path) {
      case '/explore':
        return (
          <ExplorePage
            recentIds={recentIds}
            onNavigate={navigate}
            onOpenTool={pushRecent}
          />
        );
      case '/photo-lab':
        return (
          <Suspense fallback={<WorkspaceFallback />}>
            <PhotoLabPage
              initialTool={route.sub}
              onNavigate={navigate}
              onOpenTool={pushRecent}
            />
          </Suspense>
        );
      case '/video-lab':
        return (
          <Suspense fallback={<WorkspaceFallback />}>
            <VideoLabPage
              initialTool={route.sub}
              onNavigate={navigate}
              onOpenTool={pushRecent}
            />
          </Suspense>
        );
      case '/design-studio':
        return (
          <Suspense fallback={<WorkspaceFallback />}>
            <DesignStudioPage onOpenTool={pushRecent} />
          </Suspense>
        );
      case '/document-studio':
        return (
          <Suspense fallback={<WorkspaceFallback />}>
            <DocumentStudioPage onOpenTool={pushRecent} />
          </Suspense>
        );
      case '/about':
        return <AboutPage onNavigate={navigate} />;
      case '/':
      default:
        return (
          <HomePage
            recentIds={recentIds}
            onNavigate={navigate}
            onOpenTool={pushRecent}
          />
        );
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-[var(--v6-bg)] text-[var(--v6-ink)]">
      <Navbar
        currentPath={route.path}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />
      <main className="flex-1">{renderPage()}</main>
      <Footer onNavigate={navigate} />
    </div>
  );
}
