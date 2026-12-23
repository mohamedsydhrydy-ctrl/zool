import {
  Goal,
  LifeOSState,
  Project,
  QuarterlyReview,
  RoadmapItem,
  RoutineItem,
  YearPrep,
  YearWorkspace,
} from '../types';
import { generateId, isValidISODate } from '../utils/dateAndStats';
import { extractYearFromISO, extractYearsFromState, getRealCurrentYear } from '../utils/period';

export const STORAGE_KEY = 'horizon_2027_life_os_v1';
export const SCHEMA_VERSION = 2;

export function createEmptyYearPrep(): YearPrep {
  return {
    vision: '',
    theme: '',
    keepDoing: '',
    stopDoing: '',
    startDoing: '',
    carryOverGoals: '',
  };
}

export function createYearWorkspace(year: number, overrides?: Partial<YearWorkspace>): YearWorkspace {
  return {
    year,
    title: String(year),
    theme: '',
    archived: false,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export function createInitialProjects(defaultYear = getRealCurrentYear()): Project[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'proj_qissah',
      name: 'Qissah',
      tagline: '',
      description: '',
      category: 'Business',
      status: 'planning',
      startDate: `${defaultYear}-01-01`,
      targetDate: `${defaultYear}-06-30`,
      milestones: [],
      tasks: [],
      notes: '',
      createdAt: now,
    },
    {
      id: 'proj_zol',
      name: 'Zol',
      tagline: '',
      description: '',
      category: 'Business',
      status: 'planning',
      startDate: `${defaultYear}-01-01`,
      targetDate: `${defaultYear}-12-31`,
      milestones: [],
      tasks: [],
      notes: '',
      createdAt: now,
    },
  ];
}

export function createEmptyState(defaultYear = getRealCurrentYear()): LifeOSState {
  return {
    version: SCHEMA_VERSION,
    lastUpdated: new Date().toISOString(),
    settings: {
      userName: '',
      language: 'en',
      theme: 'dark',
      currency: 'USD',
      weekStartsOn: 0,
      englishCefrTarget: 'C1',
    },
    goals: [],
    tasks: [],
    scheduleBlocks: [],
    reflections: {},
    habits: [],
    careerPlans: [],
    roadmapItems: [],
    englishLogs: [],
    courses: [],
    skills: [],
    projects: createInitialProjects(defaultYear),
    businessIdeas: [],
    transactions: [],
    savingsGoals: [],
    workouts: [],
    sleepLogs: [],
    books: [],
    routines: [],
    monthlyReviews: {},
    quarterlyReviews: {},
    achievements: [],
    lessons: [],
    prep2028: createEmptyYearPrep(),
    yearlyPreps: {},
    yearWorkspaces: {
      [String(defaultYear)]: createYearWorkspace(defaultYear),
    },
  };
}

/**
 * Optional user-triggered template for Financial Research roadmap (no fake completed progress).
 */
export function buildFinancialResearchTemplate(year = getRealCurrentYear()): RoadmapItem[] {
  return [
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 1 · Foundations',
      title: 'Accounting & Financial Statements Mastery',
      resource: 'Income Statement, Balance Sheet, Cash Flow',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 25,
      notes: '',
      dueDate: `${year}-02-28`,
    },
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 1 · Foundations',
      title: 'Ratio Analysis & Quality of Earnings',
      resource: 'ROIC, ROE, Margins, Working Capital Cycles',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 20,
      notes: '',
      dueDate: `${year}-03-31`,
    },
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 2 · Valuation',
      title: 'DCF Modeling & Sensitivity Analysis',
      resource: 'WACC, Terminal Value, Scenario Modeling',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 35,
      notes: '',
      dueDate: `${year}-05-31`,
    },
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 2 · Valuation',
      title: 'Comparable Companies & Precedent Multiples',
      resource: 'EV/EBITDA, P/E, EV/Sales, Sector Benchmarking',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 20,
      notes: '',
      dueDate: `${year}-07-15`,
    },
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 3 · Research Execution',
      title: 'Industry Analysis & Competitive Moats',
      resource: 'Porter Five Forces, Unit Economics, TAM/SAM',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 25,
      notes: '',
      dueDate: `${year}-09-30`,
    },
    {
      id: generateId('rm'),
      track: 'financial_research',
      phase: 'Phase 3 · Research Execution',
      title: 'Write Full Equity Research Initiation Report',
      resource: 'Investment Thesis, Risks, Valuation & Catalysts',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 30,
      notes: '',
      dueDate: `${year}-11-30`,
    },
  ];
}

export function buildEnglishTemplate(year = getRealCurrentYear()): RoadmapItem[] {
  return [
    {
      id: generateId('rm'),
      track: 'english',
      phase: 'Comprehension',
      title: 'Daily Financial & Business Articles Reading',
      resource: 'FT, Economist, Investor Letters',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 40,
      notes: '',
      dueDate: `${year}-06-30`,
    },
    {
      id: generateId('rm'),
      track: 'english',
      phase: 'Listening & Speaking',
      title: 'Podcast Shadowing & Executive Summaries',
      resource: 'Earnings Calls & Long-form Interviews',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 35,
      notes: '',
      dueDate: `${year}-09-30`,
    },
    {
      id: generateId('rm'),
      track: 'english',
      phase: 'Writing',
      title: 'Weekly Research Memos & Crisp Editing',
      resource: 'Structured analytical writing practice',
      status: 'not_started',
      hoursSpent: 0,
      targetHours: 30,
      notes: '',
      dueDate: `${year}-12-15`,
    },
  ];
}

export function buildStarterRoutinesTemplate(): RoutineItem[] {
  return [
    { id: generateId('rt'), period: 'morning', title: 'Hydrate & morning light', durationMinutes: 10, completedDates: {} },
    { id: generateId('rt'), period: 'morning', title: 'Review top 3 priorities for today', durationMinutes: 10, completedDates: {} },
    { id: generateId('rt'), period: 'afternoon', title: 'Short walk & posture reset', durationMinutes: 15, completedDates: {} },
    { id: generateId('rt'), period: 'evening', title: 'Daily reflection & prepare tomorrow', durationMinutes: 10, completedDates: {} },
    { id: generateId('rt'), period: 'evening', title: 'Reading before sleep (no screens)', durationMinutes: 25, completedDates: {} },
  ];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNum(v: unknown, fallback = 0, min?: number, max?: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  const low = typeof min === 'number' ? Math.max(min, n) : n;
  return typeof max === 'number' ? Math.min(max, low) : low;
}

function asBool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function asBoolRecord(v: unknown): Record<string, boolean> {
  if (!isPlainObject(v)) return {};
  const out: Record<string, boolean> = {};
  for (const [k, val] of Object.entries(v)) {
    if (val === true) out[k] = true;
  }
  return out;
}

function hasPrepContent(p: YearPrep | undefined): boolean {
  if (!p) return false;
  return Boolean(p.vision || p.theme || p.keepDoing || p.stopDoing || p.startDoing || p.carryOverGoals);
}

const VALID_GOAL_CATS = new Set(['career', 'finance', 'health', 'learning', 'business', 'personal', 'relationships', 'mindset']);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const VALID_GOAL_STATUS = new Set(['not_started', 'in_progress', 'completed', 'missed']);
const VALID_GOAL_HORIZON = new Set(['annual', 'multi_year']);
const VALID_MS_LEVEL = new Set(['quarterly', 'monthly', 'weekly']);
const VALID_LEARNING_STATUS = new Set(['not_started', 'in_progress', 'completed']);
const VALID_ENG_SKILLS = new Set(['reading', 'listening', 'speaking', 'writing', 'vocabulary']);
const VALID_PROJ_STATUS = new Set(['planning', 'active', 'paused', 'completed']);
const VALID_IDEA_STATUS = new Set(['idea', 'validating', 'planned', 'archived']);
const VALID_TX_TYPE = new Set(['income', 'expense']);
const VALID_INTENSITY = new Set(['low', 'moderate', 'high']);
const VALID_BOOK_STATUS = new Set(['to_read', 'reading', 'finished']);
const VALID_ROUTINE_PERIOD = new Set(['morning', 'afternoon', 'evening']);
const VALID_QUARTER_IDS = new Set(['Q1', 'Q2', 'Q3', 'Q4']);

function asEnum<T extends string>(v: unknown, valid: Set<string>, fallback: T): T {
  return typeof v === 'string' && valid.has(v) ? (v as T) : fallback;
}

/**
 * Pure, idempotent v1 -> v2 migration.
 * - Never deletes or rewrites valid historical records, IDs, dates, amounts, or statuses.
 * - Maps legacy quarterlyReviews keys ('Q1'..'Q4') to 'YYYY-Q1'..'YYYY-Q4' only if target key does not exist.
 * - Copies legacy prep2028 into yearlyPreps['2028'] only if yearlyPreps['2028'] is empty/missing.
 * - Registers yearWorkspaces for every year discovered in existing records.
 */
export function migrateV1ToV2(input: LifeOSState): LifeOSState {
  const nextQuarterly: Record<string, QuarterlyReview> = {};
  for (const [k, val] of Object.entries(input.quarterlyReviews || {})) {
    if (!val) continue;
    const yearMatch = k.match(/^(\d{4})-(Q[1-4])$/);
    if (yearMatch) {
      nextQuarterly[k] = {
        ...val,
        year: val.year ?? Number(yearMatch[1]),
        quarter: yearMatch[2] as 'Q1' | 'Q2' | 'Q3' | 'Q4',
      };
      continue;
    }
    if (VALID_QUARTER_IDS.has(k)) {
      const inferredYear = val.year ?? extractYearFromISO(val.updatedAt) ?? 2027;
      const mappedKey = `${inferredYear}-${k}`;
      const targetExistsInInput = Object.prototype.hasOwnProperty.call(input.quarterlyReviews || {}, mappedKey);
      if (!targetExistsInInput && !nextQuarterly[mappedKey]) {
        nextQuarterly[mappedKey] = {
          ...val,
          year: inferredYear,
          quarter: k as 'Q1' | 'Q2' | 'Q3' | 'Q4',
        };
      } else {
        // Never silently overwrite or discard a conflicting legacy record
        nextQuarterly[k] = val;
      }
      continue;
    }
    // Preserve any unmapped custom key verbatim
    nextQuarterly[k] = val;
  }

  const nextYearlyPreps: Record<string, YearPrep> = { ...(input.yearlyPreps || {}) };
  if (hasPrepContent(input.prep2028) && !hasPrepContent(nextYearlyPreps['2028'])) {
    nextYearlyPreps['2028'] = { ...input.prep2028 };
  }

  const nextWorkspaces: Record<string, YearWorkspace> = { ...(input.yearWorkspaces || {}) };
  const discoveredYears = new Set<number>([
    ...extractYearsFromState({
      ...input,
      quarterlyReviews: nextQuarterly,
      yearlyPreps: nextYearlyPreps,
      yearWorkspaces: nextWorkspaces,
    }),
  ]);
  for (const y of discoveredYears) {
    const key = String(y);
    if (!nextWorkspaces[key]) {
      nextWorkspaces[key] = createYearWorkspace(y);
    }
  }

  const nextGoals: Goal[] = input.goals.map((g) => ({
    ...g,
    horizon: g.horizon === 'multi_year' ? 'multi_year' : 'annual',
    year:
      typeof g.year === 'number' && Number.isFinite(g.year)
        ? g.year
        : g.horizon === 'multi_year'
        ? undefined
        : extractYearFromISO(g.targetDate) ?? undefined,
  }));

  return {
    ...input,
    version: SCHEMA_VERSION,
    goals: nextGoals,
    quarterlyReviews: nextQuarterly,
    yearlyPreps: nextYearlyPreps,
    yearWorkspaces: nextWorkspaces,
    prep2028: nextYearlyPreps['2028'] || input.prep2028 || createEmptyYearPrep(),
  };
}

export function sanitizeState(parsed: unknown): LifeOSState {
  const base = createEmptyState();
  if (!isPlainObject(parsed)) return base;

  const rawSettings = isPlainObject(parsed.settings) ? parsed.settings : {};
  const settings = {
    userName: asStr(rawSettings.userName, base.settings.userName),
    language: rawSettings.language === 'ar' ? ('ar' as const) : ('en' as const),
    theme: rawSettings.theme === 'light' ? ('light' as const) : ('dark' as const),
    currency: asStr(rawSettings.currency, 'USD').slice(0, 8) || 'USD',
    weekStartsOn: (rawSettings.weekStartsOn === 1 || rawSettings.weekStartsOn === 6 ? rawSettings.weekStartsOn : 0) as 0 | 1 | 6,
    englishCefrTarget: asStr(rawSettings.englishCefrTarget, 'C1'),
  };

  const goals: Goal[] = Array.isArray(parsed.goals)
    ? parsed.goals.filter(isPlainObject).filter((g) => asStr(g.id) && asStr(g.title)).map((g) => ({
        id: asStr(g.id),
        title: asStr(g.title),
        description: asStr(g.description),
        category: asEnum(g.category, VALID_GOAL_CATS, 'personal'),
        priority: asEnum(g.priority, VALID_PRIORITIES, 'medium'),
        startDate: typeof g.startDate === 'string' && g.startDate ? g.startDate : undefined,
        targetDate: asStr(g.targetDate, ''),
        horizon: asEnum(g.horizon, VALID_GOAL_HORIZON, 'annual'),
        year: typeof g.year === 'number' && Number.isFinite(g.year) ? g.year : undefined,
        originGoalId: typeof g.originGoalId === 'string' && g.originGoalId ? g.originGoalId : undefined,
        archived: asBool(g.archived, false) || undefined,
        status: asEnum(g.status, VALID_GOAL_STATUS, 'in_progress'),
        manualProgress: asNum(g.manualProgress, 0, 0, 100),
        milestones: Array.isArray(g.milestones)
          ? g.milestones.filter(isPlainObject).filter((m) => asStr(m.id) && asStr(m.title)).map((m) => ({
              id: asStr(m.id),
              title: asStr(m.title),
              level: asEnum(m.level, VALID_MS_LEVEL, 'quarterly'),
              period: asStr(m.period, ''),
              dueDate: asStr(m.dueDate, ''),
              completed: asBool(m.completed),
              completedAt: typeof m.completedAt === 'string' ? m.completedAt : undefined,
            }))
          : [],
        createdAt: asStr(g.createdAt, base.lastUpdated),
        updatedAt: asStr(g.updatedAt, base.lastUpdated),
      }))
    : [];

  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks.filter(isPlainObject).filter((t) => asStr(t.id) && asStr(t.title)).map((t) => {
        const date = asStr(t.date, '');
        return {
          id: asStr(t.id),
          title: asStr(t.title),
          notes: asStr(t.notes),
          date,
          dueDate: asStr(t.dueDate, date),
          priority: asEnum(t.priority, VALID_PRIORITIES, 'medium'),
          category: asEnum(t.category, VALID_GOAL_CATS, 'personal'),
          completed: asBool(t.completed),
          completedAt: typeof t.completedAt === 'string' ? t.completedAt : undefined,
          goalId: asStr(t.goalId) || undefined,
          projectId: asStr(t.projectId) || undefined,
          createdAt: asStr(t.createdAt, base.lastUpdated),
        };
      })
    : [];

  const scheduleBlocks = Array.isArray(parsed.scheduleBlocks)
    ? parsed.scheduleBlocks.filter(isPlainObject).filter((b) => asStr(b.id) && asStr(b.title)).map((b) => ({
        id: asStr(b.id),
        date: asStr(b.date, ''),
        startTime: asStr(b.startTime, '09:00'),
        endTime: asStr(b.endTime, '10:00'),
        title: asStr(b.title),
        category: asEnum(b.category, VALID_GOAL_CATS, 'career'),
        completed: asBool(b.completed),
      }))
    : [];

  const reflections: LifeOSState['reflections'] = {};
  if (isPlainObject(parsed.reflections)) {
    for (const [k, val] of Object.entries(parsed.reflections)) {
      if (!isPlainObject(val)) continue;
      reflections[k] = {
        date: asStr(val.date, k),
        mood: asNum(val.mood, 3, 1, 5),
        energy: asNum(val.energy, 3, 1, 5),
        gratitude: asStr(val.gratitude),
        wins: asStr(val.wins),
        challenges: asStr(val.challenges),
        tomorrowFocus: asStr(val.tomorrowFocus),
        updatedAt: asStr(val.updatedAt),
      };
    }
  }

  const habits = Array.isArray(parsed.habits)
    ? parsed.habits.filter(isPlainObject).filter((h) => asStr(h.id) && asStr(h.name)).map((h) => ({
        id: asStr(h.id),
        name: asStr(h.name),
        category: asEnum(h.category, VALID_GOAL_CATS, 'health'),
        cue: asStr(h.cue),
        targetPerWeek: asNum(h.targetPerWeek, 7, 1, 7),
        logs: asBoolRecord(h.logs),
        archived: asBool(h.archived, false) || undefined,
        startYear: typeof h.startYear === 'number' && Number.isFinite(h.startYear) ? h.startYear : undefined,
        createdAt: asStr(h.createdAt, base.lastUpdated),
      }))
    : [];

  const careerPlans = Array.isArray(parsed.careerPlans)
    ? parsed.careerPlans.filter(isPlainObject).filter((c) => asStr(c.id) && asStr(c.title)).map((c) => ({
        id: asStr(c.id),
        title: asStr(c.title),
        targetRole: asStr(c.targetRole),
        horizon: asStr(c.horizon, ''),
        status: asEnum(c.status, VALID_LEARNING_STATUS, 'in_progress'),
        progress: asNum(c.progress, 0, 0, 100),
        notes: asStr(c.notes),
        createdAt: asStr(c.createdAt, base.lastUpdated),
      }))
    : [];

  const roadmapItems = Array.isArray(parsed.roadmapItems)
    ? parsed.roadmapItems.filter(isPlainObject).filter((r) => asStr(r.id) && asStr(r.title)).map((r) => ({
        id: asStr(r.id),
        track: r.track === 'english' ? ('english' as const) : ('financial_research' as const),
        phase: asStr(r.phase, 'Phase 1'),
        title: asStr(r.title),
        resource: asStr(r.resource),
        status: asEnum(r.status, VALID_LEARNING_STATUS, 'not_started'),
        hoursSpent: asNum(r.hoursSpent, 0, 0),
        targetHours: asNum(r.targetHours, 10, 1),
        notes: asStr(r.notes),
        dueDate: asStr(r.dueDate, ''),
      }))
    : [];

  const englishLogs = Array.isArray(parsed.englishLogs)
    ? parsed.englishLogs.filter(isPlainObject).filter((l) => asStr(l.id) && asStr(l.topic)).map((l) => ({
        id: asStr(l.id),
        date: asStr(l.date, ''),
        skill: asEnum(l.skill, VALID_ENG_SKILLS, 'reading'),
        minutes: asNum(l.minutes, 0, 0),
        topic: asStr(l.topic),
        notes: asStr(l.notes),
      }))
    : [];

  const courses = Array.isArray(parsed.courses)
    ? parsed.courses.filter(isPlainObject).filter((c) => asStr(c.id) && asStr(c.title)).map((c) => ({
        id: asStr(c.id),
        title: asStr(c.title),
        provider: asStr(c.provider),
        category: asStr(c.category, 'General'),
        completedModules: asNum(c.completedModules, 0, 0),
        totalModules: asNum(c.totalModules, 1, 1),
        status: asEnum(c.status, VALID_LEARNING_STATUS, 'in_progress'),
        url: asStr(c.url),
        notes: asStr(c.notes),
      }))
    : [];

  const skills = Array.isArray(parsed.skills)
    ? parsed.skills.filter(isPlainObject).filter((s) => asStr(s.id) && asStr(s.name)).map((s) => ({
        id: asStr(s.id),
        name: asStr(s.name),
        category: asStr(s.category, 'General'),
        currentLevel: asNum(s.currentLevel, 1, 1, 10),
        targetLevel: asNum(s.targetLevel, 5, 1, 10),
        hoursPracticed: asNum(s.hoursPracticed, 0, 0),
        notes: asStr(s.notes),
      }))
    : [];

  const projects: Project[] = Array.isArray(parsed.projects)
    ? parsed.projects.filter(isPlainObject).filter((p) => asStr(p.id) && asStr(p.name)).map((p) => ({
        id: asStr(p.id),
        name: asStr(p.name),
        tagline: asStr(p.tagline),
        description: asStr(p.description),
        category: asStr(p.category, 'Business'),
        status: asEnum(p.status, VALID_PROJ_STATUS, 'planning'),
        startDate: typeof p.startDate === 'string' && p.startDate ? p.startDate : undefined,
        targetDate: asStr(p.targetDate, ''),
        milestones: Array.isArray(p.milestones)
          ? p.milestones.filter(isPlainObject).filter((m) => asStr(m.id) && asStr(m.title)).map((m) => ({
              id: asStr(m.id),
              title: asStr(m.title),
              dueDate: asStr(m.dueDate, ''),
              completed: asBool(m.completed),
            }))
          : [],
        tasks: Array.isArray(p.tasks)
          ? p.tasks.filter(isPlainObject).filter((tk) => asStr(tk.id) && asStr(tk.title)).map((tk) => ({
              id: asStr(tk.id),
              title: asStr(tk.title),
              priority: asEnum(tk.priority, VALID_PRIORITIES, 'medium'),
              dueDate: asStr(tk.dueDate, ''),
              completed: asBool(tk.completed),
              assigneeNote: asStr(tk.assigneeNote),
            }))
          : [],
        notes: asStr(p.notes),
        createdAt: asStr(p.createdAt, base.lastUpdated),
      }))
    : createInitialProjects();

  const businessIdeas = Array.isArray(parsed.businessIdeas)
    ? parsed.businessIdeas.filter(isPlainObject).filter((i) => asStr(i.id) && asStr(i.title)).map((i) => ({
        id: asStr(i.id),
        title: asStr(i.title),
        projectTag: asStr(i.projectTag),
        status: asEnum(i.status, VALID_IDEA_STATUS, 'idea'),
        notes: asStr(i.notes),
        createdAt: asStr(i.createdAt, base.lastUpdated),
      }))
    : [];

  const transactions = Array.isArray(parsed.transactions)
    ? parsed.transactions
        .filter(isPlainObject)
        .filter((tx) => asStr(tx.id) && typeof tx.amount === 'number' && Number.isFinite(tx.amount) && tx.amount > 0)
        .map((tx) => ({
          id: asStr(tx.id),
          date: asStr(tx.date, ''),
          type: asEnum(tx.type, VALID_TX_TYPE, 'expense'),
          category: asStr(tx.category, 'Other'),
          amount: Math.round((asNum(tx.amount, 0, 0) + Number.EPSILON) * 100) / 100,
          description: asStr(tx.description),
          account: asStr(tx.account, 'Main'),
          recurring: asBool(tx.recurring),
        }))
    : [];

  const savingsGoals = Array.isArray(parsed.savingsGoals)
    ? parsed.savingsGoals.filter(isPlainObject).filter((s) => asStr(s.id) && asStr(s.title)).map((s) => ({
        id: asStr(s.id),
        title: asStr(s.title),
        targetAmount: Math.round((asNum(s.targetAmount, 1, 1) + Number.EPSILON) * 100) / 100,
        currentAmount: Math.round((asNum(s.currentAmount, 0, 0) + Number.EPSILON) * 100) / 100,
        targetDate: asStr(s.targetDate, ''),
        notes: asStr(s.notes),
      }))
    : [];

  const workouts = Array.isArray(parsed.workouts)
    ? parsed.workouts.filter(isPlainObject).filter((w) => asStr(w.id)).map((w) => ({
        id: asStr(w.id),
        date: asStr(w.date, ''),
        type: asStr(w.type, 'Workout'),
        durationMinutes: asNum(w.durationMinutes, 30, 1),
        intensity: asEnum(w.intensity, VALID_INTENSITY, 'moderate'),
        exercises: asStr(w.exercises),
        notes: asStr(w.notes),
      }))
    : [];

  const sleepLogs = Array.isArray(parsed.sleepLogs)
    ? parsed.sleepLogs.filter(isPlainObject).filter((s) => asStr(s.id)).map((s) => ({
        id: asStr(s.id),
        date: asStr(s.date, ''),
        bedTime: asStr(s.bedTime, '23:00'),
        wakeTime: asStr(s.wakeTime, '07:00'),
        hours: asNum(s.hours, 7, 0, 24),
        quality: asNum(s.quality, 3, 1, 5),
        notes: asStr(s.notes),
      }))
    : [];

  const books = Array.isArray(parsed.books)
    ? parsed.books.filter(isPlainObject).filter((b) => asStr(b.id) && asStr(b.title)).map((b) => ({
        id: asStr(b.id),
        title: asStr(b.title),
        author: asStr(b.author),
        category: asStr(b.category, 'General'),
        pagesRead: asNum(b.pagesRead, 0, 0),
        totalPages: asNum(b.totalPages, 1, 1),
        status: asEnum(b.status, VALID_BOOK_STATUS, 'to_read'),
        rating: asNum(b.rating, 0, 0, 5),
        takeaways: asStr(b.takeaways),
        ...(typeof b.finishedAt === 'string' && isValidISODate(b.finishedAt) ? { finishedAt: b.finishedAt } : {}),
      }))
    : [];

  const routines = Array.isArray(parsed.routines)
    ? parsed.routines.filter(isPlainObject).filter((r) => asStr(r.id) && asStr(r.title)).map((r) => ({
        id: asStr(r.id),
        period: asEnum(r.period, VALID_ROUTINE_PERIOD, 'morning'),
        title: asStr(r.title),
        durationMinutes: asNum(r.durationMinutes, 10, 1),
        completedDates: asBoolRecord(r.completedDates),
      }))
    : [];

  const monthlyReviews: LifeOSState['monthlyReviews'] = {};
  if (isPlainObject(parsed.monthlyReviews)) {
    for (const [k, val] of Object.entries(parsed.monthlyReviews)) {
      if (!isPlainObject(val)) continue;
      monthlyReviews[k] = {
        month: asStr(val.month, k),
        score: asNum(val.score, 0, 0, 10),
        highlights: asStr(val.highlights),
        lowlights: asStr(val.lowlights),
        lessons: asStr(val.lessons),
        nextMonthFocus: asStr(val.nextMonthFocus),
        updatedAt: asStr(val.updatedAt),
      };
    }
  }

  const quarterlyReviews: LifeOSState['quarterlyReviews'] = {};
  if (isPlainObject(parsed.quarterlyReviews)) {
    for (const [k, val] of Object.entries(parsed.quarterlyReviews)) {
      if (!isPlainObject(val)) continue;
      const yearMatch = k.match(/^(\d{4})-(Q[1-4])$/);
      const rawQ = yearMatch ? yearMatch[2] : VALID_QUARTER_IDS.has(k) ? k : asStr(val.quarter, 'Q1');
      const quarter = (VALID_QUARTER_IDS.has(rawQ) ? rawQ : 'Q1') as 'Q1' | 'Q2' | 'Q3' | 'Q4';
      const year = yearMatch
        ? Number(yearMatch[1])
        : typeof val.year === 'number' && Number.isFinite(val.year)
        ? val.year
        : undefined;
      quarterlyReviews[k] = {
        quarter,
        year,
        score: asNum(val.score, 0, 0, 10),
        wins: asStr(val.wins),
        bottlenecks: asStr(val.bottlenecks),
        lessons: asStr(val.lessons),
        nextQuarterFocus: asStr(val.nextQuarterFocus),
        updatedAt: asStr(val.updatedAt),
      };
    }
  }

  const achievements = Array.isArray(parsed.achievements)
    ? parsed.achievements.filter(isPlainObject).filter((a) => asStr(a.id) && asStr(a.title)).map((a) => ({
        id: asStr(a.id),
        title: asStr(a.title),
        date: asStr(a.date, ''),
        category: asEnum(a.category, VALID_GOAL_CATS, 'personal'),
        impact: asStr(a.impact),
      }))
    : [];

  const lessons = Array.isArray(parsed.lessons)
    ? parsed.lessons.filter(isPlainObject).filter((l) => asStr(l.id) && asStr(l.title)).map((l) => ({
        id: asStr(l.id),
        title: asStr(l.title),
        category: asEnum(l.category, VALID_GOAL_CATS, 'personal'),
        takeaway: asStr(l.takeaway),
        date: asStr(l.date, ''),
      }))
    : [];

  const parsePrep = (raw: unknown): YearPrep => {
    const p = isPlainObject(raw) ? raw : {};
    return {
      vision: asStr(p.vision),
      theme: asStr(p.theme),
      keepDoing: asStr(p.keepDoing),
      stopDoing: asStr(p.stopDoing),
      startDoing: asStr(p.startDoing),
      carryOverGoals: asStr(p.carryOverGoals),
    };
  };

  const prep2028 = parsePrep(parsed.prep2028);

  const yearlyPreps: Record<string, YearPrep> = {};
  if (isPlainObject(parsed.yearlyPreps)) {
    for (const [k, val] of Object.entries(parsed.yearlyPreps)) {
      if (!isPlainObject(val)) continue;
      yearlyPreps[k] = parsePrep(val);
    }
  }

  const yearWorkspaces: Record<string, YearWorkspace> = {};
  if (isPlainObject(parsed.yearWorkspaces)) {
    for (const [k, val] of Object.entries(parsed.yearWorkspaces)) {
      if (!isPlainObject(val)) continue;
      const y = typeof val.year === 'number' && Number.isFinite(val.year) ? val.year : Number(k);
      if (!Number.isFinite(y) || y < 1970 || y > 2200) continue;
      yearWorkspaces[String(y)] = {
        year: y,
        title: asStr(val.title, String(y)),
        theme: asStr(val.theme),
        archived: asBool(val.archived, false),
        createdAt: asStr(val.createdAt, base.lastUpdated),
      };
    }
  }

  const sanitized: LifeOSState = {
    version: asNum(parsed.version, 1, 1),
    lastUpdated: asStr(parsed.lastUpdated, new Date().toISOString()),
    settings,
    goals,
    tasks,
    scheduleBlocks,
    reflections,
    habits,
    careerPlans,
    roadmapItems,
    englishLogs,
    courses,
    skills,
    projects,
    businessIdeas,
    transactions,
    savingsGoals,
    workouts,
    sleepLogs,
    books,
    routines,
    monthlyReviews,
    quarterlyReviews,
    achievements,
    lessons,
    prep2028,
    yearlyPreps,
    yearWorkspaces,
  };

  return migrateV1ToV2(sanitized);
}

export function loadState(): LifeOSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed);
  } catch (err) {
    console.error('Horizon loadState failed; returning empty runtime state without clearing localStorage:', err);
    return createEmptyState();
  }
}

export function saveState(state: LifeOSState): boolean {
  try {
    const payload: LifeOSState = { ...state, version: SCHEMA_VERSION, lastUpdated: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearStoredState(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBackupJSON(state: LifeOSState) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(`horizon-backup-${dateStamp}.json`, JSON.stringify(state, null, 2), 'application/json');
}

const KNOWN_BACKUP_ARRAY_KEYS = [
  'goals',
  'tasks',
  'scheduleBlocks',
  'habits',
  'careerPlans',
  'roadmapItems',
  'englishLogs',
  'courses',
  'skills',
  'projects',
  'businessIdeas',
  'transactions',
  'savingsGoals',
  'workouts',
  'sleepLogs',
  'books',
  'routines',
  'achievements',
  'lessons',
];

const KNOWN_BACKUP_OBJECT_KEYS = [
  'settings',
  'reflections',
  'monthlyReviews',
  'quarterlyReviews',
  'prep2028',
  'yearlyPreps',
  'yearWorkspaces',
];

export function validateBackupJSON(raw: string): LifeOSState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;

    const allKnown = [...KNOWN_BACKUP_ARRAY_KEYS, ...KNOWN_BACKUP_OBJECT_KEYS];
    const hasKnown = allKnown.some((k) => k in parsed);
    if (!hasKnown) return null;

    for (const key of KNOWN_BACKUP_ARRAY_KEYS) {
      if (key in parsed && !Array.isArray(parsed[key])) {
        return null;
      }
    }
    for (const key of KNOWN_BACKUP_OBJECT_KEYS) {
      if (key in parsed && !isPlainObject(parsed[key])) {
        return null;
      }
    }

    return sanitizeState(parsed);
  } catch {
    return null;
  }
}

export function buildTransactionsCSV(state: LifeOSState): string {
  const escape = (v: string | number | boolean) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['Date', 'Type', 'Category', 'Amount', 'Account', 'Recurring', 'Description'];
  const rows = state.transactions
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => [t.date, t.type, t.category, t.amount, t.account, t.recurring, t.description].map(escape).join(','));
  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export function exportTransactionsCSV(state: LifeOSState) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(`horizon-finances-${dateStamp}.csv`, buildTransactionsCSV(state), 'text/csv;charset=utf-8');
}

export function buildGoalsCSV(state: LifeOSState): string {
  const escape = (v: string | number | boolean) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = ['Title', 'Horizon', 'Category', 'Priority', 'Status', 'Start Date', 'Target Date', 'Milestones Done', 'Milestones Total'];
  const rows = state.goals.map((g) =>
    [
      g.title,
      g.horizon || 'annual',
      g.category,
      g.priority,
      g.status,
      g.startDate || '',
      g.targetDate,
      g.milestones.filter((m) => m.completed).length,
      g.milestones.length,
    ]
      .map(escape)
      .join(',')
  );
  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
}

export function exportGoalsCSV(state: LifeOSState) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(`horizon-goals-${dateStamp}.csv`, buildGoalsCSV(state), 'text/csv;charset=utf-8');
}

export function buildCalendarICS(state: LifeOSState): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const toICSDate = (iso: string) => iso.replace(/-/g, '');
  const nextDayICSDate = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return toICSDate(iso);
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}`;
  };
  const toICSDateTime = (iso: string, hhmm: string) => {
    const [hh, mm] = (hhmm || '09:00').split(':').map(Number);
    return `${toICSDate(iso)}T${pad(Number.isFinite(hh) ? hh : 9)}${pad(Number.isFinite(mm) ? mm : 0)}00`;
  };
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Horizon//Personal Life OS//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const g of state.goals) {
    if (!g.targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(g.targetDate)) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:goal-${g.id}@horizon`,
      `DTSTART;VALUE=DATE:${toICSDate(g.targetDate)}`,
      `DTEND;VALUE=DATE:${nextDayICSDate(g.targetDate)}`,
      `SUMMARY:${esc(`[Goal] ${g.title}`)}`,
      `DESCRIPTION:${esc(g.description || g.category)}`,
      'END:VEVENT'
    );
  }

  for (const t of state.tasks) {
    const d = t.dueDate || t.date;
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:task-${t.id}@horizon`,
      `DTSTART;VALUE=DATE:${toICSDate(d)}`,
      `DTEND;VALUE=DATE:${nextDayICSDate(d)}`,
      `SUMMARY:${esc(`[Task] ${t.title}`)}`,
      `DESCRIPTION:${esc(t.notes || t.priority)}`,
      'END:VEVENT'
    );
  }

  for (const b of state.scheduleBlocks) {
    if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:block-${b.id}@horizon`,
      `DTSTART:${toICSDateTime(b.date, b.startTime)}`,
      `DTEND:${toICSDateTime(b.date, b.endTime)}`,
      `SUMMARY:${esc(b.title)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function exportCalendarICS(state: LifeOSState) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(`horizon-calendar-${dateStamp}.ics`, buildCalendarICS(state), 'text/calendar;charset=utf-8');
}
