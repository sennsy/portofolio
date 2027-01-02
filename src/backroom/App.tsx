import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimate,
  useReducedMotion,
} from 'motion/react';
import {
  BarChart3,
  Bell,
  CalendarDays,
  ChevronRight,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  Moon,
  MoreHorizontal,
  Search,
  Settings,
  SquareCheckBig,
  Sun,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { CalendarView, DashboardView, TasksView, type DialogKind } from './components/CorePages';
import { EkaAriDashboard } from './components/EkaAriPortal';
import {
  AnalyticsView,
  HelpView,
  SettingsView,
  SitesView,
  TeamView,
} from './components/ExtendedPages';
import { LiquidLogin } from './components/LiquidLogin';
import { QuizAdminTab } from './components/QuizAdminTab';
import { Avatar, Logo, ModalDialog, viewV, type DialogField } from './components/Primitives';
import { clearQuizSessionToken } from './lib/quizDeploy';
import {
  dayOffset,
  daysBetween,
  E_IN,
  E_INOUT,
  E_OUT,
  hms,
  iso,
  KINDS,
  loadBackroomState,
  ME,
  noon,
  parseIso,
  saveBackroomState,
  TAGS,
  TINTS,
  DEPTS,
  type BackroomState,
  type Dept,
  type Kind,
  type Notice,
  type Pri,
  type Tag,
  type Theme,
  type View,
} from './lib/data';

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Menu',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'tasks', label: 'Tasks', icon: SquareCheckBig, badge: true },
      { id: 'calendar', label: 'Calendar', icon: CalendarDays },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'team', label: 'Team', icon: Users },
      { id: 'sites', label: 'Sites', icon: Globe },
      { id: 'quiz', label: 'Kuis Kelas', icon: GraduationCap },
    ],
  },
  {
    label: 'General',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'help', label: 'Help', icon: LifeBuoy },
    ],
  },
];

const MOBILE_TABS: { id: View | 'more'; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: SquareCheckBig },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

const MORE_ITEMS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'sites', label: 'Sites', icon: Globe },
  { id: 'quiz', label: 'Kuis Kelas', icon: GraduationCap },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help', icon: LifeBuoy },
];

export function App() {
  const [state, setState] = useState<BackroomState>(() => loadBackroomState());
  const [unlocked, setUnlocked] = useState(false);
  const [teacherMode, setTeacherMode] = useState(false);
  const [view, setView] = useState<View>('dashboard');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [trayOpen, setTrayOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [tracker, setTracker] = useState<{ running: boolean; acc: number; since: number }>(() => ({
    running: false,
    acc: loadBackroomState().trackedSeconds,
    since: 0,
  }));
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [meetingAt, setMeetingAt] = useState<number | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});
  const railFirst = useRef(true);
  const [railScope, animateRail] = useAnimate();
  const reduce = useReducedMotion();

  const today = useMemo(() => noon(), []);
  const q = query.trim().toLowerCase();

  // Persist workspace state locally
  useEffect(() => {
    saveBackroomState(state);
  }, [state]);

  // Keep elapsed clock ticking while tracker or meeting timer runs
  useEffect(() => {
    if (!tracker.running && meetingAt === null) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [tracker.running, meetingAt]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Clear fresh highlight ring after entrance
  useEffect(() => {
    if (!fresh.size) return;
    const id = window.setTimeout(() => setFresh(new Set()), 2200);
    return () => window.clearTimeout(id);
  }, [fresh]);

  // Cmd/Ctrl+K focuses search
  useEffect(() => {
    if (!unlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        if (trayOpen) setTrayOpen(false);
        else if (sheetOpen) setSheetOpen(false);
        else if (!dialog && query) setQuery('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlocked, trayOpen, sheetOpen, dialog, query]);

  // Close notification tray on outside click
  useEffect(() => {
    if (!trayOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (trayRef.current?.contains(target) || bellRef.current?.contains(target)) return;
      setTrayOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [trayOpen]);

  // Gliding sidebar active indicator rail
  useLayoutEffect(() => {
    if (!unlocked) return;
    const navEl = navRef.current;
    const btnEl = itemRefs.current[view];
    if (!navEl || !btnEl || !railScope.current) return;
    const top = btnEl.getBoundingClientRect().top - navEl.getBoundingClientRect().top + 9;
    const height = Math.max(20, btnEl.getBoundingClientRect().height - 18);
    if (railFirst.current || reduce) {
      railFirst.current = false;
      animateRail(railScope.current, { y: top, height, opacity: 1 }, { duration: 0 });
    } else {
      animateRail(
        railScope.current,
        { y: top, height, opacity: 1 },
        { duration: 0.36, ease: E_OUT },
      );
    }
  }, [view, unlocked, reduce, animateRail, railScope]);

  const showToast = (msg: string) => setToast(msg);

  const setTheme = (t: Theme) => setState((prev) => ({ ...prev, theme: t }));
  const toggleTheme = () => setTheme(state.theme === 'dark' ? 'light' : 'dark');

  const go = (next: View) => {
    setView(next);
    setSheetOpen(false);
    setTrayOpen(false);
  };

  const lockBackroom = () => {
    setTrayOpen(false);
    setSheetOpen(false);
    setDialog(null);
    setMeetingAt(null);
    setTracker((t) => (t.running ? { running: false, acc: t.acc + Math.floor((Date.now() - t.since) / 1000), since: 0 } : t));
    clearQuizSessionToken();
    setUnlocked(false);
  };

  const elapsed = tracker.running
    ? tracker.acc + Math.max(0, Math.floor((nowTick - tracker.since) / 1000))
    : tracker.acc;

  const meetingFor = meetingAt !== null ? Math.max(0, Math.floor((nowTick - meetingAt) / 1000)) : null;

  const handleTracker = (action: 'toggle' | 'stop') => {
    const now = Date.now();
    if (action === 'toggle') {
      if (tracker.running) {
        const nextAcc = tracker.acc + Math.max(0, Math.floor((now - tracker.since) / 1000));
        setTracker({ running: false, acc: nextAcc, since: 0 });
        setState((prev) => ({ ...prev, trackedSeconds: nextAcc }));
        showToast(`Paused at ${hms(nextAcc)}`);
      } else {
        setTracker((prev) => ({ running: true, acc: prev.acc, since: now }));
        setNowTick(now);
        showToast('Time tracker running');
      }
      return;
    }

    const total = tracker.running
      ? tracker.acc + Math.max(0, Math.floor((now - tracker.since) / 1000))
      : tracker.acc;
    const sessionMinutes = Math.max(1, Math.round(total / 60));
    setTracker({ running: false, acc: 0, since: 0 });
    setState((prev) => {
      const nextBars = [...prev.loggedHours];
      const dayIdx = new Date().getDay();
      nextBars[dayIdx] = Math.min(100, (nextBars[dayIdx] ?? 60) + Math.max(4, Math.min(18, Math.round(total / 300))));
      return {
        ...prev,
        trackedSeconds: prev.trackedSeconds + total,
        loggedHours: nextBars,
      };
    });
    showToast(`Logged ${sessionMinutes}m to today`);
  };

  const handleMeeting = () => {
    if (meetingAt !== null) {
      setMeetingAt(null);
      showToast('Left meeting');
    } else {
      const now = Date.now();
      setMeetingAt(now);
      setNowTick(now);
      showToast("Joined D' Alay Café sync");
    }
  };

  const handleDeleteProject = (id: string) => {
    setState((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      if (!target) return prev;
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        stats: {
          ...prev.stats,
          total: Math.max(0, prev.stats.total - 1),
          running: target.status === 'active' ? Math.max(0, prev.stats.running - 1) : prev.stats.running,
          ended: target.status === 'done' ? Math.max(0, prev.stats.ended - 1) : prev.stats.ended,
          pending: target.status === 'pending' ? Math.max(0, prev.stats.pending - 1) : prev.stats.pending,
        },
      };
    });
    showToast('Project removed');
  };

  const handleDeleteEvent = (id: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
    showToast('Event deleted');
  };

  const openCount = state.tasks.filter((t) => t.status !== 'done').length;
  const doneCount = state.tasks.filter((t) => t.status === 'done').length;
  const sprintPct = Math.round((doneCount / Math.max(1, state.tasks.length)) * 100);
  const unreadCount = state.notices.filter((n) => n.unread).length;

  const dialogConfig = useMemo((): { title: string; submit: string; fields: DialogField[] } | null => {
    if (!dialog) return null;
    if (dialog === 'project') {
      return {
        title: 'Add project',
        submit: 'Create project',
        fields: [
          { name: 'name', label: 'Project name', type: 'text', value: '' },
          { name: 'due', label: 'Due date', type: 'date', value: iso(dayOffset(today, 14)), min: iso(today) },
          { name: 'route', label: 'Route (optional)', type: 'text', value: '' },
        ],
      };
    }
    if (dialog === 'member') {
      return {
        title: 'Invite member',
        submit: 'Add to team',
        fields: [
          { name: 'name', label: 'Full name', type: 'text', value: '' },
          { name: 'task', label: 'Role / current focus', type: 'text', value: '' },
          { name: 'dept', label: 'Department', type: 'select', value: DEPTS[0], options: [...DEPTS] },
        ],
      };
    }
    if (dialog === 'task') {
      return {
        title: 'New task',
        submit: 'Add task',
        fields: [
          { name: 'title', label: 'Task title', type: 'text', value: '' },
          { name: 'tag', label: 'Area', type: 'select', value: TAGS[0], options: [...TAGS] },
          { name: 'pri', label: 'Priority', type: 'select', value: 'Medium', options: ['High', 'Medium', 'Low'] },
          { name: 'due', label: 'Due date', type: 'date', value: iso(dayOffset(today, 3)) },
        ],
      };
    }
    return {
      title: 'Add event',
      submit: 'Schedule',
      fields: [
        { name: 'title', label: 'Event title', type: 'text', value: '' },
        { name: 'date', label: 'Date', type: 'date', value: iso(today) },
        { name: 'from', label: 'Start time', type: 'time', value: '14:00' },
        { name: 'to', label: 'End time', type: 'time', value: '15:00' },
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          value: 'Meeting',
          options: Object.values(KINDS),
        },
      ],
    };
  }, [dialog, today]);

  const handleDialogSubmit = (v: Record<string, string>) => {
    const id = `${dialog?.[0] ?? 'x'}${Date.now()}`;
    if (dialog === 'project') {
      const name = v.name.trim();
      if (!name) return;
      const due = v.due ? daysBetween(today, parseIso(v.due)) : 14;
      const route = v.route?.trim() || undefined;
      setState((prev) => ({
        ...prev,
        projects: [{ id, name, due, pico: 'new', route, status: 'active' }, ...prev.projects],
        stats: {
          ...prev.stats,
          total: prev.stats.total + 1,
          running: prev.stats.running + 1,
        },
      }));
      showToast(`Added project “${name}”`);
    } else if (dialog === 'member') {
      const name = v.name.trim();
      if (!name) return;
      const task = v.task.trim() || 'Onboarding';
      const dept = (v.dept as Dept) || 'Engineering';
      const tint = TINTS[state.people.length % TINTS.length];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'member';
      setState((prev) => ({
        ...prev,
        team: [{ id, name, tint, task, state: 'prog' }, ...prev.team],
        people: [
          ...prev.people,
          {
            id,
            name,
            tint,
            role: task,
            dept,
            location: 'Remote',
            email: `${slug}@immszky.my.id`,
            presence: 'online',
            capacity: 20,
          },
        ],
      }));
      showToast(`${name} added to team`);
    } else if (dialog === 'task') {
      const title = v.title.trim();
      if (!title) return;
      const priMap: Record<string, Pri> = { High: 'high', Medium: 'med', Low: 'low' };
      const tag = (TAGS.includes(v.tag as Tag) ? v.tag : 'Frontend') as Tag;
      const pri = priMap[v.pri] ?? 'med';
      const due = v.due ? daysBetween(today, parseIso(v.due)) : 3;
      setState((prev) => ({
        ...prev,
        tasks: [
          { id, title, tag, pri, status: 'todo', due, who: [ME], prog: 0, notes: 0 },
          ...prev.tasks,
        ],
      }));
      setFresh(new Set([id]));
      showToast(`Task “${title}” added`);
    } else if (dialog === 'event') {
      const title = v.title.trim();
      if (!title) return;
      const kindEntry = Object.entries(KINDS).find(([, label]) => label === v.kind);
      const kind = (kindEntry?.[0] ?? 'meeting') as Kind;
      const d = v.date ? daysBetween(today, parseIso(v.date)) : 0;
      setState((prev) => ({
        ...prev,
        events: [
          ...prev.events,
          { id, d, from: v.from || '14:00', to: v.to || '15:00', title, kind, who: [ME] },
        ],
      }));
      showToast(`Scheduled “${title}”`);
    }
    setDialog(null);
  };

  const handleOpenNotice = (n: Notice) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.map((x) => (x.id === n.id ? { ...x, unread: false } : x)),
    }));
    go(n.view);
  };

  const markAllRead = () => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => ({ ...n, unread: false })),
    }));
    showToast('All notifications read');
  };

  if (!unlocked) {
    if (teacherMode) {
      return (
        <EkaAriDashboard
          onSignedOut={() => {
            clearQuizSessionToken();
            setTeacherMode(false);
          }}
        />
      );
    }
    return (
      <MotionConfig reducedMotion="user">
        <LiquidLogin
          theme={state.theme}
          onToggleTheme={toggleTheme}
          onSuccess={(role) => {
            if (role === 'teacher') {
              setTeacherMode(true);
            } else {
              setUnlocked(true);
              showToast('Welcome back to Backroom');
            }
          }}
        />
      </MotionConfig>
    );
  }

  const rootStyle = { '--fy-a': state.accent } as CSSProperties;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`fy-root min-h-screen w-full transition-colors duration-300 ${state.theme === 'dark' ? 'fy-dark' : ''}`}
        style={rootStyle}
      >
        <div className="mx-auto flex min-h-screen max-w-[1600px] gap-4 p-3 md:gap-5 md:p-5">
          {/* Desktop Sidebar */}
          <aside className="sticky top-5 hidden h-[calc(100vh-40px)] w-[244px] flex-none flex-col rounded-[26px] border border-border bg-card p-5 shadow-[var(--fy-shadow)] lg:flex">
            <a
              href="/"
              className="fy-focus mb-6 flex items-center gap-3 rounded-xl px-1 py-1 text-foreground no-underline"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-mark)]">
                <Logo className="h-6 w-6" />
              </span>
              <span className="flex flex-col">
                <span className="text-[18px] font-bold leading-tight tracking-[-0.02em]">
                  Backroom
                </span>
                <span className="text-[11px] font-medium text-muted-foreground">
                  immszky.my.id
                </span>
              </span>
            </a>

            <nav ref={navRef} aria-label="Primary" className="fy-noscroll relative flex-1 overflow-y-auto pr-1">
              <span
                ref={railScope}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-10 w-1 rounded-full bg-[var(--fy-600)] opacity-0"
              />
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="mb-5">
                  <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {group.label}
                  </div>
                  <div className="grid gap-1">
                    {group.items.map((item) => {
                      const active = view === item.id;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[item.id] = el;
                          }}
                          type="button"
                          onClick={() => go(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className={`fy-focus flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl border-0 px-3.5 text-left text-[14.5px] transition-colors ${
                            active
                              ? 'bg-[var(--fy-soft)] font-semibold text-foreground'
                              : 'bg-transparent font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <Icon
                            size={19}
                            className={active ? 'text-[var(--fy-mark)]' : 'text-current'}
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.badge && openCount > 0 && (
                            <span
                              className={`grid min-w-[22px] place-items-center rounded-full px-1.5 text-[11px] font-bold leading-[20px] ${
                                active
                                  ? 'bg-[var(--fy-700)] text-[#f2f8f4]'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {openCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Sprint Progress Swirl Card */}
            <div className="fy-swirl mt-4 rounded-[20px] p-4">
              <div className="flex items-center justify-between text-[12px] font-medium text-[#d4ebdd]">
                <span>Studio sprint</span>
                <span className="font-bold text-white">{sprintPct}%</span>
              </div>
              <div className="mt-1 text-[15px] font-semibold leading-snug text-white">
                {doneCount}/{state.tasks.length} tasks shipped
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#e6f5ec] transition-[width] duration-500"
                  style={{ width: `${sprintPct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => go('tasks')}
                className="fy-focus mt-3.5 flex h-9 w-full cursor-pointer items-center justify-center gap-1 rounded-full border-0 bg-white text-[13px] font-semibold text-[#0d2217] transition-transform hover:scale-[1.02]"
              >
                Open board <ChevronRight size={15} />
              </button>
            </div>

            <button
              type="button"
              onClick={lockBackroom}
              className="fy-focus mt-3 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-muted text-[13px] font-semibold text-muted-foreground transition-colors hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]"
            >
              <Lock size={15} /> Lock Backroom
            </button>
          </aside>

          {/* Main Column */}
          <div className="flex min-w-0 flex-1 flex-col gap-4 pb-24 lg:pb-6">
            {/* Top Bar */}
            <header className="sticky top-3 z-30 flex items-center justify-between gap-3 rounded-[22px] border border-border bg-card px-3.5 py-2.5 shadow-[var(--fy-shadow)] md:top-5 md:px-5 md:py-3">
              {/* Mobile Logo */}
              <a
                href="/"
                className="fy-focus flex items-center gap-2 rounded-xl text-foreground no-underline lg:hidden"
                aria-label="Backroom home"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-mark)]">
                  <Logo className="h-5 w-5" />
                </span>
              </a>

              {/* Search */}
              <div className="relative flex max-w-[420px] flex-1 items-center">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 text-muted-foreground"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tasks, projects, sites…"
                  aria-label="Search workspace"
                  className="h-11 w-full rounded-full border border-border bg-muted pl-10 pr-16 text-[14px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-[var(--fy-600)]"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="fy-focus absolute right-2 grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-card text-muted-foreground hover:text-foreground"
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3 hidden rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground sm:inline-block">
                    ⌘K
                  </kbd>
                )}
              </div>

              {/* Right Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
                  className="fy-focus grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-[var(--fy-soft)]"
                >
                  {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                <button
                  type="button"
                  onClick={lockBackroom}
                  aria-label="Lock Backroom"
                  title="Lock Backroom"
                  className="fy-focus grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)] lg:hidden"
                >
                  <Lock size={17} />
                </button>

                <div className="relative">
                  <button
                    ref={bellRef}
                    type="button"
                    onClick={() => setTrayOpen((o) => !o)}
                    aria-expanded={trayOpen}
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className="fy-focus relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-[var(--fy-soft)]"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--fy-rose)] ring-2 ring-card" />
                    )}
                  </button>

                  <AnimatePresence>
                    {trayOpen && (
                      <motion.div
                        ref={trayRef}
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        transition={{ duration: 0.2, ease: E_OUT }}
                        className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-[20px] bg-card p-3 shadow-[var(--fy-pop)]"
                      >
                        <div className="flex items-center justify-between px-2 pb-2 pt-1">
                          <span className="text-[14px] font-semibold">Notifications</span>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllRead}
                              className="fy-focus cursor-pointer rounded-md border-0 bg-transparent px-1.5 py-0.5 text-[12px] font-semibold text-[var(--fy-text)] hover:bg-[var(--fy-soft)]"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="grid max-h-[320px] gap-1 overflow-y-auto">
                          {state.notices.map((n) => {
                            const p = state.people.find((x) => x.id === n.who);
                            return (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => handleOpenNotice(n)}
                                className={`fy-focus flex w-full cursor-pointer items-start gap-2.5 rounded-xl border-0 p-2.5 text-left transition-colors ${
                                  n.unread ? 'bg-[var(--fy-soft)]' : 'bg-transparent hover:bg-muted'
                                }`}
                              >
                                <Avatar
                                  name={p?.name ?? 'Team'}
                                  tint={p?.tint ?? '#cdeccf'}
                                  size={34}
                                />
                                <span className="min-w-0 flex-1 text-[13px] leading-snug">
                                  <strong className="font-semibold text-foreground">
                                    {p?.name ?? 'Someone'}
                                  </strong>{' '}
                                  <span className="text-muted-foreground">{n.verb}</span>{' '}
                                  <span className="font-medium text-foreground">{n.what}</span>
                                  {n.tail ? (
                                    <span className="text-muted-foreground"> {n.tail}</span>
                                  ) : null}
                                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                    {n.ago} ago
                                  </span>
                                </span>
                                {n.unread && (
                                  <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-[var(--fy-600)]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={() => go('settings')}
                  className="fy-focus flex cursor-pointer items-center gap-2.5 rounded-full border-0 bg-transparent p-1 pr-2 text-left transition-colors hover:bg-muted"
                >
                  <Avatar name={state.profile.name} tint="#f4c9b4" size={38} />
                  <span className="hidden min-w-0 sm:block">
                    <span className="block truncate text-[13.5px] font-semibold leading-tight text-foreground">
                      {state.profile.name}
                    </span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">
                      {state.profile.role}
                    </span>
                  </span>
                </button>
              </div>
            </header>

            {/* Active Page */}
            <main className="flex min-w-0 flex-1 flex-col rounded-[26px] border border-border bg-muted/60 p-4 md:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={view}
                  variants={viewV}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="flex min-w-0 flex-1 flex-col gap-5"
                >
                  {view === 'dashboard' && (
                    <DashboardView
                      q={q}
                      stats={state.stats}
                      projects={state.projects}
                      team={state.team}
                      loggedHours={state.loggedHours}
                      today={today}
                      elapsed={elapsed}
                      running={tracker.running}
                      meetingFor={meetingFor}
                      onTracker={handleTracker}
                      onMeeting={handleMeeting}
                      onDialog={setDialog}
                      onGo={go}
                      onDeleteProject={handleDeleteProject}
                    />
                  )}
                  {view === 'tasks' && (
                    <TasksView
                      q={q}
                      tasks={state.tasks}
                      setTasks={(updater) =>
                        setState((prev) => ({
                          ...prev,
                          tasks: typeof updater === 'function' ? updater(prev.tasks) : updater,
                        }))
                      }
                      people={state.people}
                      today={today}
                      fresh={fresh}
                      onDialog={setDialog}
                      onToast={showToast}
                    />
                  )}
                  {view === 'calendar' && (
                    <CalendarView
                      q={q}
                      events={state.events}
                      people={state.people}
                      today={today}
                      weekStart={state.weekStart}
                      onAddEvent={() => setDialog('event')}
                      onDeleteEvent={handleDeleteEvent}
                    />
                  )}
                  {view === 'analytics' && (
                    <AnalyticsView
                      tasks={state.tasks}
                      people={state.people}
                      trackedSeconds={state.trackedSeconds}
                      loggedHours={state.loggedHours}
                      onToast={showToast}
                    />
                  )}
                  {view === 'team' && (
                    <TeamView
                      q={q}
                      people={state.people}
                      tasks={state.tasks}
                      onInvite={() => setDialog('member')}
                    />
                  )}
                  {view === 'sites' && <SitesView q={q} />}
                  {view === 'quiz' && <QuizAdminTab onToast={showToast} />}
                  {view === 'settings' && (
                    <SettingsView
                      state={state}
                      onTheme={setTheme}
                      onAccent={(accent) => {
                        setState((prev) => ({ ...prev, accent }));
                        showToast('Accent updated');
                      }}
                      onWeekStart={(weekStart) => {
                        setState((prev) => ({ ...prev, weekStart }));
                        showToast(`Week starts on ${weekStart === 1 ? 'Monday' : 'Sunday'}`);
                      }}
                      onProfile={(profile) => {
                        setState((prev) => ({ ...prev, profile }));
                        showToast('Profile saved');
                      }}
                      onToggleNotif={(idx) =>
                        setState((prev) => ({
                          ...prev,
                          notificationsEnabled: prev.notificationsEnabled.map((v, i) =>
                            i === idx ? !v : v,
                          ),
                        }))
                      }
                      onImportState={(next) => {
                        setState(next);
                        setTracker({ running: false, acc: next.trackedSeconds, since: 0 });
                        showToast('Backup restored');
                      }}
                      onResetState={() => {
                        localStorage.removeItem('immszky-backroom-state-v1');
                        const freshState = loadBackroomState();
                        setState(freshState);
                        setTracker({ running: false, acc: freshState.trackedSeconds, since: 0 });
                        showToast('Workspace reset to defaults');
                      }}
                      onLock={lockBackroom}
                      onToast={showToast}
                    />
                  )}
                  {view === 'help' && <HelpView q={q} />}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-[22px] border border-border bg-card/95 px-2 py-1.5 shadow-[var(--fy-pop)] backdrop-blur-md lg:hidden"
        >
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.id === 'more'
                ? sheetOpen || MORE_ITEMS.some((m) => m.id === view)
                : view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => (tab.id === 'more' ? setSheetOpen((s) => !s) : go(tab.id))}
                className={`fy-focus flex flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-2xl border-0 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--fy-soft)] text-[var(--fy-mark)]'
                    : 'bg-transparent text-muted-foreground'
                }`}
              >
                <Icon size={19} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Mobile More Sheet */}
        <AnimatePresence>
          {sheetOpen && (
            <motion.div
              className="fixed inset-0 z-50 flex items-end bg-black/45 p-3 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: E_INOUT }}
              onClick={() => setSheetOpen(false)}
            >
              <motion.div
                initial={{ y: 80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 60, opacity: 0 }}
                transition={{ duration: 0.26, ease: E_OUT }}
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-[24px] bg-card p-4 shadow-[var(--fy-pop)]"
              >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
                <div className="grid gap-1.5">
                  {MORE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = view === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => go(item.id)}
                        className={`fy-focus flex h-12 w-full cursor-pointer items-center gap-3 rounded-xl border-0 px-3.5 text-[15px] font-medium ${
                          active
                            ? 'bg-[var(--fy-soft)] font-semibold text-foreground'
                            : 'bg-transparent text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Icon size={19} className={active ? 'text-[var(--fy-mark)]' : ''} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={lockBackroom}
                    className="fy-focus mt-1 flex h-12 w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-muted px-3.5 text-[15px] font-semibold text-[var(--fy-rose)]"
                  >
                    <Lock size={19} />
                    <span>Lock Backroom</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal Dialog */}
        <AnimatePresence>
          {dialogConfig && (
            <ModalDialog
              title={dialogConfig.title}
              fields={dialogConfig.fields}
              submit={dialogConfig.submit}
              onClose={() => setDialog(null)}
              onSubmit={handleDialogSubmit}
            />
          )}
        </AnimatePresence>

        {/* Toast Pill */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.95 }}
              transition={{ duration: 0.22, ease: E_IN }}
              className="pointer-events-none fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[var(--fy-deep)] px-5 py-2.5 text-[13.5px] font-semibold text-[#f1f8f3] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.45)] lg:bottom-6"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
