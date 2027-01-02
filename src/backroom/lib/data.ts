export type View = 'dashboard' | 'tasks' | 'calendar' | 'analytics' | 'team' | 'sites' | 'quiz' | 'settings' | 'help';
export type Theme = 'light' | 'dark';
export type Status = 'todo' | 'progress' | 'review' | 'done';
export type Tag = 'Design' | 'Backend' | 'Frontend' | 'QA' | 'Marketing';
export type Pri = 'high' | 'med' | 'low';
export type Kind = 'meeting' | 'team' | 'review' | 'deadline' | 'social';
export type Pico = 'api' | 'flow' | 'dash' | 'speed' | 'qa' | 'new';
export type PresenceState = 'online' | 'focus' | 'offline';
export type Dept = 'Engineering' | 'Design' | 'Product' | 'Marketing' | 'QA';

export interface Person {
  id: string;
  name: string;
  tint: string;
  role: string;
  dept: Dept;
  location: string;
  email: string;
  presence: PresenceState;
  capacity: number; // hours allocated out of 40
}

export interface Task {
  id: string;
  title: string;
  tag: Tag;
  pri: Pri;
  status: Status;
  due: number; // offset days from today
  who: string[];
  prog: number; // 0..1
  notes: number;
  description?: string;
}

export interface Project {
  id: string;
  name: string;
  due: number;
  pico: Pico;
  route?: string;
  status?: 'active' | 'done' | 'pending';
}

export interface TeamRow {
  id: string;
  name: string;
  tint: string;
  task: string;
  state: 'done' | 'prog' | 'pend';
}

export interface CalEvent {
  id: string;
  d: number;
  from: string;
  to: string;
  title: string;
  kind: Kind;
  who: string[];
}

export interface Notice {
  id: string;
  who: string;
  verb: string;
  what: string;
  tail: string;
  ago: string;
  unread: boolean;
  view: View;
}

export interface Profile {
  name: string;
  email: string;
  role: string;
  tz: string;
  bio: string;
}

export interface SiteRoute {
  id: string;
  label: string;
  path: string;
  stack: string;
  status: 'Live' | 'Experimental' | 'Archive';
  notes: string;
  updated: string;
}

export interface BackroomState {
  theme: Theme;
  accent: string;
  weekStart: 0 | 1;
  profile: Profile;
  tasks: Task[];
  projects: Project[];
  team: TeamRow[];
  people: Person[];
  events: CalEvent[];
  notices: Notice[];
  notificationsEnabled: boolean[];
  trackedSeconds: number;
  loggedHours: number[];
  stats: { total: number; ended: number; running: number; pending: number };
}

export const ME = 'tm';
export const STORAGE_KEY = 'immszky-backroom-state-v1';

export const STATUSES: { id: Status; label: string; dot: string }[] = [
  { id: 'todo', label: 'To do', dot: 'var(--fy-hatch)' },
  { id: 'progress', label: 'In progress', dot: '#e8a317' },
  { id: 'review', label: 'In review', dot: '#3b5bdb' },
  { id: 'done', label: 'Done', dot: 'var(--fy-600)' },
];

export const KINDS: Record<Kind, string> = {
  meeting: 'Meeting',
  team: 'Team',
  review: 'Review',
  deadline: 'Deadline',
  social: 'Social',
};

export const PRI_LABEL: Record<Pri, string> = { high: 'High', med: 'Medium', low: 'Low' };
export const TAGS: Tag[] = ['Design', 'Backend', 'Frontend', 'QA', 'Marketing'];
export const DEPTS: Dept[] = ['Engineering', 'Design', 'Product', 'Marketing', 'QA'];
export const TINTS = ['#f4c9b4', '#f6c6c2', '#cdeccf', '#cfd6f7', '#f5dfb5', '#e5d3f5', '#c9ebf0', '#fde2c4', '#d8eccb'];

export const ACCENTS = [
  { id: '#1d7347', label: 'Forest', hex: '#1d7347' },
  { id: '#1f4fa8', label: 'Ocean', hex: '#1f4fa8' },
  { id: '#0f766e', label: 'Teal', hex: '#0f766e' },
  { id: '#b1491d', label: 'Ember', hex: '#b1491d' },
];

export const TZS = ['GMT+7 · Jakarta', 'GMT+8 · Makassar', 'GMT+0 · London', 'GMT−5 · New York'];

export const SWITCHES = [
  { t: 'Task assigned to me', d: 'When someone hands you a task or adds you to one.' },
  { t: 'Mentions & comments', d: 'Replies and @mentions on tasks you follow.' },
  { t: 'Meeting reminders', d: 'Ten minutes before anything on your calendar.' },
  { t: 'Weekly digest', d: 'A Monday summary of what shipped and what slipped.' },
  { t: 'Release notes', d: 'New studio updates across immszky.my.id.' },
];

export const SITE_ROUTES: SiteRoute[] = [
  { id: 'main', label: 'Main Portfolio', path: '/', stack: 'React + HelixRibbonHero + WebP', status: 'Live', notes: 'Asymmetric 4-room showcase + optimized assets (~830 KB).', updated: '2026-12-29' },
  { id: 'v6', label: 'IMMSZKYY V6 Studio', path: '/v6/', stack: 'React + Fabric + TipTap + FFmpeg WASM', status: 'Live', notes: '100% client-side Photo, Video, Design & Document studios.', updated: '2026-12-29' },
  { id: 'v5', label: '3D Story Experience', path: '/v5/', stack: 'Three.js r128 + 11 shader/FX passes', status: 'Live', notes: 'Scroll-driven 3D Pierrot & couple night scene.', updated: '2026-12-28' },
  { id: 'v4', label: 'Editorial Studio v4', path: '/v4/', stack: 'GSAP + Lenis + Snap Scroll', status: 'Live', notes: 'Motion showcase with dark editorial cards.', updated: '2026-12-20' },
  { id: 'v3', label: 'Four Rooms v3', path: '/v3/', stack: 'Static HTML + Pliant/Host Grotesk', status: 'Archive', notes: 'Reference layout copied into main portfolio closing grid.', updated: '2026-12-14' },
  { id: 'v2', label: 'Portfolio v2', path: '/v2/', stack: 'Vite Multi-Page', status: 'Archive', notes: 'Earlier portfolio iteration.', updated: '2026-11-30' },
  { id: 'v1', label: 'Portfolio v1', path: '/v1/', stack: 'DM Sans + Editorial Layout', status: 'Archive', notes: 'Initial portfolio baseline.', updated: '2026-11-18' },
  { id: 'cafe', label: "D' Alay Café", path: '/d-alay-cafe/', stack: 'Dedicated Microsite', status: 'Live', notes: 'Coffee branding & menu showcase.', updated: '2026-12-05' },
];

export const FAQ_ITEMS = [
  { topic: 'Access', q: 'Where is Backroom data saved?', a: 'All tasks, projects, calendar events, notes, and appearance preferences save locally in your browser via localStorage. You can export or import a JSON backup inside Settings > Security.' },
  { topic: 'Access', q: 'How do I change the admin passcode?', a: 'Open Settings > Security, enter your current passcode, and set a new one (minimum 4 characters). It is hashed with SHA-256 + salt before being stored locally.' },
  { topic: 'Tasks', q: 'How do I move cards between columns on mobile?', a: 'Tap the three-dot menu (⋯) on any Kanban card and choose the destination column (To do, In progress, In review, or Done). On desktop, drag cards directly across columns.' },
  { topic: 'Calendar', q: 'Can I add or remove calendar events?', a: 'Yes. Open Calendar and click Add Event to schedule a meeting, review, team session, deadline, or social event. Select any day to inspect its agenda and delete events.' },
  { topic: 'Analytics', q: 'How are Analytics numbers calculated?', a: 'Completed tasks, cycle velocity, department breakdown, and CSV export compute live from your current Tasks, Team, and Time Tracker data.' },
  { topic: 'Sites', q: 'Do the site links open my live portfolio routes?', a: 'Yes. The Sites page lists every route registered in vite.config.ts and vercel.json so you can jump straight to /, /v1/–/v6/, and /d-alay-cafe/.' },
];

export const SHORTCUTS = [
  { keys: ['⌘', 'K'], label: 'Focus global search' },
  { keys: ['Esc'], label: 'Clear search or close dialog' },
  { keys: ['←', '→'], label: 'Navigate calendar days' },
  { keys: ['↑', '↓'], label: 'Move through menus & tabs' },
  { keys: ['Tab'], label: 'Cycle dialog controls' },
];

export const SEED_PEOPLE: Person[] = [
  { id: 'tm', name: 'Immszkyy', tint: '#f4c9b4', role: 'Founder & Lead', dept: 'Product', location: 'Indonesia', email: 'immszkyy@immszky.my.id', presence: 'online', capacity: 32 },
  { id: 'ad', name: 'Priya Raman', tint: '#f6c6c2', role: 'Design Lead', dept: 'Design', location: 'Jakarta', email: 'priya@immszky.my.id', presence: 'online', capacity: 30 },
  { id: 'ea', name: 'Mateo Silva', tint: '#cdeccf', role: 'Systems Engineer', dept: 'Engineering', location: 'Remote', email: 'mateo@immszky.my.id', presence: 'focus', capacity: 36 },
  { id: 'io', name: 'Hana Kobayashi', tint: '#cfd6f7', role: 'Frontend Dev', dept: 'Engineering', location: 'Tokyo', email: 'hana@immszky.my.id', presence: 'online', capacity: 28 },
  { id: 'do', name: 'Owen Mercer', tint: '#f5dfb5', role: 'Perf Engineer', dept: 'Engineering', location: 'Remote', email: 'owen@immszky.my.id', presence: 'offline', capacity: 20 },
  { id: 'ss', name: 'Sofia Sato', tint: '#e5d3f5', role: 'QA Specialist', dept: 'QA', location: 'Singapore', email: 'sofia@immszky.my.id', presence: 'online', capacity: 26 },
  { id: 'mk', name: 'Maya Kovac', tint: '#c9ebf0', role: 'Visual Designer', dept: 'Design', location: 'Remote', email: 'maya@immszky.my.id', presence: 'focus', capacity: 24 },
  { id: 'lr', name: 'Liam Reyes', tint: '#fde2c4', role: 'Content & Growth', dept: 'Marketing', location: 'Manila', email: 'liam@immszky.my.id', presence: 'online', capacity: 22 },
  { id: 'nb', name: 'Nadia Bello', tint: '#d8eccb', role: 'Brand Strategist', dept: 'Marketing', location: 'Bandung', email: 'nadia@immszky.my.id', presence: 'offline', capacity: 18 },
];

export const SEED_TASKS: Task[] = [
  { id: 't1', title: 'Audit IMMSZKYY V6 mobile responsiveness', tag: 'Design', pri: 'high', status: 'progress', due: 2, who: ['ad', 'mk'], prog: 0.65, notes: 4, description: 'Verify Photo Lab sliders and Design Studio zoom toolbar on 375px viewports.' },
  { id: 't2', title: 'Benchmark FFmpeg WASM compression presets', tag: 'Backend', pri: 'high', status: 'progress', due: 3, who: ['ea', 'tm'], prog: 0.45, notes: 7, description: 'Measure High, Balanced, and Small presets on 720p MP4 clips.' },
  { id: 't3', title: 'Refine portfolio closing 4-room copy', tag: 'Frontend', pri: 'med', status: 'todo', due: 6, who: ['io'], prog: 0, notes: 2 },
  { id: 't4', title: "Update D' Alay Café seasonal menu shots", tag: 'Marketing', pri: 'med', status: 'progress', due: 4, who: ['lr', 'nb'], prog: 0.7, notes: 3 },
  { id: 't5', title: 'Document V6 open-source license notes', tag: 'Backend', pri: 'low', status: 'todo', due: 9, who: ['ea'], prog: 0, notes: 1 },
  { id: 't6', title: 'Safari & Firefox WebGL card regression check', tag: 'QA', pri: 'med', status: 'review', due: 1, who: ['ss'], prog: 0.9, notes: 5 },
  { id: 't7', title: 'Draft launch thread for V6 Creative Studio', tag: 'Marketing', pri: 'low', status: 'todo', due: 12, who: ['lr', 'nb'], prog: 0, notes: 0 },
  { id: 't8', title: 'Compress main portfolio images to WebP', tag: 'Backend', pri: 'high', status: 'done', due: -2, who: ['ad', 'do'], prog: 1, notes: 2 },
  { id: 't9', title: 'Three.js v5 camera angle polish', tag: 'Design', pri: 'med', status: 'review', due: 2, who: ['mk', 'tm'], prog: 0.85, notes: 6 },
  { id: 't10', title: 'Keep home scroll frame time under 8ms', tag: 'Frontend', pri: 'high', status: 'done', due: -1, who: ['do'], prog: 1, notes: 3 },
  { id: 't11', title: 'Prepare Instagram reel teaser for @immszkyy', tag: 'Marketing', pri: 'med', status: 'progress', due: 8, who: ['nb'], prog: 0.3, notes: 1 },
  { id: 't12', title: 'Wire TipTap DOCX export tables & links', tag: 'Frontend', pri: 'high', status: 'done', due: -1, who: ['io', 'tm'], prog: 1, notes: 9 },
  { id: 't13', title: 'Ship /backroom command center layout', tag: 'Frontend', pri: 'high', status: 'done', due: 0, who: ['tm', 'ad'], prog: 1, notes: 4 },
];

export const SEED_PROJECTS: Project[] = [
  { id: 'p1', name: 'IMMSZKYY V6 Studio', due: 3, pico: 'api', route: '/v6/', status: 'active' },
  { id: 'p2', name: "D' Alay Café Microsite", due: 12, pico: 'flow', route: '/d-alay-cafe/', status: 'active' },
  { id: 'p3', name: '3D Story v5 Polish', due: 7, pico: 'dash', route: '/v5/', status: 'active' },
  { id: 'p4', name: 'Main Page Perf Audit', due: 1, pico: 'speed', route: '/', status: 'done' },
  { id: 'p5', name: 'Prewedding Gallery Drop', due: 18, pico: 'qa', status: 'pending' },
];

export const SEED_TEAM_ROWS: TeamRow[] = [
  { id: 'm1', name: 'Priya Raman', tint: '#f6c6c2', task: 'V6 Mobile Layout Polish', state: 'done' },
  { id: 'm2', name: 'Mateo Silva', tint: '#cdeccf', task: 'FFmpeg WASM Presets', state: 'prog' },
  { id: 'm3', name: 'Hana Kobayashi', tint: '#cfd6f7', task: 'Document Studio DOCX Flow', state: 'pend' },
  { id: 'm4', name: 'Owen Mercer', tint: '#f5dfb5', task: 'Main Page Scroll Smoothness', state: 'prog' },
];

export const SEED_EVENTS: CalEvent[] = [
  { id: 'e1', d: 0, from: '10:00', to: '10:30', title: 'Daily studio stand-up', kind: 'team', who: ['ea', 'io', 'do'] },
  { id: 'e2', d: 0, from: '14:00', to: '16:00', title: "D' Alay Café photo & menu sync", kind: 'meeting', who: ['tm', 'lr'] },
  { id: 'e3', d: 1, from: '11:00', to: '12:00', title: 'Design review: V6 Studio', kind: 'review', who: ['ad', 'mk', 'tm'] },
  { id: 'e4', d: 1, from: '17:00', to: '17:30', title: 'WebGL shader QA sign-off', kind: 'deadline', who: ['ss'] },
  { id: 'e5', d: 2, from: '09:30', to: '10:30', title: 'Sprint planning', kind: 'team', who: ['tm', 'ea', 'do', 'io'] },
  { id: 'e6', d: 3, from: '15:00', to: '16:00', title: 'Video Compressor demo', kind: 'review', who: ['ea', 'tm'] },
  { id: 'e7', d: 5, from: '13:00', to: '14:00', title: 'Coffee break & creative review', kind: 'social', who: ['do', 'io', 'ss'] },
  { id: 'e8', d: 6, from: '10:00', to: '11:00', title: 'Prewedding gallery selection', kind: 'review', who: ['io', 'ad'] },
  { id: 'e9', d: 8, from: '16:00', to: '17:00', title: 'V6 public post due', kind: 'deadline', who: ['nb', 'lr'] },
  { id: 'e10', d: 12, from: '14:00', to: '15:00', title: 'Monthly studio retro', kind: 'social', who: ['tm', 'ad', 'ea', 'io', 'do'] },
];

export const SEED_NOTICES: Notice[] = [
  { id: 'n1', who: 'ea', verb: 'moved', what: 'Benchmark FFmpeg WASM presets', tail: 'to In progress', ago: '5m', unread: true, view: 'tasks' },
  { id: 'n2', who: 'ss', verb: 'commented on', what: 'Safari & Firefox WebGL check', tail: '', ago: '28m', unread: true, view: 'tasks' },
  { id: 'n3', who: 'ad', verb: 'booked', what: 'Design review: V6 Studio', tail: 'for tomorrow', ago: '1h', unread: true, view: 'calendar' },
  { id: 'n4', who: 'do', verb: 'shipped', what: 'Main Page WebP Optimization', tail: '(−89% payload)', ago: '3h', unread: false, view: 'sites' },
];

export function createSeedState(): BackroomState {
  return {
    theme: 'light',
    accent: '#1d7347',
    weekStart: 1,
    profile: {
      name: 'Immszkyy',
      email: 'immszkyy@immszky.my.id',
      role: 'Studio Admin',
      tz: TZS[0],
      bio: 'Building calm web experiences, coffee branding, photography, and local creative tools.',
    },
    tasks: SEED_TASKS,
    projects: SEED_PROJECTS,
    team: SEED_TEAM_ROWS,
    people: SEED_PEOPLE,
    events: SEED_EVENTS,
    notices: SEED_NOTICES,
    notificationsEnabled: [true, true, true, false, false],
    trackedSeconds: 5048,
    loggedHours: [60, 86, 74, 96, 95, 70, 85],
    stats: { total: 24, ended: 10, running: 12, pending: 2 },
  };
}

export function loadBackroomState(): BackroomState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<BackroomState>;
    const seed = createSeedState();
    return {
      ...seed,
      ...parsed,
      profile: { ...seed.profile, ...(parsed.profile ?? {}) },
      stats: { ...seed.stats, ...(parsed.stats ?? {}) },
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
      projects: Array.isArray(parsed.projects) ? parsed.projects : seed.projects,
      team: Array.isArray(parsed.team) ? parsed.team : seed.team,
      people: Array.isArray(parsed.people) ? parsed.people : seed.people,
      events: Array.isArray(parsed.events) ? parsed.events : seed.events,
      notices: Array.isArray(parsed.notices) ? parsed.notices : seed.notices,
      notificationsEnabled: Array.isArray(parsed.notificationsEnabled)
        ? parsed.notificationsEnabled
        : seed.notificationsEnabled,
    };
  } catch {
    return createSeedState();
  }
}

export function saveBackroomState(state: BackroomState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export const E_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const E_P4: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const E_IN: [number, number, number, number] = [0.4, 0, 1, 1];
export const E_INOUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

export const noon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};
export const dayOffset = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseIso = (k: string) => new Date(`${k}T12:00:00`);
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
export const fmtLong = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const fmtShort = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
export const fmtMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
export const fmtDow = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
export const fmtDowShort = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
export const fmtDayLong = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric' });
export const fmtFull = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const fmtMon = new Intl.DateTimeFormat('en-US', { month: 'short' });
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
export const hms = (s: number) =>
  [s / 3600, (s % 3600) / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
export const ms = (s: number) =>
  [s / 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':');
export const ampm = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export function dueLabel(t: Task, today: Date) {
  const n = t.due;
  if (t.status === 'done') return { text: fmtShort.format(dayOffset(today, n)), late: false };
  if (n < 0) return { text: `${-n}d late`, late: true };
  if (n === 0) return { text: 'Today', late: true };
  if (n === 1) return { text: 'Tomorrow', late: false };
  return { text: `In ${n} days`, late: false };
}

export function moveTask(list: Task[], id: string, status: Status, before: string | null) {
  const t = list.find((x) => x.id === id);
  if (!t) return list;
  const rest = list.filter((x) => x.id !== id);
  const moved = { ...t, status };
  const at = before ? rest.findIndex((x) => x.id === before) : -1;
  if (at < 0) return [...rest, moved];
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

export function exportCsv(filename: string, rows: string[][]) {
  const content = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}
