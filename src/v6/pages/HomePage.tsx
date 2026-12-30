import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PrivacyNote } from '../components/shared/PrivacyNote';
import { TOOL_CATEGORIES, TOOLS_REGISTRY, type ToolMeta } from '../lib/toolsRegistry';

interface HomePageProps {
  recentIds: string[];
  onNavigate: (hash: string) => void;
  onOpenTool: (toolId: string) => void;
}

export function HomePage({ recentIds, onNavigate, onOpenTool }: HomePageProps) {
  const [query, setQuery] = useState('');

  const featuredTools = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.featured),
    [],
  );

  const recentTools = useMemo(
    () =>
      recentIds
        .map((id) => TOOLS_REGISTRY.find((t) => t.id === id))
        .filter((t): t is ToolMeta => Boolean(t)),
    [recentIds],
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return TOOLS_REGISTRY.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q)),
    );
  }, [query]);

  const openTool = (tool: ToolMeta) => {
    onOpenTool(tool.id);
    onNavigate(tool.route);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* Editorial Hero */}
      <section className="py-20 sm:py-28 lg:py-32">
        <div className="max-w-3xl">
          <PrivacyNote />

          <h1 className="mt-7 font-serif text-[clamp(2.75rem,6.5vw,5.15rem)] leading-[1.03] font-normal tracking-[-0.03em] text-[var(--v6-ink)]">
            Create. <span className="italic text-[var(--v6-accent)]">Refine.</span> Transform.
          </h1>

          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-[var(--v6-ink-muted)] sm:text-[18px]">
            A collection of free creative tools, powered directly by your browser.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('#/explore')}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--v6-ink)] px-5 py-2.5 text-sm font-medium text-[var(--v6-bg)] transition-opacity hover:opacity-85"
            >
              <span>Explore Tools</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('#/about')}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--v6-border-strong)] bg-transparent px-5 py-2.5 text-sm font-medium text-[var(--v6-ink)] transition-colors hover:bg-[var(--v6-surface-subtle)]"
            >
              <span>Discover Studio</span>
            </button>
          </div>
        </div>

        {/* Inline search */}
        <div className="relative mt-14 max-w-xl">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--v6-ink-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools — enhancer, color match, compressor, poster, docx…"
            aria-label="Search creative tools"
            className="w-full rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] py-3 pr-4 pl-10 text-sm text-[var(--v6-ink)] placeholder:text-[var(--v6-ink-subtle)] focus:border-[var(--v6-ink)] focus:outline-none"
          />

          {query.trim() && (
            <div className="mt-2 overflow-hidden rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)]">
              {searchResults.length > 0 ? (
                <ul className="divide-y divide-[var(--v6-border)]">
                  {searchResults.map((tool) => (
                    <li key={tool.id}>
                      <button
                        type="button"
                        onClick={() => openTool(tool)}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[var(--v6-surface-subtle)]"
                      >
                        <div>
                          <div className="text-sm font-medium text-[var(--v6-ink)]">{tool.name}</div>
                          <div className="mt-0.5 text-xs text-[var(--v6-ink-muted)]">
                            {tool.categoryLabel} · {tool.engine}
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--v6-ink-subtle)]" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-3 text-xs text-[var(--v6-ink-muted)]">
                  No tools match “{query.trim()}”.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Recently used */}
      {recentTools.length > 0 && (
        <section className="border-t border-[var(--v6-border)] py-12">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
              Recently Used
            </h2>
            <span className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">
              Stored locally
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {recentTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => openTool(tool)}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--v6-border)] bg-[var(--v6-surface)] px-3.5 py-2 text-xs font-medium text-[var(--v6-ink)] transition-colors hover:border-[var(--v6-ink)]"
              >
                <span>{tool.name}</span>
                <span className="text-[var(--v6-ink-subtle)]">/ {tool.categoryLabel}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Tools — editorial hairline list */}
      <section className="border-t border-[var(--v6-border)] py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
              Featured Workspace
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal tracking-tight text-[var(--v6-ink)]">
              Essential creative tools
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('#/explore')}
            className="text-xs font-medium text-[var(--v6-ink-muted)] transition-colors hover:text-[var(--v6-accent)]"
          >
            View all {TOOLS_REGISTRY.length} tools →
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 divide-y divide-[var(--v6-border)] border-y border-[var(--v6-border)] md:grid-cols-2 md:divide-y-0">
          {featuredTools.map((tool, index) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => openTool(tool)}
              className={`group flex flex-col justify-between gap-5 py-7 text-left transition-colors hover:bg-[var(--v6-surface)]/70 ${
                index % 2 === 0 ? 'md:pr-10 md:border-r md:border-[var(--v6-border)]' : 'md:pl-10'
              } ${index >= 2 ? 'md:border-t md:border-[var(--v6-border)]' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">
                    {String(index + 1).padStart(2, '0')} / {tool.categoryLabel}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--v6-ink-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--v6-accent)]" />
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-[var(--v6-ink)]">
                  {tool.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--v6-ink-muted)]">
                  {tool.description}
                </p>
              </div>
              <p className="font-mono text-[11px] text-[var(--v6-ink-subtle)]">
                {tool.engine} · {tool.status}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-16">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--v6-ink-subtle)]">
          Studios
        </p>
        <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate(cat.route)}
              className="group flex flex-col justify-between border-t border-[var(--v6-border-strong)] pt-5 text-left transition-colors hover:border-[var(--v6-accent)]"
            >
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--v6-ink)] group-hover:text-[var(--v6-accent)]">
                  {cat.label}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--v6-ink-muted)]">
                  {cat.description}
                </p>
              </div>
              <span className="mt-5 font-mono text-[11px] text-[var(--v6-ink-subtle)] group-hover:text-[var(--v6-ink)]">
                Open studio →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Short editorial about strip */}
      <section className="border-t border-[var(--v6-border)] py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="font-serif text-2xl font-normal tracking-tight text-[var(--v6-ink)]">
              Built for focus, zero uploads required.
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[var(--v6-ink-muted)] md:col-span-7">
            <p>
              IMMSZKYY V6 brings everyday photo processing, video compression, layout design, and document editing into one quiet browser workspace. No sign-ups, no cloud queues, and no hidden APIs.
            </p>
            <p>
              Every tool states plainly whether it runs classical pixel algorithms, canvas engines, or client-side WebAssembly — and experimental modules are marked openly.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('#/about')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--v6-ink)] underline underline-offset-4 hover:text-[var(--v6-accent)]"
            >
              Read architecture &amp; limitations
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
