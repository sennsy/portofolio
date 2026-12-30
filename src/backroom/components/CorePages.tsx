import {
  AnimatePresence,
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Ellipsis,
  Flag,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
  UserPlus,
  Video,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  ampm,
  dayOffset,
  dueLabel,
  E_IN,
  E_INOUT,
  E_OUT,
  E_P4,
  fmtDayLong,
  fmtDow,
  fmtDowShort,
  fmtFull,
  fmtLong,
  fmtMon,
  fmtMonth,
  hms,
  iso,
  KINDS,
  ME,
  moveTask,
  ms,
  parseIso,
  PRI_LABEL,
  STATUSES,
  type CalEvent,
  type Kind,
  type Person,
  type Project,
  type Status,
  type Task,
  type TeamRow,
  type View,
} from '../lib/data';
import {
  Avatar,
  Card,
  CardTitle,
  cardV,
  Chip,
  CountUp,
  fileV,
  Highlight,
  Magnetic,
  rowV,
  Seg,
  Stack,
  useCountUp,
  ViewHead,
} from './Primitives';

export type DialogKind = 'project' | 'member' | 'task' | 'event';

interface Stats {
  total: number;
  ended: number;
  running: number;
  pending: number;
}

const BARS = [
  { d: 'S', full: 'Sunday', kind: 'plan' as const },
  { d: 'M', full: 'Monday', kind: 'mid' as const },
  { d: 'T', full: 'Tuesday', kind: 'light' as const },
  { d: 'W', full: 'Wednesday', kind: 'dark' as const },
  { d: 'T', full: 'Thursday', kind: 'plan' as const },
  { d: 'F', full: 'Friday', kind: 'plan' as const },
  { d: 'S', full: 'Saturday', kind: 'plan' as const },
];

function StatCard({
  title,
  value,
  note,
  trend,
  hero,
  area,
  onOpen,
}: {
  title: string;
  value: number;
  note: string;
  trend?: number;
  hero?: boolean;
  area: string;
  onOpen: () => void;
}) {
  return (
    <Card as="article" area={area} lift className={`flex min-h-[150px] flex-col xl:min-h-[164px] ${hero ? 'fy-hero' : ''}`}>
      <div className="flex items-start justify-between gap-2.5">
        <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16.5px]">{title}</h2>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open tasks from ${title}`}
          className={`fy-focus grid h-[30px] w-[30px] flex-none place-items-center rounded-full transition-[transform,background-color,color] duration-300 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:rotate-45 sm:h-[38px] sm:w-[38px] ${
            hero ? 'bg-[#f1f8f3] text-[var(--fy-950)] hover:bg-[var(--fy-400)]' : 'shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-foreground hover:text-card'
          }`}
        >
          <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      </div>
      <p className="mb-2 mt-auto pt-3 text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[48px]">
        <CountUp value={value} />
      </p>
      <p className={`flex items-center gap-2 text-[11.5px] sm:text-[13px] ${hero ? 'text-[#b9e6cb]' : trend === undefined ? 'text-[var(--fy-text)]' : 'text-muted-foreground'}`}>
        {trend !== undefined ? (
          <span className="inline-flex items-center gap-px rounded-[5px] px-1 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
            {trend}
            <ChevronUp className="h-2.5 w-2.5" strokeWidth={2.6} />
          </span>
        ) : null}
        {note}
      </p>
    </Card>
  );
}

function BarsCard({ values }: { values: number[] }) {
  const cardRef = useRef<HTMLElement | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [sel, setSel] = useState(2);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const place = () => {
      const c = cardRef.current;
      const b = barRefs.current[sel];
      const t = tipRef.current;
      if (!c || !b || !t) return;
      const cr = c.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      setPos({
        x: br.left + br.width / 2 - cr.left - t.offsetWidth / 2,
        y: br.top - cr.top - t.offsetHeight - 12,
      });
    };
    place();
    const c = cardRef.current;
    if (!c) return;
    const ro = new ResizeObserver(place);
    ro.observe(c);
    return () => ro.disconnect();
  }, [sel, ready, values]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);

  const bar = BARS[sel];
  const val = values[sel] ?? 60;

  return (
    <motion.section
      ref={(el: HTMLElement | null) => {
        cardRef.current = el;
      }}
      variants={cardV}
      style={{ gridArea: 'an' }}
      aria-labelledby={`${id}-h`}
      className="relative flex min-w-0 flex-col rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <CardTitle id={`${id}-h`}>Project Analytics</CardTitle>
      <ol className="mt-5 grid min-h-[170px] flex-1 grid-cols-7 gap-2 sm:gap-3 xl:min-h-[150px]">
        {BARS.map((b, i) => {
          const v = values[i] ?? 50;
          return (
            <li key={b.full} className="grid min-w-0 grid-rows-[1fr_auto] gap-2.5">
              <button
                ref={(el) => {
                  barRefs.current[i] = el;
                }}
                type="button"
                aria-label={`${b.full}, ${v}%`}
                aria-pressed={sel === i}
                onPointerEnter={() => setSel(i)}
                onFocus={() => setSel(i)}
                onClick={() => setSel(i)}
                style={{ height: `${Math.max(15, Math.min(100, v))}%` }}
                className="fy-focus relative min-h-10 w-full self-end overflow-hidden rounded-full [-webkit-tap-highlight-color:transparent]"
              >
                <motion.span
                  initial={{ y: '101%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 0.85, ease: E_P4, delay: 0.35 + i * 0.06 }}
                  className={`absolute inset-0 rounded-[inherit] transition-[filter] hover:brightness-110 ${
                    b.kind === 'plan'
                      ? 'fy-hatch'
                      : b.kind === 'mid'
                        ? 'bg-[var(--fy-700)]'
                        : b.kind === 'light'
                          ? 'bg-[var(--fy-400)]'
                          : 'bg-[var(--fy-strong)]'
                  }`}
                />
              </button>
              <span aria-hidden="true" className={`text-center text-sm ${sel === i ? 'font-semibold text-foreground' : 'text-[var(--fy-faint)]'}`}>
                {b.d}
              </span>
            </li>
          );
        })}
      </ol>
      <motion.div
        ref={tipRef}
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ x: pos.x, y: pos.y, opacity: ready ? 1 : 0, scale: ready ? 1 : 0.8 }}
        transition={{ x: { duration: 0.38, ease: E_OUT }, y: { duration: 0.38, ease: E_OUT }, opacity: { duration: 0.25 } }}
        className="fy-stem pointer-events-none absolute left-0 top-0 z-[2] whitespace-nowrap rounded-[7px] bg-card px-2 py-[3px] text-[11px] font-semibold shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgb(19_26_21/0.35)]"
      >
        {bar.kind === 'plan' ? 'Plan ' : ''}
        {val}%
      </motion.div>
    </motion.section>
  );
}

function Digit({ d }: { d: number }) {
  return (
    <span className="inline-block h-[1.15em] overflow-hidden leading-[1.15]">
      <motion.span className="grid" initial={{ y: '0%' }} animate={{ y: `${-d * 10}%` }} transition={{ duration: 0.45, ease: E_OUT }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="h-[1.15em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function Gauge({ stats }: { stats: Stats }) {
  const raw = useId();
  const pid = `fy-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const share = (k: 'ended' | 'running' | 'pending') => (stats.total ? (stats[k] / stats.total) * 100 : 0);
  const pct = useCountUp(Math.round(share('ended')), { duration: 1.2, delay: 0.35 });
  let at = 0;
  const segs = (['ended', 'running', 'pending'] as const).map((k) => {
    const len = share(k);
    const s = { k, len, off: -at };
    at += len;
    return s;
  });
  const stroke = { ended: 'var(--fy-700)', running: 'var(--fy-strong)', pending: `url(#${pid})` };
  const D = 'M32 120a98 98 0 0 1 196 0';
  return (
    <div className="relative mx-auto mt-3 grid w-full max-w-[290px] flex-1 place-items-end">
      <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
            <rect width="8" height="8" style={{ fill: 'var(--card)' }} />
            <path d="M-2 2l4-4M0 8l8-8M6 10l4-4" style={{ stroke: 'var(--fy-hatch)', strokeWidth: 2 }} />
          </pattern>
        </defs>
        <path d={D} pathLength={100} fill="none" strokeWidth={44} strokeLinecap="round" style={{ stroke: 'var(--muted)' }} />
        {[...segs].reverse().map((s, i) => (
          <motion.path
            key={s.k}
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={44}
            strokeLinecap="round"
            style={{ stroke: stroke[s.k] }}
            initial={{ strokeDasharray: '0 100', strokeDashoffset: 0, opacity: 0 }}
            animate={{ strokeDasharray: `${s.len} 100`, strokeDashoffset: s.off, opacity: s.len < 0.5 ? 0 : 1 }}
            transition={{ duration: 1.15, ease: E_INOUT, delay: 0.35 + (2 - i) * 0.08 }}
          />
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[44px] font-semibold leading-none tracking-[-0.05em] xl:text-[48px]">{Math.round(pct)}%</span>
        <span className="mt-1 text-[13px] text-muted-foreground">Project Ended</span>
      </p>
    </div>
  );
}

export function DashboardView({
  q,
  stats,
  projects,
  team,
  loggedHours,
  today,
  elapsed,
  running,
  meetingFor,
  onTracker,
  onMeeting,
  onDialog,
  onGo,
  onDeleteProject,
}: {
  q: string;
  stats: Stats;
  projects: Project[];
  team: TeamRow[];
  loggedHours: number[];
  today: Date;
  elapsed: number;
  running: boolean;
  meetingFor: number | null;
  onTracker: (a: 'toggle' | 'stop') => void;
  onMeeting: () => void;
  onDialog: (k: DialogKind) => void;
  onGo: (v: View) => void;
  onDeleteProject: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const plist = projects.filter((p) => !q || p.name.toLowerCase().includes(q));
  const tlist = team.filter((m) => !q || `${m.name} ${m.task}`.toLowerCase().includes(q));
  const digits = hms(elapsed).replace(/:/g, '').split('').map(Number);
  const pillCls = {
    done: 'text-[var(--fy-text)] bg-[var(--fy-soft)]',
    prog: 'text-[var(--fy-amber)] bg-[var(--fy-amber-bg)]',
    pend: 'text-[var(--fy-rose)] bg-[var(--fy-rose-bg)]',
  };
  const pillTxt = { done: 'Completed', prog: 'In Progress', pend: 'Pending' };

  return (
    <>
      <ViewHead title="Dashboard" sub="Everything across immszky.my.id, in one calm place." id="fy-h-dashboard">
        <Magnetic className="fy-primary" onClick={() => onDialog('project')}>
          <Plus className="h-5 w-5" />
          Add Project
        </Magnetic>
        <Magnetic className="fy-ghost" onClick={() => onDialog('member')}>
          <UserPlus className="h-5 w-5" />
          Add Member
        </Magnetic>
      </ViewHead>

      <div className="fy-grid">
        <StatCard area="s1" hero title="Total Projects" value={stats.total} trend={5} note="Increased from last month" onOpen={() => onGo('tasks')} />
        <StatCard area="s2" title="Ended Projects" value={stats.ended} trend={6} note="Increased from last month" onOpen={() => onGo('tasks')} />
        <StatCard area="s3" title="Running Projects" value={stats.running} trend={2} note="Active right now" onOpen={() => onGo('tasks')} />
        <StatCard area="s4" title="Pending Projects" value={stats.pending} note="Awaiting review" onOpen={() => onGo('tasks')} />

        <BarsCard values={loggedHours} />

        <Card area="re" className="flex flex-col" label="Reminders">
          <CardTitle>Reminders</CardTitle>
          <p className="mt-5 text-[21px] font-semibold leading-[1.15] tracking-[-0.025em] text-[var(--fy-text)] xl:text-[22px]">
            D&apos; Alay Café photo &amp; menu sync
          </p>
          <p className="mb-5 mt-2 text-[14px] text-muted-foreground">
            Time : <time dateTime="14:00">02.00 pm</time> - <time dateTime="16:00">04.00 pm</time>
          </p>
          <button
            type="button"
            aria-pressed={meetingFor !== null}
            onClick={onMeeting}
            className={`fy-focus mt-auto inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full text-[15px] font-medium text-[#f2f8f4] ${
              meetingFor !== null ? 'bg-[linear-gradient(180deg,#d24b4b,#9f2525)]' : 'fy-primary'
            }`}
          >
            {meetingFor !== null ? (
              <motion.span
                aria-hidden="true"
                className="h-[9px] w-[9px] rounded-full bg-white"
                animate={reduce ? undefined : { scale: [1, 0.6], opacity: [1, 0.4] }}
                transition={{ duration: 0.7, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
              />
            ) : (
              <Video className="h-5 w-5" fill="currentColor" strokeWidth={0} />
            )}
            {meetingFor !== null ? `Leave Meeting · ${ms(meetingFor)}` : 'Start Meeting'}
          </button>
        </Card>

        <div className="fy-side">
          <Card area="pr" className="fy-grow flex flex-col" label="Projects">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Projects</CardTitle>
              <Chip icon={Plus} onClick={() => onDialog('project')}>
                New
              </Chip>
            </div>
            <ul className="fy-scroll mt-4 grid max-h-[244px] gap-3.5 overflow-y-auto overscroll-contain pr-1">
              <AnimatePresence initial={false}>
                {plist.map((p, i) => (
                  <motion.li
                    key={p.id}
                    layout="position"
                    custom={i}
                    variants={rowV}
                    exit={{ opacity: 0, x: 18, transition: { duration: 0.2 } }}
                    className="group flex items-center gap-3"
                  >
                    <span aria-hidden="true" className={`fy-pico fy-pico-${p.pico}`} />
                    <span className="min-w-0 flex-1">
                      {p.route ? (
                        <a href={p.route} className="block truncate text-[15px] font-medium leading-[1.3] hover:text-[var(--fy-text)] hover:underline">
                          <Highlight text={p.name} q={q} />
                        </a>
                      ) : (
                        <span className="block truncate text-[15px] font-medium leading-[1.3]">
                          <Highlight text={p.name} q={q} />
                        </span>
                      )}
                      <span className="block text-xs text-[var(--fy-faint)]">
                        Due date: <time dateTime={iso(dayOffset(today, p.due))}>{fmtLong.format(dayOffset(today, p.due))}</time>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="rounded-lg p-1.5 text-[var(--fy-faint)] opacity-0 transition-opacity hover:bg-muted hover:text-[var(--fy-rose)] group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {plist.length === 0 ? <p className="mt-3 text-[13.5px] text-[var(--fy-faint)]">No projects match your search.</p> : null}
          </Card>

          <motion.section
            variants={cardV}
            style={{ gridArea: 'tr' }}
            aria-label="Time tracker"
            className="fy-swirl flex min-h-[200px] flex-col rounded-[20px] p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
          >
            <h2 className="text-[18px] font-medium tracking-[-0.02em]">Time Tracker</h2>
            <p role="timer" aria-label={`Tracked time ${hms(elapsed)}`} className="mt-auto flex justify-center pt-3 text-center text-[40px] font-semibold tracking-[-0.02em] xl:text-[42px]">
              <span aria-hidden="true" className="flex">
                {digits.map((d, i) => (
                  <span key={i} className="flex">
                    {i === 2 || i === 4 ? <span className="px-[0.02em]">:</span> : null}
                    <Digit d={d} />
                  </span>
                ))}
              </span>
            </p>
            <div className="mt-3 flex justify-center gap-3.5">
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker('toggle')}
                aria-label={running ? 'Pause timer' : 'Start timer'}
                className="grid h-[50px] w-[50px] place-items-center rounded-full bg-[#f1f8f3] text-[var(--fy-950)] outline-none focus-visible:shadow-[0_0_0_3px_var(--fy-deep),0_0_0_5px_#f1f8f3]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={running ? 'p' : 's'} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }}>
                    {running ? <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} /> : <Play className="h-5 w-5 translate-x-px" fill="currentColor" strokeWidth={0} />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onTracker('stop')}
                aria-label="Stop and log timer"
                className="grid h-[50px] w-[50px] place-items-center rounded-full bg-[#d63a3a] text-[#f1f8f3] outline-none focus-visible:shadow-[0_0_0_3px_var(--fy-deep),0_0_0_5px_#f1f8f3]"
              >
                <Square className="h-[18px] w-[18px]" fill="currentColor" strokeWidth={0} />
              </motion.button>
            </div>
          </motion.section>
        </div>

        <Card area="tm" label="Team collaboration">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Team Collaboration</CardTitle>
            <Chip icon={Plus} onClick={() => onDialog('member')}>
              Add Member
            </Chip>
          </div>
          <ul className="mt-4 grid gap-3">
            <AnimatePresence initial={false}>
              {tlist.map((m, i) => (
                <motion.li key={m.id} layout="position" custom={i + 2} variants={rowV} exit={{ opacity: 0, x: 18, transition: { duration: 0.2 } }} className="flex items-center gap-3.5">
                  <Avatar name={m.name} tint={m.tint} size={42} />
                  <span className="grid min-w-0 flex-1">
                    <span className="text-[15px] font-medium">
                      <Highlight text={m.name} q={q} />
                    </span>
                    <span className="truncate text-[12.5px] text-[var(--fy-faint)]">
                      Working on <b className="font-semibold text-foreground">{m.task}</b>
                    </span>
                  </span>
                  <span className={`flex-none rounded-md px-2 py-0.5 text-[11px] font-medium shadow-[inset_0_0_0_1px_currentColor] ${pillCls[m.state]}`}>
                    {pillTxt[m.state]}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {tlist.length === 0 ? <p className="mt-3 text-[13.5px] text-[var(--fy-faint)]">No teammates match your search.</p> : null}
        </Card>

        <Card area="pg" className="flex flex-col" label="Project progress">
          <CardTitle>Project Progress</CardTitle>
          <Gauge stats={stats} />
          <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-4 w-4 rounded-full bg-[var(--fy-700)]" />
              Completed
            </li>
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-4 w-4 rounded-full bg-[var(--fy-strong)]" />
              In Progress
            </li>
            <li className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="fy-sw-hatch h-4 w-4 rounded-full" />
              Pending
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}

/* -------------------------------- Tasks Kanban -------------------------------- */

type TaskFilter = 'all' | 'mine' | 'high' | 'week';

function TaskBody({ t, people, today, menu }: { t: Task; people: Person[]; today: Date; menu?: ReactNode }) {
  const due = dueLabel(t, today);
  return (
    <>
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-[3px] text-[11.5px] font-semibold fy-tag-${t.tag.toLowerCase()}`}>{t.tag}</span>
        <span className={`inline-flex items-center gap-1 text-[11.5px] font-semibold ${t.pri === 'high' ? 'text-[var(--fy-rose)]' : t.pri === 'med' ? 'text-[var(--fy-amber)]' : 'text-muted-foreground'}`}>
          <Flag className="h-[13px] w-[13px]" />
          {PRI_LABEL[t.pri]}
        </span>
        {menu}
      </div>
      <p className={`mb-3 mt-2.5 text-[14.5px] font-semibold leading-[1.35] tracking-[-0.01em] ${t.status === 'done' ? 'text-muted-foreground line-through decoration-[var(--fy-hatch)]' : ''}`}>
        {t.title}
      </p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full origin-left rounded-full bg-[var(--fy-600)]" initial={false} animate={{ scaleX: t.prog }} transition={{ duration: 0.6, ease: E_OUT }} />
      </div>
      <div className="mt-3 flex items-center gap-2 whitespace-nowrap text-xs text-muted-foreground">
        <span className={`inline-flex items-center gap-1 ${due.late ? 'font-semibold text-[var(--fy-rose)]' : ''}`}>
          <Clock className="h-3.5 w-3.5" />
          {due.text}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {t.notes}
        </span>
        <span className="ml-auto">
          <Stack ids={t.who} people={people} />
        </span>
      </div>
    </>
  );
}

function TaskCard({
  t,
  people,
  today,
  placeholder,
  fresh,
  celebrate,
  menuOpen,
  onMenu,
  onMove,
  onDelete,
  onPointerDown,
}: {
  t: Task;
  people: Person[];
  today: Date;
  placeholder: boolean;
  fresh: boolean;
  celebrate: boolean;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
  onMove: (s: Status) => void;
  onDelete: () => void;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const [scope, run] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (celebrate && !reduce && scope.current) run(scope.current, { scale: [1, 1.025, 1] }, { duration: 0.45, ease: E_INOUT });
  }, [celebrate, reduce, run, scope]);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const away = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) onMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMenu(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [menuOpen, onMenu]);

  const menu = (
    <button
      ref={btnRef}
      type="button"
      aria-label={`Move “${t.title}”`}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={() => onMenu(!menuOpen)}
      className="fy-focus ml-auto grid h-[30px] w-[30px] place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Ellipsis className="h-[18px] w-[18px]" />
    </button>
  );

  return (
    <motion.article
      layout
      data-fy-task={t.id}
      initial={fresh ? { opacity: 0, y: -16, scale: 0.95 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ layout: { type: 'spring', bounce: 0, duration: 0.4 }, default: { type: 'spring', bounce: 0, duration: 0.4 } }}
      onPointerDown={onPointerDown}
      className={`relative select-none rounded-2xl ${menuOpen ? 'z-20' : 'z-0'} ${
        placeholder ? 'bg-transparent shadow-[inset_0_0_0_1.5px_var(--fy-400)]' : 'cursor-grab bg-card shadow-[var(--fy-shadow)] active:cursor-grabbing'
      }`}
    >
      {placeholder ? <div aria-hidden="true" className="absolute inset-0 rounded-2xl bg-[var(--fy-soft)] opacity-60" /> : null}
      <div ref={scope} className={`px-3.5 pb-3 pt-3.5 ${placeholder ? 'invisible' : ''}`}>
        <TaskBody t={t} people={people} today={today} menu={menu} />
      </div>
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            ref={menuRef}
            role="menu"
            aria-label="Move to"
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="absolute right-2 top-11 z-30 min-w-[190px] origin-top-right rounded-[14px] bg-card p-1.5 shadow-[var(--fy-pop)]"
          >
            <p className="px-2.5 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">Move to</p>
            {STATUSES.map((s) => {
              const here = s.id === t.status;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="menuitem"
                  aria-disabled={here}
                  onClick={() => {
                    if (here) return;
                    onMove(s.id);
                    onMenu(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-sm outline-none ${here ? 'cursor-default text-[var(--fy-faint)]' : 'hover:bg-[var(--fy-soft)] focus-visible:bg-[var(--fy-soft)]'}`}
                >
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: s.dot }} />
                  {s.label}
                  {here ? <span className="ml-auto text-xs">Current</span> : null}
                </button>
              );
            })}
            <div className="my-1 h-px bg-border" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onMenu(false);
                onDelete();
              }}
              className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-sm text-[var(--fy-rose)] outline-none hover:bg-[var(--fy-rose-bg)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete task
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}

interface DragState {
  id: string;
  pointerId: number;
  sx: number;
  sy: number;
  offX: number;
  offY: number;
  w: number;
  active: boolean;
  from: Status;
  key: string;
}

export function TasksView({
  q,
  tasks,
  setTasks,
  people,
  today,
  fresh,
  onDialog,
  onToast,
}: {
  q: string;
  tasks: Task[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
  people: Person[];
  today: Date;
  fresh: Set<string>;
  onDialog: (k: DialogKind) => void;
  onToast: (m: string) => void;
}) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [menu, setMenu] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; w: number; dropping: boolean } | null>(null);
  const [over, setOver] = useState<Status | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);

  const matches = (t: Task) => {
    if (filter === 'mine' && !t.who.includes(ME)) return false;
    if (filter === 'high' && t.pri !== 'high') return false;
    if (filter === 'week' && (t.status === 'done' || t.due < 0 || t.due > 7)) return false;
    if (q) {
      const hay = `${t.title} ${t.tag} ${t.who.map((id) => people.find((p) => p.id === id)?.name ?? '').join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };
  const shown = tasks.filter(matches);

  const finish = (id: string, from: Status) => {
    const t = tasksRef.current.find((x) => x.id === id);
    if (!t) return;
    const to = t.status;
    setTasks((ts) =>
      ts.map((x) => {
        if (x.id !== id) return x;
        if (to === 'done' && from !== 'done') return { ...x, prog: 1 };
        if (to !== 'done' && from === 'done') return { ...x, prog: 0.8 };
        if (to !== 'todo' && x.prog === 0) return { ...x, prog: 0.15 };
        return x;
      }),
    );
    if (to !== from && to === 'done') {
      setCelebrate(id);
      onToast(`“${t.title}” is done`);
      window.setTimeout(() => setCelebrate((c) => (c === id ? null : c)), 900);
    }
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const wrap = wrapRef.current;
      if (!d || !wrap || e.pointerId !== d.pointerId) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
        d.active = true;
        setMenu(null);
        setDrag({ id: d.id, w: d.w, dropping: false });
      }
      const wr = wrap.getBoundingClientRect();
      gx.set(e.clientX - wr.left - d.offX);
      gy.set(e.clientY - wr.top - d.offY);
      const under = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const col = under?.closest<HTMLElement>('[data-fy-col]');
      if (!col) {
        setOver(null);
        return;
      }
      const status = col.dataset.fyCol as Status;
      setOver(status);
      let before: string | null = null;
      for (const c of col.querySelectorAll<HTMLElement>('[data-fy-task]')) {
        if (c.dataset.fyTask === d.id) continue;
        const r = c.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) {
          before = c.dataset.fyTask ?? null;
          break;
        }
      }
      const key = `${status}|${before ?? ''}`;
      if (key !== d.key) {
        d.key = key;
        setTasks((ts) => moveTask(ts, d.id, status, before));
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      dragRef.current = null;
      if (!d.active) return;
      setOver(null);
      const wrap = wrapRef.current;
      const ph = wrap?.querySelector<HTMLElement>(`[data-fy-task="${d.id}"]`);
      const done = () => {
        setDrag(null);
        finish(d.id, d.from);
      };
      if (!wrap || !ph || reduce || e.type === 'pointercancel') {
        done();
        return;
      }
      setDrag((s) => (s ? { ...s, dropping: true } : s));
      const wr = wrap.getBoundingClientRect();
      const r = ph.getBoundingClientRect();
      Promise.all([animate(gx, r.left - wr.left, { duration: 0.3, ease: E_OUT }), animate(gy, r.top - wr.top, { duration: 0.3, ease: E_OUT })]).then(done);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gx, gy, reduce, setTasks]);

  const startDrag = (e: ReactPointerEvent<HTMLElement>, t: Task) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button,[role=menu]')) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = e.currentTarget.getBoundingClientRect();
    const wr = wrap.getBoundingClientRect();
    gx.set(r.left - wr.left);
    gy.set(r.top - wr.top);
    dragRef.current = {
      id: t.id,
      pointerId: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      offX: e.clientX - r.left,
      offY: e.clientY - r.top,
      w: r.width,
      active: false,
      from: t.status,
      key: '',
    };
  };

  const ghost = drag ? tasks.find((t) => t.id === drag.id) : undefined;

  return (
    <>
      <ViewHead title="Tasks" sub="Drag a card to another stage, or use its menu to move or delete it." id="fy-h-tasks">
        <Magnetic className="fy-primary" onClick={() => onDialog('task')}>
          <Plus className="h-5 w-5" />
          New Task
        </Magnetic>
      </ViewHead>
      <motion.div variants={fileV} className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <Seg<TaskFilter>
          id="fy-filter"
          label="Filter tasks"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All' },
            { id: 'mine', label: 'My tasks' },
            { id: 'high', label: 'High priority' },
            { id: 'week', label: 'Due this week' },
          ]}
        />
        <p className="px-1 text-sm text-muted-foreground">
          <b className="font-semibold text-foreground">{shown.length}</b> {shown.length === 1 ? 'task' : 'tasks'} shown
        </p>
      </motion.div>
      <div ref={wrapRef} className="relative">
        <motion.div layoutScroll className="fy-kanban fy-scroll">
          {STATUSES.map((s) => {
            const list = shown.filter((t) => t.status === s.id);
            const isOver = over === s.id;
            return (
              <motion.section
                key={s.id}
                variants={cardV}
                data-fy-col={s.id}
                aria-label={`${s.label}, ${list.length} tasks`}
                className={`flex min-h-[420px] min-w-0 flex-col rounded-[20px] p-3.5 transition-[background-color,box-shadow] duration-200 ${
                  isOver ? 'bg-[var(--fy-soft)] shadow-[inset_0_0_0_2px_var(--fy-400)]' : 'bg-[color-mix(in_srgb,var(--card)_55%,transparent)] shadow-[inset_0_0_0_1px_var(--border)]'
                }`}
              >
                <div className="flex items-center gap-2.5 px-1 pb-3 pt-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.dot }} />
                  <h2 className="text-[15px] font-semibold">{s.label}</h2>
                  <span className="ml-auto min-w-7 rounded-full bg-card px-2 py-0.5 text-center text-[12.5px] font-semibold shadow-[inset_0_0_0_1px_var(--border)]">{list.length}</span>
                </div>
                <div className="grid min-h-[60px] min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-3">
                  {list.map((t) => (
                    <TaskCard
                      key={t.id}
                      t={t}
                      people={people}
                      today={today}
                      placeholder={drag?.id === t.id}
                      fresh={fresh.has(t.id)}
                      celebrate={celebrate === t.id}
                      menuOpen={menu === t.id}
                      onMenu={(o) => setMenu(o ? t.id : null)}
                      onMove={(st) => {
                        const from = t.status;
                        setTasks((ts) => moveTask(ts, t.id, st, null));
                        tasksRef.current = moveTask(tasksRef.current, t.id, st, null);
                        finish(t.id, from);
                      }}
                      onDelete={() => {
                        setTasks((ts) => ts.filter((x) => x.id !== t.id));
                        onToast(`Deleted “${t.title}”`);
                      }}
                      onPointerDown={(e) => startDrag(e, t)}
                    />
                  ))}
                  {list.length === 0 ? <p className="rounded-[14px] px-2.5 py-5 text-center text-[13px] text-[var(--fy-faint)] shadow-[inset_0_0_0_1.5px_var(--border)]">{q ? 'No matches here' : 'Drop a card here'}</p> : null}
                </div>
              </motion.section>
            );
          })}
        </motion.div>
        {drag && ghost ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-40 cursor-grabbing rounded-2xl bg-card px-3.5 pb-3 pt-3.5 shadow-[0_24px_50px_-16px_rgb(19_26_21/0.4)]"
            style={{ x: gx, y: gy, width: drag.w }}
            initial={{ scale: 1 }}
            animate={{ scale: drag.dropping ? 1 : 1.03 }}
            transition={{ duration: 0.2, ease: E_OUT }}
          >
            <TaskBody t={ghost} people={people} today={today} menu={<span className="ml-auto h-[30px] w-[30px]" />} />
          </motion.div>
        ) : null}
      </div>
    </>
  );
}

/* -------------------------------- Calendar -------------------------------- */

export function CalendarView({
  q,
  events,
  people,
  today,
  weekStart,
  onAddEvent,
  onDeleteEvent,
}: {
  q: string;
  events: CalEvent[];
  people: Person[];
  today: Date;
  weekStart: 0 | 1;
  onAddEvent: () => void;
  onDeleteEvent: (id: string) => void;
}) {
  const todayIso = iso(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1, 12));
  const [dir, setDir] = useState(1);
  const [sel, setSel] = useState(todayIso);
  const [focusSel, setFocusSel] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const byDay = useMemo(() => {
    const m: Record<string, CalEvent[]> = {};
    for (const e of events) (m[iso(dayOffset(today, e.d))] ??= []).push(e);
    for (const l of Object.values(m)) l.sort((a, b) => a.from.localeCompare(b.from));
    return m;
  }, [events, today]);

  const lead = (month.getDay() - weekStart + 7) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12));
  const mKey = `${month.getFullYear()}-${month.getMonth()}`;

  const goto = (k: string) => {
    const d = parseIso(k);
    const m = new Date(d.getFullYear(), d.getMonth(), 1, 12);
    if (m.getTime() !== month.getTime()) {
      setDir(m > month ? 1 : -1);
      setMonth(m);
    }
    setSel(k);
  };

  const step = (n: number) => {
    setDir(n);
    const m = new Date(month.getFullYear(), month.getMonth() + n, 1, 12);
    setMonth(m);
    const s = parseIso(sel);
    const day = Math.min(s.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate());
    setSel(iso(new Date(m.getFullYear(), m.getMonth(), day, 12)));
  };

  useEffect(() => {
    if (!focusSel) return;
    const t = window.setTimeout(() => {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${sel}"]`)?.focus();
      setFocusSel(false);
    }, 30);
    return () => window.clearTimeout(t);
  }, [focusSel, sel, mKey]);

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const n = moves[e.key];
    if (n === undefined) return;
    e.preventDefault();
    goto(iso(dayOffset(parseIso(sel), n)));
    setFocusSel(true);
  };

  const selDate = parseIso(sel);
  const agenda = byDay[sel] ?? [];
  const upcoming = events
    .filter((e) => e.d >= 0 && (!q || e.title.toLowerCase().includes(q)))
    .sort((a, b) => a.d - b.d || a.from.localeCompare(b.from))
    .slice(0, 6);
  const dow = Array.from({ length: 7 }, (_, i) => fmtDowShort.format(new Date(2026, 0, 4 + weekStart + i)));

  return (
    <>
      <ViewHead title="Calendar" sub="Meetings, reviews and deadlines across the studio." id="fy-h-calendar">
        <Magnetic className="fy-ghost" onClick={() => goto(todayIso)}>
          <CalendarDays className="h-5 w-5" />
          Today
        </Magnetic>
        <Magnetic className="fy-primary" onClick={onAddEvent}>
          <Plus className="h-5 w-5" />
          Add Event
        </Magnetic>
      </ViewHead>
      <div className="fy-cal">
        <Card area="month" className="flex flex-col" label="Month">
          <div className="flex items-center justify-between gap-3">
            <h2 aria-live="polite" className="text-[22px] font-semibold tracking-[-0.03em]">
              {fmtMonth.format(month)}
            </h2>
            <div className="flex gap-2">
              <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="fy-focus grid h-10 w-10 place-items-center rounded-full bg-muted transition-colors hover:bg-[var(--fy-soft)]">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" aria-label="Next month" onClick={() => step(1)} className="fy-focus grid h-10 w-10 place-items-center rounded-full bg-muted transition-colors hover:bg-[var(--fy-soft)]">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="mb-2 mt-4 grid grid-cols-7 gap-1 md:gap-1.5">
            {dow.map((d) => (
              <span key={d} className="text-center text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                {d}
              </span>
            ))}
          </div>
          <div className="flex-1 overflow-hidden rounded-[14px]">
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div
                key={mKey}
                ref={gridRef}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ x: `${d * 6}%`, opacity: 0 }),
                  center: { x: '0%', opacity: 1, transition: { duration: 0.4, ease: E_OUT } },
                  out: (d: number) => ({ x: `${-d * 6}%`, opacity: 0, transition: { duration: 0.18, ease: E_IN } }),
                }}
                initial="enter"
                animate="center"
                exit="out"
                onKeyDown={onKey}
                className="grid h-full auto-rows-[52px] grid-cols-7 gap-1 md:auto-rows-[minmax(84px,1fr)] md:gap-1.5"
              >
                {cells.map((d) => {
                  const k = iso(d);
                  const evts = byDay[k] ?? [];
                  const out = d.getMonth() !== month.getMonth();
                  const isToday = k === todayIso;
                  const on = k === sel;
                  return (
                    <button
                      key={k}
                      type="button"
                      data-date={k}
                      aria-pressed={on}
                      tabIndex={on ? 0 : -1}
                      aria-label={`${fmtFull.format(d)}, ${evts.length} event(s)`}
                      onClick={() => goto(k)}
                      className={`fy-focus relative flex min-w-0 flex-col items-center gap-[3px] rounded-[12px] p-1 text-left transition-[background-color,box-shadow] duration-200 md:items-start md:gap-1.5 md:rounded-[14px] md:p-2 ${
                        on ? 'bg-card shadow-[inset_0_0_0_2px_var(--fy-600)]' : out ? 'bg-transparent hover:bg-[var(--fy-soft)]' : 'bg-muted hover:bg-[var(--fy-soft)]'
                      }`}
                    >
                      <span className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold md:h-[30px] md:w-[30px] md:text-sm ${isToday ? 'bg-[var(--fy-700)] text-[#f2f8f4]' : out ? 'text-[var(--fy-faint)] opacity-60' : ''}`}>
                        {d.getDate()}
                      </span>
                      <span aria-hidden="true" className="flex flex-wrap gap-1 md:hidden">
                        {evts.slice(0, 3).map((e) => (
                          <span key={e.id} className={`h-[7px] w-[7px] rounded-full bg-[var(--c)] fy-k-${e.kind}`} />
                        ))}
                      </span>
                      <span aria-hidden="true" className="hidden w-full min-w-0 flex-col gap-1 md:flex">
                        {evts.slice(0, 2).map((e) => (
                          <span key={e.id} className={`fy-evt block max-w-full truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold fy-k-${e.kind}`}>
                            {e.title}
                          </span>
                        ))}
                        {evts.length > 2 ? <span className="px-1.5 text-[11px] font-semibold text-muted-foreground">+{evts.length - 2} more</span> : null}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted-foreground">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <li key={k} className="inline-flex items-center gap-[7px]">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full bg-[var(--c)] fy-k-${k}`} />
                {KINDS[k]}
              </li>
            ))}
          </ul>
        </Card>

        <motion.section variants={cardV} style={{ gridArea: 'agenda' }} aria-labelledby="fy-agenda-h" className="min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-text)]">
            {fmtDow.format(selDate)}
            {sel === todayIso ? ' · Today' : ''}
          </p>
          <h2 id="fy-agenda-h" className="mt-0.5 text-[28px] font-semibold tracking-[-0.035em]">
            {fmtDayLong.format(selDate)}
          </h2>
          {agenda.length ? (
            <ol className="mt-4 grid gap-2.5">
              {agenda.map((e) => (
                <li key={e.id} className={`fy-agenda group grid grid-cols-[62px_1fr_auto] items-start gap-3 rounded-[14px] bg-muted p-3 fy-k-${e.kind}`}>
                  <span className="text-[12px] font-semibold leading-[1.4] text-muted-foreground">
                    {ampm(e.from)}
                    <small className="block font-medium text-[var(--fy-faint)]">{ampm(e.to)}</small>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold leading-[1.3]">{e.title}</span>
                    <span className="mt-0.5 block text-xs font-semibold text-[var(--c)]">{KINDS[e.kind]}</span>
                    <span className="mt-2 block">
                      <Stack ids={e.who} people={people} ring="var(--muted)" size={26} />
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(e.id)}
                    aria-label={`Delete ${e.title}`}
                    className="rounded-lg p-1 text-[var(--fy-faint)] opacity-0 transition-opacity hover:text-[var(--fy-rose)] group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[13.5px] text-[var(--fy-faint)]">Nothing scheduled. Enjoy the focus time.</p>
          )}
        </motion.section>

        <motion.section variants={cardV} style={{ gridArea: 'next' }} aria-labelledby="fy-next-h" className="min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
          <CardTitle id="fy-next-h">Coming up</CardTitle>
          <ol className="mt-3 grid gap-1">
            {upcoming.map((e) => {
              const d = dayOffset(today, e.d);
              const k = iso(d);
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => goto(k)}
                    aria-pressed={k === sel}
                    className={`fy-focus flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted ${k === sel ? 'bg-muted' : ''}`}
                  >
                    <span className="grid h-[46px] w-[46px] flex-none place-items-center content-center rounded-xl bg-[var(--fy-soft)] leading-none text-[var(--fy-text)]">
                      <b className="text-[17px]">{d.getDate()}</b>
                      <small className="text-[10.5px] font-semibold uppercase">{fmtMon.format(d)}</small>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        <Highlight text={e.title} q={q} />
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {e.d === 0 ? 'Today' : e.d === 1 ? 'Tomorrow' : fmtDowShort.format(d)} · {ampm(e.from)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {upcoming.length === 0 ? <li className="p-2 text-[13.5px] text-[var(--fy-faint)]">No upcoming events match your search.</li> : null}
          </ol>
        </motion.section>
      </div>
    </>
  );
}
