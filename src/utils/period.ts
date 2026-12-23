import { DateRange, Goal, Language, LifeOSState, PeriodFilter, Project } from '../types';
import { formatMonthLabel, getMonthDays, getWeekDates, isValidISODate } from './dateAndStats';

export function getRealCurrentYear(): number {
  return new Date().getFullYear();
}

export function getTodayISOString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getQuarterDateRange(year: number, quarter: 1 | 2 | 3 | 4): [string, string] {
  const startMonth = (quarter - 1) * 3;
  const endMonth = startMonth + 2;
  const lastDay = new Date(year, endMonth + 1, 0).getDate();
  return [
    `${year}-${String(startMonth + 1).padStart(2, '0')}-01`,
    `${year}-${String(endMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  ];
}

export function getQuarterMonths(year: number, quarter: 1 | 2 | 3 | 4): string[] {
  const startMonth = (quarter - 1) * 3;
  return [0, 1, 2].map((i) => `${year}-${String(startMonth + i + 1).padStart(2, '0')}`);
}

export function getMonthDateRange(year: number, month: number): [string, string] {
  const m = Math.max(1, Math.min(12, month));
  const lastDay = new Date(year, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return [`${year}-${mm}-01`, `${year}-${mm}-${String(lastDay).padStart(2, '0')}`];
}

export function getYearQuarters(year: number): Array<{
  id: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  quarter: 1 | 2 | 3 | 4;
  key: string;
  start: string;
  end: string;
  months: string[];
}> {
  return ([1, 2, 3, 4] as const).map((q) => {
    const [start, end] = getQuarterDateRange(year, q);
    return {
      id: `Q${q}` as 'Q1' | 'Q2' | 'Q3' | 'Q4',
      quarter: q,
      key: `${year}-Q${q}`,
      start,
      end,
      months: getQuarterMonths(year, q),
    };
  });
}

export function getYearMonths(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
}

export function getYearDays(year: number): string[] {
  const all: string[] = [];
  for (let m = 0; m < 12; m++) {
    all.push(...getMonthDays(year, m));
  }
  return all;
}

export function getISOWeekInfo(iso: string): { year: number; week: number } {
  if (!isValidISODate(iso)) return { year: getRealCurrentYear(), week: 1 };
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const weekYear = dt.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: weekYear, week };
}

export function getISOWeekLabel(iso: string): string {
  const { year, week } = getISOWeekInfo(iso);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export function resolvePeriodRange(period: PeriodFilter, weekStartsOn: 0 | 1 | 6 = 0): DateRange {
  if (period.mode === 'all_time') {
    return { start: null, end: null };
  }
  if (period.mode === 'year') {
    return { start: `${period.year}-01-01`, end: `${period.year}-12-31` };
  }
  if (period.mode === 'quarter') {
    const q = (period.quarter && period.quarter >= 1 && period.quarter <= 4 ? period.quarter : 1) as 1 | 2 | 3 | 4;
    const [start, end] = getQuarterDateRange(period.year, q);
    return { start, end };
  }
  if (period.mode === 'month') {
    const m = period.month && period.month >= 1 && period.month <= 12 ? period.month : 1;
    const [start, end] = getMonthDateRange(period.year, m);
    return { start, end };
  }
  if (period.mode === 'week') {
    const anchor = isValidISODate(period.weekAnchor) ? period.weekAnchor : `${period.year}-01-01`;
    const days = getWeekDates(anchor, weekStartsOn);
    return { start: days[0], end: days[6] };
  }
  // custom
  const s = isValidISODate(period.startDate) ? period.startDate : null;
  const e = isValidISODate(period.endDate) ? period.endDate : null;
  if (s && e && s > e) {
    return { start: e, end: s };
  }
  return { start: s, end: e };
}

export function isDateInRange(iso: string | undefined, range: DateRange): boolean {
  if (!iso) return range.start === null && range.end === null;
  const day = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return range.start === null && range.end === null;
  if (range.start && day < range.start) return false;
  if (range.end && day > range.end) return false;
  return true;
}

export function overlapsDateRange(
  startISO: string | undefined,
  endISO: string | undefined,
  range: DateRange
): boolean {
  if (range.start === null && range.end === null) return true;
  const s = startISO && /^\d{4}-\d{2}-\d{2}/.test(startISO) ? startISO.slice(0, 10) : null;
  const e = endISO && /^\d{4}-\d{2}-\d{2}/.test(endISO) ? endISO.slice(0, 10) : null;
  if (!s && !e) return true;
  const effStart = s || e!;
  const effEnd = e || s!;
  if (range.start && effEnd < range.start) return false;
  if (range.end && effStart > range.end) return false;
  return true;
}

export function extractYearFromISO(iso: string | undefined): number | null {
  if (!iso || typeof iso !== 'string') return null;
  const m = iso.match(/^(\d{4})-/);
  if (!m) return null;
  const y = Number(m[1]);
  return Number.isFinite(y) && y >= 1970 && y <= 2200 ? y : null;
}

export function getGoalStartISO(goal: Goal): string | undefined {
  if (goal.startDate && isValidISODate(goal.startDate)) return goal.startDate;
  if (goal.milestones.length > 0) {
    const dates = goal.milestones.map((m) => m.dueDate).filter(isValidISODate).sort();
    if (dates.length > 0 && goal.targetDate && dates[0] < goal.targetDate) {
      return `${dates[0].slice(0, 4)}-01-01`;
    }
  }
  return undefined;
}

export function isGoalInRange(goal: Goal, range: DateRange): boolean {
  if (range.start === null && range.end === null) return true;
  if (goal.horizon === 'multi_year') {
    return overlapsDateRange(getGoalStartISO(goal) || goal.targetDate, goal.targetDate, range);
  }
  // Annual goal: check explicit start/target overlap or explicit targetDate
  if (goal.startDate && isValidISODate(goal.startDate)) {
    return overlapsDateRange(goal.startDate, goal.targetDate, range);
  }
  if (goal.year && range.start && range.end && range.start === `${goal.year}-01-01` && range.end === `${goal.year}-12-31`) {
    return true;
  }
  return isDateInRange(goal.targetDate, range);
}

export function isProjectInRange(project: Project, range: DateRange): boolean {
  if (range.start === null && range.end === null) return true;
  if (project.startDate && isValidISODate(project.startDate)) {
    return overlapsDateRange(project.startDate, project.targetDate, range);
  }
  // Projects without explicit startDate remain visible if any milestone/task or targetDate overlaps
  if (isDateInRange(project.targetDate, range)) return true;
  if (project.milestones.some((m) => isDateInRange(m.dueDate, range))) return true;
  if (project.tasks.some((tk) => isDateInRange(tk.dueDate, range))) return true;
  // Also keep active/planning projects visible in current or overlapping timeline if created earlier
  const createdYear = extractYearFromISO(project.createdAt);
  if (createdYear !== null && project.status !== 'completed' && project.targetDate) {
    return overlapsDateRange(`${createdYear}-01-01`, project.targetDate, range);
  }
  return false;
}

export function extractYearsFromState(state: LifeOSState): number[] {
  const years = new Set<number>();
  const add = (y: number | null | undefined) => {
    if (typeof y === 'number' && Number.isFinite(y) && y >= 1970 && y <= 2200) years.add(y);
  };
  const addISO = (iso: string | undefined) => add(extractYearFromISO(iso));

  for (const ws of Object.values(state.yearWorkspaces || {})) add(ws.year);
  for (const g of state.goals) {
    add(g.year);
    addISO(g.startDate);
    addISO(g.targetDate);
    for (const m of g.milestones) {
      addISO(m.dueDate);
      addISO(m.completedAt);
    }
  }
  for (const tk of state.tasks) {
    addISO(tk.date);
    addISO(tk.dueDate);
  }
  for (const b of state.scheduleBlocks) addISO(b.date);
  for (const k of Object.keys(state.reflections || {})) addISO(k);
  for (const h of state.habits) {
    add(h.startYear);
    for (const d of Object.keys(h.logs || {})) {
      if (h.logs[d]) addISO(d);
    }
  }
  for (const r of state.roadmapItems) addISO(r.dueDate);
  for (const e of state.englishLogs) addISO(e.date);
  for (const p of state.projects) {
    addISO(p.startDate);
    addISO(p.targetDate);
    for (const m of p.milestones) addISO(m.dueDate);
    for (const tk of p.tasks) addISO(tk.dueDate);
  }
  for (const tx of state.transactions) addISO(tx.date);
  for (const sg of state.savingsGoals) addISO(sg.targetDate);
  for (const w of state.workouts) addISO(w.date);
  for (const s of state.sleepLogs) addISO(s.date);
  for (const rt of state.routines) {
    for (const d of Object.keys(rt.completedDates || {})) {
      if (rt.completedDates[d]) addISO(d);
    }
  }
  for (const k of Object.keys(state.monthlyReviews || {})) {
    const m = k.match(/^(\d{4})-/);
    if (m) add(Number(m[1]));
  }
  for (const k of Object.keys(state.quarterlyReviews || {})) {
    const m = k.match(/^(\d{4})-Q[1-4]$/);
    if (m) add(Number(m[1]));
  }
  for (const a of state.achievements) addISO(a.date);
  for (const l of state.lessons) addISO(l.date);
  for (const k of Object.keys(state.yearlyPreps || {})) {
    const n = Number(k);
    if (/^\d{4}$/.test(k)) add(n);
  }

  return Array.from(years).sort((a, b) => a - b);
}

export function getSelectableYears(state: LifeOSState, includeArchived = true): number[] {
  const real = getRealCurrentYear();
  const years = new Set<number>([real, real + 1, ...extractYearsFromState(state)]);
  return Array.from(years)
    .filter((y) => {
      if (includeArchived) return true;
      const ws = state.yearWorkspaces?.[String(y)];
      return !ws?.archived;
    })
    .sort((a, b) => a - b);
}

export function getDefaultDateForPeriod(period: PeriodFilter, weekStartsOn: 0 | 1 | 6 = 0): string {
  const today = getTodayISOString();
  const range = resolvePeriodRange(period, weekStartsOn);
  if (isDateInRange(today, range)) return today;
  if (period.mode === 'week' && isValidISODate(period.weekAnchor)) return period.weekAnchor;
  if (range.start) return range.start;
  return today;
}

export function formatPeriodLabel(period: PeriodFilter, lang: Language, weekStartsOn: 0 | 1 | 6 = 0): string {
  if (period.mode === 'all_time') return lang === 'ar' ? 'كل الأوقات' : 'All Time';
  if (period.mode === 'year') return String(period.year);
  if (period.mode === 'quarter') return `Q${period.quarter || 1} ${period.year}`;
  if (period.mode === 'month') {
    const key = `${period.year}-${String(period.month || 1).padStart(2, '0')}`;
    return `${formatMonthLabel(key, lang, 'long')} ${period.year}`;
  }
  if (period.mode === 'week') {
    const anchor = isValidISODate(period.weekAnchor) ? period.weekAnchor : `${period.year}-01-01`;
    const days = getWeekDates(anchor, weekStartsOn);
    const info = getISOWeekInfo(anchor);
    return `${info.year} W${String(info.week).padStart(2, '0')} (${days[0].slice(5)}–${days[6].slice(5)})`;
  }
  const s = period.startDate || '…';
  const e = period.endDate || '…';
  return `${s} → ${e}`;
}

export function getPeriodMonths(period: PeriodFilter, state: LifeOSState, weekStartsOn: 0 | 1 | 6 = 0): string[] {
  if (period.mode === 'year') return getYearMonths(period.year);
  if (period.mode === 'quarter') {
    const q = (period.quarter && period.quarter >= 1 && period.quarter <= 4 ? period.quarter : 1) as 1 | 2 | 3 | 4;
    return getQuarterMonths(period.year, q);
  }
  if (period.mode === 'month') {
    return [`${period.year}-${String(period.month || 1).padStart(2, '0')}`];
  }
  const range = resolvePeriodRange(period, weekStartsOn);
  let start = range.start;
  let end = range.end;
  if (!start || !end) {
    const yrs = extractYearsFromState(state);
    const minY = yrs.length > 0 ? yrs[0] : period.year;
    const maxY = yrs.length > 0 ? yrs[yrs.length - 1] : period.year;
    start = start || `${minY}-01-01`;
    end = end || `${maxY}-12-31`;
  }
  const [sy, sm] = start.slice(0, 7).split('-').map(Number);
  const [ey, em] = end.slice(0, 7).split('-').map(Number);
  if (!sy || !sm || !ey || !em) return getYearMonths(period.year);
  const out: string[] = [];
  let y = sy;
  let m = sm;
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
    guard++;
  }
  return out.length > 0 ? out : getYearMonths(period.year);
}
