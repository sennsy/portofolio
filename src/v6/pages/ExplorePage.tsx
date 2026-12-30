import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TOOL_CATEGORIES, TOOLS_REGISTRY, type ToolCategory, type ToolMeta } from '../lib/toolsRegistry';

interface ExplorePageProps {
  recentIds: string[];
  onNavigate: (hash: string) => void;
  onOpenTool: (toolId: string) => void;
}

type FilterValue = 'all' | ToolCategory;

export function ExplorePage({ recentIds, onNavigate, onOpenTool }: ExplorePageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterValue>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_REGISTRY.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.engine.toLowerCase().includes(q) ||
        tool.categoryLabel.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, category]);

  const recentTools = useMemo(
    () =>
      recentIds
        .map((id) => TOOLS_REGISTRY.find((t) => t.id === id))
        .filter((t): t is ToolMeta => Boolean(t)),
    [recentIds],
  );

  const recommended = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.recommended),
    [],
  );

  const handleOpen = (tool: ToolMeta) => {
    onOpenTool(tool.id);
    onNavigate(tool.route);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
          Directory
        </p>
        <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[var(--v6-ink)] sm:text-5xl">
          Explore Tools
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--v6-ink-muted)] sm:text-[15px]">
          Every tool runs locally in your browser. Engine type and experimental limits are shown plainly on each entry.
        </p>
      </div>

      {/* Controls */}
      <div className="mt-10 flex flex-col gap-4 border-b border-[var(--v6-border)] pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by category">
          {([{ id: 'all', label: 'All' }, ...TOOL_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))] as { id: FilterValue; label: string }[]).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--v6-ink)] text-[var(--v6-bg)]'
                    : 'text-[var(--v6-ink-muted)] hover:bg-[var(--v6-surface-subtle)] hover:text-[var(--v6-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--v6-ink-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools…"
            aria-label="Filter tools"
            className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] py-2 pr-3 pl-9 text-xs text-[var(--v6-ink)] placeholder:text-[var(--v6-ink-subtle)] focus:border-[var(--v6-ink)] focus:outline-none"
          />
        </div>
      </div>

      {/* Results list */}
      <div className="mt-2">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-[var(--v6-ink-muted)]">No tools matched your search.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
              className="mt-3 text-xs font-medium text-[var(--v6-accent)] underline underline-offset-4"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-10 divide-y divide-[var(--v6-border)] md:grid-cols-2 md:divide-y-0">
            {filtered.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleOpen(tool)}
                className="group flex flex-col justify-between gap-4 border-b border-[var(--v6-border)] py-7 text-left transition-colors hover:border-[var(--v6-border-strong)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">
                        {tool.categoryLabel} ·{' '}
                        <span className={tool.status === 'Experimental' ? 'text-[var(--v6-accent)]' : ''}>
                          {tool.status}
                        </span>
                      </p>
                      <h2 className="mt-1.5 text-[17px] font-semibold tracking-tight text-[var(--v6-ink)] group-hover:text-[var(--v6-accent)]">
                        {tool.name}
                      </h2>
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--v6-ink-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--v6-accent)]" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--v6-ink-muted)]">
                    {tool.description}
                  </p>
                  {tool.honestNote && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--v6-ink-subtle)]">
                      Note: {tool.honestNote}
                    </p>
                  )}
                </div>
                <p className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">
                  Engine: {tool.engine}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recommended & Recently Used */}
      <div className="mt-16 grid grid-cols-1 gap-12 md:grid-cols-2">
        <section>
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Recommended Starting Points
          </h2>
          <ul className="mt-4 divide-y divide-[var(--v6-border)] border-t border-[var(--v6-border)]">
            {recommended.slice(0, 4).map((tool) => (
              <li key={tool.id}>
                <button
                  type="button"
                  onClick={() => handleOpen(tool)}
                  className="flex w-full items-center justify-between py-3 text-left text-sm text-[var(--v6-ink)] transition-colors hover:text-[var(--v6-accent)]"
                >
                  <span>{tool.name}</span>
                  <span className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">{tool.categoryLabel}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
            Recently Used
          </h2>
          {recentTools.length === 0 ? (
            <p className="mt-4 border-t border-[var(--v6-border)] pt-4 text-xs text-[var(--v6-ink-muted)]">
              Tools you open will appear here automatically using local browser storage.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--v6-border)] border-t border-[var(--v6-border)]">
              {recentTools.map((tool) => (
                <li key={tool.id}>
                  <button
                    type="button"
                    onClick={() => handleOpen(tool)}
                    className="flex w-full items-center justify-between py-3 text-left text-sm text-[var(--v6-ink)] transition-colors hover:text-[var(--v6-accent)]"
                  >
                    <span>{tool.name}</span>
                    <span className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">{tool.categoryLabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
