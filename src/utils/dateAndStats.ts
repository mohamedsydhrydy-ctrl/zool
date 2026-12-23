import { Goal, Habit, LifeOSState, Project, Task } from '../types';

export const DEFAULT_LEGACY_YEAR = 2027;

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultActiveDate(fallbackYear?: number): string {
  const today = getTodayISO();
  if (!fallbackYear || today.startsWith(`${fallbackYear}-`)) return today;
  return `${fallbackYear}-01-01`;
}

export function formatDateShort(dateStr: string, lang: 'en' | 'ar'): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabel(
  monthKey: string,
  lang: 'en' | 'ar',
  style: 'short' | 'long' = 'short',
  includeYear = false
): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: style,
    ...(includeYear ? { year: '2-digit' as const } : {}),
  }).format(date);
}

export function getMonthsForYear(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
}

export function getWeekDates(anchorISO: string, weekStartsOn: 0 | 1 | 6 = 0): string[] {
  const [y, m, d] = anchorISO.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const diff = (date.getDay() - weekStartsOn + 7) % 7;
  date.setDate(date.getDate() - diff);
  const result: string[] = [];
  for (let i = 0; i < 7; i++) {
    const yy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    result.push(`${yy}-${mm}-${dd}`);
    date.setDate(date.getDate() + 1);
  }
  return result;
}

export function getMonthDays(year: number, monthIndex: number): string[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const mm = String(monthIndex + 1).padStart(2, '0');
  return Array.from({ length: daysInMonth }, (_, i) => `${year}-${mm}-${String(i + 1).padStart(2, '0')}`);
}

export function getAllDaysForYear(year: number): string[] {
  const all: string[] = [];
  for (let m = 0; m < 12; m++) {
    all.push(...getMonthDays(year, m));
  }
  return all;
}

export function getGoalProgress(goal: Goal): number {
  if (goal.status === 'completed') return 100;
  if (goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.completed).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  return Math.max(0, Math.min(100, Math.round(goal.manualProgress || 0)));
}

export function getOverallGoalProgress(goals: Goal[]): number {
  if (goals.length === 0) return 0;
  const sum = goals.reduce((acc, g) => acc + getGoalProgress(g), 0);
  return Math.round(sum / goals.length);
}

export function getProjectProgress(project: Project): number {
  const totalItems = project.milestones.length + project.tasks.length;
  if (project.status === 'completed') return 100;
  if (totalItems === 0) return 0;
  const doneItems =
    project.milestones.filter((m) => m.completed).length +
    project.tasks.filter((t) => t.completed).length;
  return Math.round((doneItems / totalItems) * 100);
}

export function getHabitStreaks(habit: Habit, referenceDate: string): { current: number; best: number } {
  const loggedDates = Object.keys(habit.logs)
    .filter((d) => habit.logs[d] && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();

  if (loggedDates.length === 0) return { current: 0, best: 0 };

  const toDayNum = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };

  let best = 1;
  let run = 1;
  for (let i = 1; i < loggedDates.length; i++) {
    const diff = toDayNum(loggedDates[i]) - toDayNum(loggedDates[i - 1]);
    if (diff === 1) {
      run++;
      if (run > best) best = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  // Cross-year current streak walking backwards from referenceDate (or yesterday if unchecked today)
  let current = 0;
  const refSet = new Set(loggedDates);
  const [ry, rm, rd] = referenceDate.split('-').map(Number);
  if (!ry || !rm || !rd) return { current: 0, best };
  const cursor = new Date(Date.UTC(ry, rm - 1, rd));
  const isoOf = (dt: Date) =>
    `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;

  if (!refSet.has(isoOf(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (refSet.has(isoOf(cursor))) {
    current++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return { current, best };
}

export function getHabitConsistencyForDates(habit: Habit, dates: string[]): number {
  if (dates.length === 0) return 0;
  const done = dates.filter((d) => habit.logs[d]).length;
  const target = Math.max(1, Math.round((habit.targetPerWeek / 7) * dates.length));
  return Math.min(100, Math.round((done / target) * 100));
}

export function getTaskCompletionRate(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.completed).length;
  return Math.round((done / tasks.length) * 100);
}

export function roundCurrency(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function addDaysISO(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeSleepHours(bedTime: string, wakeTime: string): number {
  const [bh, bm] = (bedTime || '00:00').split(':').map(Number);
  const [wh, wm] = (wakeTime || '00:00').split(':').map(Number);
  if (![bh, bm, wh, wm].every((n) => Number.isFinite(n))) return 0;
  let mins = wh * 60 + wm - (bh * 60 + bm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}

export function isValidISODate(val: unknown): val is string {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatCurrency(amount: number, currency: string, lang: 'en' | 'ar'): string {
  const rounded = roundCurrency(amount);
  const hasDecimals = Math.abs(rounded % 1) > 0.0001;
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(rounded);
  } catch {
    return `${currency} ${rounded.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
}

export function getUpcomingDeadlines(
  state: LifeOSState,
  fromISO: string,
  limitCount = 8,
  toISO?: string | null
): Array<{
  id: string;
  title: string;
  date: string;
  kind: 'goal' | 'milestone' | 'task' | 'project';
  priority: 'high' | 'medium' | 'low';
  context: string;
}> {
  const items: Array<{
    id: string;
    title: string;
    date: string;
    kind: 'goal' | 'milestone' | 'task' | 'project';
    priority: 'high' | 'medium' | 'low';
    context: string;
  }> = [];

  for (const g of state.goals) {
    if (g.archived) continue;
    if (g.status !== 'completed' && g.targetDate) {
      items.push({ id: `g_${g.id}`, title: g.title, date: g.targetDate, kind: 'goal', priority: g.priority, context: g.category });
    }
    for (const m of g.milestones) {
      if (!m.completed && m.dueDate) {
        items.push({ id: `m_${m.id}`, title: m.title, date: m.dueDate, kind: 'milestone', priority: g.priority, context: g.title });
      }
    }
  }

  for (const t of state.tasks) {
    if (!t.completed && (t.dueDate || t.date)) {
      items.push({ id: `t_${t.id}`, title: t.title, date: t.dueDate || t.date, kind: 'task', priority: t.priority, context: t.category });
    }
  }

  for (const p of state.projects) {
    if (p.status !== 'completed' && p.targetDate) {
      items.push({ id: `p_${p.id}`, title: p.name, date: p.targetDate, kind: 'project', priority: 'high', context: p.category });
    }
    for (const pt of p.tasks) {
      if (!pt.completed && pt.dueDate) {
        items.push({ id: `pt_${pt.id}`, title: pt.title, date: pt.dueDate, kind: 'project', priority: pt.priority, context: p.name });
      }
    }
  }

  return items
    .filter((it) => it.date >= fromISO && (!toISO || it.date <= toISO))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limitCount);
}
