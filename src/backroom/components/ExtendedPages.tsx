import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Palette,
  RotateCcw,
  Shield,
  Sun,
  UserPlus,
  UserRound,
  Bell,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { resetBackroomPasscodeToDefault, updateBackroomPasscode } from '../lib/auth';
import {
  ACCENTS,
  DEPTS,
  E_IN,
  E_OUT,
  exportCsv,
  FAQ_ITEMS,
  hms,
  SHORTCUTS,
  SITE_ROUTES,
  SWITCHES,
  TAGS,
  TZS,
  type BackroomState,
  type Dept,
  type Person,
  type Profile,
  type Task,
  type Theme,
} from '../lib/data';
import {
  Avatar,
  Card,
  CardTitle,
  CountUp,
  fileV,
  Highlight,
  Magnetic,
  Seg,
  ViewHead,
} from './Primitives';

/* ------------------------------ Analytics Page ------------------------------ */

export function AnalyticsView({
  tasks,
  people,
  trackedSeconds,
  loggedHours,
  onToast,
}: {
  tasks: Task[];
  people: Person[];
  trackedSeconds: number;
  loggedHours: number[];
  onToast: (m: string) => void;
}) {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const mult = range === '7d' ? 1 : range === '30d' ? 4 : 11;

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const openCount = tasks.length - doneCount;
  const onTimePct = Math.round(
    (tasks.filter((t) => t.due >= 0 || t.status === 'done').length / Math.max(tasks.length, 1)) * 100,
  );
  const hoursTotal = Math.round((trackedSeconds / 3600) * mult + loggedHours.reduce((a, b) => a + b, 0) * 0.25 * mult);

  const byTag = useMemo(() => {
    return TAGS.map((tag) => ({
      tag,
      count: tasks.filter((t) => t.tag === tag).length,
      done: tasks.filter((t) => t.tag === tag && t.status === 'done').length,
    }));
  }, [tasks]);

  const contributors = useMemo(() => {
    return people
      .map((p) => ({
        person: p,
        assigned: tasks.filter((t) => t.who.includes(p.id)).length,
        done: tasks.filter((t) => t.who.includes(p.id) && t.status === 'done').length,
      }))
      .sort((a, b) => b.done - a.done || b.assigned - a.assigned)
      .slice(0, 6);
  }, [people, tasks]);

  const handleCsv = () => {
    exportCsv(`immszky-backroom-analytics-${range}.csv`, [
      ['Task', 'Tag', 'Priority', 'Status', 'Progress %', 'Due Offset Days'],
      ...tasks.map((t) => [t.title, t.tag, t.pri, t.status, String(Math.round(t.prog * 100)), String(t.due)]),
    ]);
    onToast('Analytics CSV exported');
  };

  // SVG throughput path based on range + loggedHours
  const curvePts = loggedHours.map((v, i) => {
    const x = (i / Math.max(1, loggedHours.length - 1)) * 300;
    const y = 92 - (v / 100) * 74;
    return [x, y] as const;
  });
  const lineD = curvePts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L300 100 L0 100 Z`;

  return (
    <>
      <ViewHead title="Analytics" sub="Live throughput, delivery health, and team contribution." id="fy-h-analytics">
        <Seg<'7d' | '30d' | '90d'>
          id="fy-an-range"
          label="Time range"
          value={range}
          onChange={setRange}
          options={[
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: '90d', label: '90D' },
          ]}
        />
        <Magnetic className="fy-ghost" onClick={handleCsv}>
          <Download className="h-4 w-4" />
          Export CSV
        </Magnetic>
      </ViewHead>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="fy-hero flex flex-col justify-between min-h-[140px]">
          <p className="text-sm font-medium text-white/85">Tasks Completed</p>
          <p className="text-4xl font-semibold tracking-tight"><CountUp value={doneCount * mult} /></p>
          <p className="text-xs text-[#b9e6cb]">{openCount} currently open</p>
        </Card>
        <Card className="flex flex-col justify-between min-h-[140px]">
          <p className="text-sm font-medium text-muted-foreground">Hours Tracked</p>
          <p className="text-4xl font-semibold tracking-tight"><CountUp value={hoursTotal} suffix="h" /></p>
          <p className="text-xs text-[var(--fy-faint)]">Timer total: {hms(trackedSeconds)}</p>
        </Card>
        <Card className="flex flex-col justify-between min-h-[140px]">
          <p className="text-sm font-medium text-muted-foreground">On-Time Delivery</p>
          <p className="text-4xl font-semibold tracking-tight"><CountUp value={onTimePct} suffix="%" /></p>
          <p className="text-xs text-[var(--fy-text)]">Based on active board</p>
        </Card>
        <Card className="flex flex-col justify-between min-h-[140px]">
          <p className="text-sm font-medium text-muted-foreground">Active People</p>
          <p className="text-4xl font-semibold tracking-tight"><CountUp value={people.filter((p) => p.presence !== 'offline').length} /></p>
          <p className="text-xs text-[var(--fy-faint)]">{people.length} total members</p>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <CardTitle>Weekly Throughput</CardTitle>
            <span className="text-xs font-medium text-muted-foreground">Range: {range.toUpperCase()}</span>
          </div>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="mt-5 h-44 w-full">
            <path d={areaD} style={{ fill: 'var(--fy-soft)' }} />
            <path d={lineD} fill="none" strokeWidth={2.5} vectorEffect="non-scaling-stroke" style={{ stroke: 'var(--fy-700)' }} />
            {curvePts.map(([x, y], idx) => (
              <circle key={idx} cx={x} cy={y} r={3.2} style={{ fill: 'var(--fy-700)' }} />
            ))}
          </svg>
          <div className="mt-2 flex justify-between text-[11px] font-medium text-[var(--fy-faint)]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>Work by Area</CardTitle>
          <ul className="mt-5 space-y-3.5">
            {byTag.map((item) => {
              const pct = Math.round((item.count / Math.max(tasks.length, 1)) * 100);
              return (
                <li key={item.tag} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">{item.tag}</span>
                    <span className="text-muted-foreground">{item.done}/{item.count} done ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-[var(--fy-700)]" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <CardTitle>20-Week Activity Heatmap</CardTitle>
            <span className="text-xs text-[var(--fy-faint)]">Local workspace cadence</span>
          </div>
          <div className="fy-heat mt-5">
            {Array.from({ length: 140 }, (_, i) => {
              const l = (i * 29 + (i % 7) * 13 + doneCount) % 5;
              return (
                <span
                  key={i}
                  title={`Day ${i + 1}: level ${l}`}
                  className={`aspect-square rounded-[4px] ${l === 0 ? 'bg-muted' : ''}`}
                  style={l ? { background: `color-mix(in srgb, var(--fy-700) ${l * 24}%, var(--muted))` } : undefined}
                />
              );
            })}
          </div>
        </Card>

        <Card>
          <CardTitle>Top Contributors</CardTitle>
          <ul className="mt-4 divide-y divide-border">
            {contributors.map(({ person, assigned, done }) => (
              <li key={person.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <Avatar name={person.name} tint={person.tint} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{person.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{person.role}</p>
                </div>
                <span className="text-xs font-semibold text-[var(--fy-text)]">{done}/{assigned}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------- Team Page -------------------------------- */

export function TeamView({
  q,
  people,
  tasks,
  onInvite,
}: {
  q: string;
  people: Person[];
  tasks: Task[];
  onInvite: () => void;
}) {
  const [dept, setDept] = useState<'All' | Dept>('All');
  const [selectedId, setSelectedId] = useState<string>(people[0]?.id ?? '');

  const filtered = people.filter((p) => {
    if (dept !== 'All' && p.dept !== dept) return false;
    if (q && !`${p.name} ${p.role} ${p.dept} ${p.location}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const selected = people.find((p) => p.id === selectedId) ?? filtered[0];
  const onlineCount = people.filter((p) => p.presence === 'online').length;
  const presenceColor = {
    online: 'bg-[var(--fy-600)]',
    focus: 'bg-[#e8a317]',
    offline: 'bg-[var(--fy-hatch)]',
  };

  return (
    <>
      <ViewHead title="Team" sub={`${onlineCount} online now · ${people.length} collaborators in workspace.`} id="fy-h-team">
        <Magnetic className="fy-primary" onClick={onInvite}>
          <UserPlus className="h-4 w-4" />
          Invite Member
        </Magnetic>
      </ViewHead>

      <motion.div variants={fileV} className="mb-4">
        <Seg<'All' | Dept>
          id="fy-team-dept"
          label="Filter by department"
          value={dept}
          onChange={setDept}
          options={[{ id: 'All', label: 'All' }, ...DEPTS.map((d) => ({ id: d, label: d }))]}
        />
      </motion.div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:col-span-8">
          {filtered.map((p) => {
            const pTasks = tasks.filter((t) => t.who.includes(p.id) && t.status !== 'done').length;
            const active = selected?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`fy-focus flex flex-col items-center rounded-[20px] bg-card p-5 text-center shadow-[var(--fy-shadow)] transition-[box-shadow,transform] hover:-translate-y-0.5 ${
                  active ? 'shadow-[inset_0_0_0_2px_var(--fy-600)]' : ''
                }`}
              >
                <div className="relative">
                  <Avatar name={p.name} tint={p.tint} size={56} />
                  <span className={`absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full shadow-[0_0_0_2px_var(--card)] ${presenceColor[p.presence]}`} />
                </div>
                <p className="mt-3 text-[15px] font-semibold"><Highlight text={p.name} q={q} /></p>
                <p className="text-xs text-muted-foreground">{p.role}</p>
                <div className="mt-4 w-full space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[var(--fy-faint)]">
                    <span>Workload</span>
                    <span>{p.capacity}h / 40h</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[var(--fy-600)]"
                      style={{ width: `${Math.min(100, Math.round((p.capacity / 40) * 100))}%` }}
                    />
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{pTasks} open tasks · {p.dept}</p>
              </button>
            );
          })}
        </div>

        <Card className="xl:col-span-4 xl:self-start">
          {selected ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <Avatar name={selected.name} tint={selected.tint} size={56} />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{selected.name}</h2>
                  <p className="text-xs text-muted-foreground">{selected.role} · {selected.dept}</p>
                </div>
              </div>
              <div className="space-y-2 border-y border-border py-4 text-xs text-muted-foreground">
                <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {selected.location}</p>
                <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> {selected.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fy-faint)]">Assigned Tasks</p>
                <ul className="mt-2.5 space-y-2">
                  {tasks.filter((t) => t.who.includes(selected.id)).map((t) => (
                    <li key={t.id} className="rounded-xl bg-muted px-3 py-2 text-xs">
                      <p className="font-semibold text-foreground">{t.title}</p>
                      <p className="mt-0.5 text-[var(--fy-faint)]">{t.tag} · {t.status}</p>
                    </li>
                  ))}
                  {tasks.filter((t) => t.who.includes(selected.id)).length === 0 && (
                    <li className="text-xs text-[var(--fy-faint)]">No tasks assigned yet.</li>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Select a member to inspect details.</p>
          )}
        </Card>
      </div>
    </>
  );
}

/* -------------------------------- Sites Directory -------------------------------- */

export function SitesView({ q }: { q: string }) {
  const routes = SITE_ROUTES.filter(
    (r) => !q || `${r.label} ${r.path} ${r.stack} ${r.notes}`.toLowerCase().includes(q),
  );

  return (
    <>
      <ViewHead title="Sites & Routes" sub="Direct control links to every published route on immszky.my.id." id="fy-h-sites" />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-[var(--fy-faint)]">
                <th className="py-3 pr-4">Route</th>
                <th className="py-3 pr-4">Stack</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Notes</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {routes.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-muted/60">
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-foreground"><Highlight text={r.label} q={q} /></p>
                    <p className="text-xs text-[var(--fy-faint)]">{r.path}</p>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-muted-foreground">{r.stack}</td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        r.status === 'Live'
                          ? 'bg-[var(--fy-soft)] text-[var(--fy-text)]'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-muted-foreground">{r.notes}</td>
                  <td className="py-3.5 text-right">
                    <a
                      href={r.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-[var(--fy-soft)] hover:text-[var(--fy-text)]"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* -------------------------------- Settings Page -------------------------------- */

type SetTab = 'profile' | 'notify' | 'look' | 'security';
const SET_TABS: { id: SetTab; label: string; icon: LucideIcon }[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'notify', label: 'Notifications', icon: Bell },
  { id: 'look', label: 'Appearance', icon: Palette },
  { id: 'security', label: 'Security & Data', icon: Shield },
];

export function SettingsView({
  state,
  onTheme,
  onAccent,
  onWeekStart,
  onProfile,
  onToggleNotif,
  onImportState,
  onResetState,
  onLock,
  onToast,
}: {
  state: BackroomState;
  onTheme: (t: Theme) => void;
  onAccent: (hex: string) => void;
  onWeekStart: (w: 0 | 1) => void;
  onProfile: (p: Profile) => void;
  onToggleNotif: (idx: number) => void;
  onImportState: (next: BackroomState) => void;
  onResetState: () => void;
  onLock: () => void;
  onToast: (m: string) => void;
}) {
  const [tab, setTab] = useState<SetTab>('profile');
  const [draft, setDraft] = useState<Profile>(state.profile);
  const [saved, setSaved] = useState(false);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [secMsg, setSecMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  useEffect(() => setDraft(state.profile), [state.profile]);
  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 1600);
    return () => window.clearTimeout(t);
  }, [saved]);

  const inputCls =
    'h-12 w-full rounded-xl border-[1.5px] border-border bg-muted px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--fy-600)]';
  const labelCls = 'grid min-w-0 gap-1.5 text-[13.5px] font-medium text-muted-foreground';

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onProfile({ ...draft, name: draft.name.trim(), email: draft.email.trim() });
    setSaved(true);
    onToast('Profile saved');
  };

  const handlePassChange = async (e: FormEvent) => {
    e.preventDefault();
    setSecMsg('');
    const res = await updateBackroomPasscode(curPass, newPass);
    if (res.ok) {
      setCurPass('');
      setNewPass('');
      setSecMsg('Passcode updated locally.');
      onToast('Admin passcode updated');
    } else {
      setSecMsg(res.error || 'Could not update passcode.');
    }
  };

  const handleBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'immszky-backroom-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    onToast('Backup JSON downloaded');
  };

  const handleRestore = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BackroomState;
        if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.projects)) {
          onImportState(parsed);
          onToast('Backup restored');
        } else {
          setSecMsg('Invalid backup JSON file.');
        }
      } catch {
        setSecMsg('Could not parse backup JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <ViewHead title="Settings" sub="Profile, appearance, passcode, and local data backup." id="fy-h-settings" />
      <div className="fy-set">
        <Card className="!p-2 sm:!p-2.5" label="Settings sections">
          <div role="tablist" aria-label="Settings sections" className="grid grid-cols-2 gap-1 md:flex md:flex-col">
            {SET_TABS.map((t) => {
              const on = t.id === tab;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(t.id)}
                  className={`fy-focus-in relative flex h-11 min-w-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-3 text-[13.5px] font-medium transition-colors md:justify-start md:px-4 md:text-[14.5px] ${
                    on ? 'text-[#f2f8f4]' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {on ? <motion.span layoutId="fy-set-pill" className="fy-primary absolute inset-0 rounded-full" transition={{ type: 'spring', bounce: 0, duration: 0.4 }} /> : null}
                  <Icon className="relative h-4 w-4 flex-none" />
                  <span className="relative truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="min-h-[420px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: E_OUT } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: E_IN } }}
            >
              {tab === 'profile' ? (
                <form onSubmit={saveProfile}>
                  <div className="flex items-center gap-4">
                    <Avatar name={draft.name || state.profile.name} tint="#f4c9b4" size={62} />
                    <div>
                      <h2 className="text-[20px] font-semibold">Profile</h2>
                      <p className="text-sm text-muted-foreground">Displayed in the top bar and assigned tasks.</p>
                    </div>
                  </div>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className={labelCls}>
                      Full name
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} />
                    </label>
                    <label className={labelCls}>
                      Email
                      <input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className={inputCls} />
                    </label>
                    <label className={labelCls}>
                      Role
                      <input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className={inputCls} />
                    </label>
                    <label className={labelCls}>
                      Time zone
                      <select value={draft.tz} onChange={(e) => setDraft({ ...draft, tz: e.target.value })} className={inputCls}>
                        {TZS.map((z) => <option key={z}>{z}</option>)}
                      </select>
                    </label>
                    <label className={`${labelCls} sm:col-span-2`}>
                      Bio
                      <textarea rows={3} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} className={`${inputCls} h-auto resize-none py-3`} />
                    </label>
                  </div>
                  <div className="mt-6 flex justify-end gap-2.5">
                    <button type="button" onClick={() => setDraft(state.profile)} className="fy-ghost fy-focus h-11 rounded-full px-5 text-sm font-medium">Discard</button>
                    <button type="submit" className="fy-primary fy-focus inline-flex h-11 min-w-[138px] items-center justify-center gap-1.5 rounded-full px-5 text-sm font-medium">
                      {saved ? <><Check className="h-4 w-4" /> Saved</> : 'Save changes'}
                    </button>
                  </div>
                </form>
              ) : tab === 'notify' ? (
                <div>
                  <h2 className="text-[20px] font-semibold">Notifications</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">Choose what reaches your Backroom inbox.</p>
                  <ul className="mt-5 divide-y divide-border">
                    {SWITCHES.map((s, i) => {
                      const on = Boolean(state.notificationsEnabled[i]);
                      return (
                        <li key={s.t} className="flex items-center justify-between gap-4 py-4">
                          <div>
                            <p className="text-[15px] font-semibold">{s.t}</p>
                            <p className="text-xs text-muted-foreground">{s.d}</p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            onClick={() => onToggleNotif(i)}
                            className={`fy-focus relative h-8 w-[52px] flex-none rounded-full transition-colors ${on ? 'bg-[var(--fy-700)]' : 'bg-[var(--border)] shadow-[inset_0_0_0_1.5px_var(--fy-hatch)]'}`}
                          >
                            <motion.span className="absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={{ duration: 0.25 }} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : tab === 'look' ? (
                <div className="space-y-7">
                  <div>
                    <h2 className="text-[20px] font-semibold">Appearance</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">Re-tint the entire dashboard instantaneously.</p>
                  </div>
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Theme</p>
                    <div className="flex gap-2.5">
                      {[
                        { id: 'light' as Theme, label: 'Light', icon: Sun },
                        { id: 'dark' as Theme, label: 'Dark', icon: Moon },
                      ].map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onTheme(id)}
                          className={`fy-focus inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium ${
                            state.theme === id ? 'bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]' : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          <Icon className="h-4 w-4" /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Accent</p>
                    <div className="flex flex-wrap gap-2.5">
                      {ACCENTS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => onAccent(a.hex)}
                          className={`fy-focus inline-flex h-11 items-center gap-2.5 rounded-full pl-2 pr-4 text-sm font-medium ${
                            state.accent.toLowerCase() === a.hex.toLowerCase()
                              ? 'bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          <span className="grid h-7 w-7 place-items-center rounded-full text-white" style={{ background: a.hex }}>
                            {state.accent.toLowerCase() === a.hex.toLowerCase() && <Check className="h-3.5 w-3.5" />}
                          </span>
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Week starts on</p>
                    <div className="flex gap-2.5">
                      {[
                        { id: 0 as const, label: 'Sunday' },
                        { id: 1 as const, label: 'Monday' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onWeekStart(opt.id)}
                          className={`fy-focus h-11 rounded-full px-5 text-sm font-medium ${
                            state.weekStart === opt.id ? 'bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]' : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-7">
                  <div>
                    <h2 className="text-[20px] font-semibold">Security &amp; Local Data</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">Update your passcode hash, lock session, or back up dashboard JSON.</p>
                  </div>

                  <form onSubmit={handlePassChange} className="grid gap-4 rounded-2xl bg-muted p-4 sm:grid-cols-2">
                    <label className={labelCls} htmlFor={`${uid}-cp`}>
                      Current passcode
                      <input id={`${uid}-cp`} type="password" value={curPass} onChange={(e) => setCurPass(e.target.value)} className={inputCls} />
                    </label>
                    <label className={labelCls} htmlFor={`${uid}-np`}>
                      New passcode
                      <input id={`${uid}-np`} type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} className={inputCls} />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                      <span className="text-xs text-[var(--fy-text)]">{secMsg}</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            resetBackroomPasscodeToDefault();
                            setSecMsg('Passcode reset to configured default.');
                            onToast('Passcode reset');
                          }}
                          className="fy-ghost h-10 rounded-full px-4 text-xs font-medium"
                        >
                          Reset default
                        </button>
                        <button type="submit" className="fy-primary h-10 rounded-full px-4 text-xs font-medium">
                          Update passcode
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="flex flex-wrap gap-2.5 border-t border-border pt-5">
                    <button type="button" onClick={handleBackup} className="fy-ghost inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium">
                      <Download className="h-3.5 w-3.5" /> Export Backup JSON
                    </button>
                    <button type="button" onClick={() => fileRef.current?.click()} className="fy-ghost inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium">
                      <FolderOpen className="h-3.5 w-3.5" /> Import Backup
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleRestore(f);
                        e.target.value = '';
                      }}
                    />
                    <button type="button" onClick={onResetState} className="fy-ghost inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[var(--fy-rose)]">
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Workspace Data
                    </button>
                    <button type="button" onClick={onLock} className="fy-primary ml-auto inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium">
                      <LogOut className="h-3.5 w-3.5" /> Lock Backroom
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------- Help Page -------------------------------- */

export function HelpView({ q }: { q: string }) {
  const [topic, setTopic] = useState('All');
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const topics = ['All', 'Access', 'Tasks', 'Calendar', 'Analytics', 'Sites'];

  const faqs = FAQ_ITEMS.filter((item) => {
    if (topic !== 'All' && item.topic !== topic) return false;
    if (q && !`${item.q} ${item.a} ${item.topic}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <>
      <ViewHead title="Help Center" sub="Guides, shortcuts, and workspace reference." id="fy-h-help" />
      <motion.div variants={fileV} className="mb-4">
        <Seg<string>
          id="fy-help-topic"
          label="Help topics"
          value={topic}
          onChange={(v) => {
            setTopic(v);
            setOpenIdx(0);
          }}
          options={topics.map((t) => ({ id: t, label: t }))}
        />
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>Frequently Asked</CardTitle>
          <ul className="mt-4 divide-y divide-border">
            {faqs.map((item, i) => {
              const isOpen = openIdx === i;
              return (
                <li key={item.q} className="py-3.5 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 text-left text-[15px] font-semibold text-foreground"
                  >
                    <span><Highlight text={item.q} q={q} /></span>
                    <ChevronDown className={`h-4 w-4 flex-none text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                  )}
                </li>
              );
            })}
            {faqs.length === 0 && <li className="py-6 text-sm text-[var(--fy-faint)]">No help articles matched your search.</li>}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle>Keyboard Shortcuts</CardTitle>
            <ul className="mt-4 space-y-2.5 text-xs">
              {SHORTCUTS.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="flex gap-1">
                    {s.keys.map((k) => (
                      <kbd key={k} className="rounded-md bg-muted px-1.5 py-0.5 font-semibold text-foreground shadow-[inset_0_-1.5px_0_var(--border)]">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="fy-swirl rounded-[20px] p-5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
              <Lock className="h-4 w-4" />
            </span>
            <p className="mt-3 text-lg font-semibold">Local-first workspace</p>
            <p className="mt-1 text-xs leading-relaxed text-[#b9d4c3]">
              Everything in Backroom runs privately in your browser storage. Export JSON regularly to move across devices.
            </p>
            <a href="/" className="mt-4 inline-flex items-center gap-1 rounded-full bg-[var(--fy-800)] px-4 py-2 text-xs font-semibold text-[#eef6f1] hover:bg-[var(--fy-700)]">
              Open main site <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
