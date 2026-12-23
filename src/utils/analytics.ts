import {
  DateRange,
  Goal,
  GoalCategory,
  Language,
  LifeOSState,
  PeriodFilter,
} from '../types';
import {
  formatMonthLabel,
  getAllDaysForYear,
  getGoalProgress,
  getHabitConsistencyForDates,
  getProjectProgress,
  isValidISODate,
  roundCurrency,
} from './dateAndStats';
import {
  getGoalStartISO,
  getISOWeekLabel,
  getPeriodMonths,
  getYearMonths,
  getYearQuarters,
  isDateInRange,
  isGoalInRange,
  isProjectInRange,
  resolvePeriodRange,
} from './period';
import { categoryLabels } from '../i18n/translations';
import {
  CATEGORY_SERIES_COLORS,
  CHART_COLORS,
  DonutDatum,
} from '../components/charts/AnalyticsCharts';

export function getScopedGoals(state: LifeOSState, range: DateRange) {
  const allInRange = state.goals.filter((g) => !g.archived && isGoalInRange(g, range));
  const annual = allInRange.filter((g) => g.horizon !== 'multi_year');
  const multiYear = allInRange.filter((g) => g.horizon === 'multi_year');
  return { allInRange, annual, multiYear };
}

function getGoalCompletionMonth(goal: Goal): string {
  if (goal.targetDate && /^\d{4}-\d{2}/.test(goal.targetDate)) return goal.targetDate.slice(0, 7);
  if (goal.updatedAt && /^\d{4}-\d{2}/.test(goal.updatedAt)) return goal.updatedAt.slice(0, 7);
  return '';
}

function getMilestoneMonth(completedAt: string | undefined, dueDate: string): string {
  const ref = completedAt && /^\d{4}-\d{2}/.test(completedAt) ? completedAt : dueDate || '';
  return ref.slice(0, 7);
}

function getOverallGoalProgressForList(goals: Goal[]): number {
  if (goals.length === 0) return 0;
  return Math.round(goals.reduce((acc, g) => acc + getGoalProgress(g), 0) / goals.length);
}

export function computeGoalStatusBreakdown(state: LifeOSState, range?: DateRange) {
  const list = range
    ? getScopedGoals(state, range).annual
    : state.goals.filter((g) => !g.archived && g.horizon !== 'multi_year');

  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;
  let missed = 0;
  for (const g of list) {
    const p = getGoalProgress(g);
    if (g.status === 'completed' || p === 100) completed++;
    else if (g.status === 'missed') missed++;
    else if (g.status === 'in_progress' || p > 0) inProgress++;
    else notStarted++;
  }
  return { completed, inProgress, notStarted, missed, total: list.length };
}

export function computeOverviewPerformance(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6 = 0
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const { annual, multiYear } = getScopedGoals(state, range);
  const goalAvg = getOverallGoalProgressForList(annual);
  const multiYearAvg = getOverallGoalProgressForList(multiYear);

  const tasksInPeriod = state.tasks.filter((tk) => isDateInRange(tk.date, range));
  const completedTasks = tasksInPeriod.filter((tk) => tk.completed).length;
  const taskRate =
    tasksInPeriod.length > 0 ? Math.round((completedTasks / tasksInPeriod.length) * 100) : null;

  const activeHabits = state.habits.filter((h) => !h.archived);
  const monthKeys = getPeriodMonths(period, state, weekStartsOn);
  const daysForHabits =
    range.start && range.end
      ? collectDaysInRange(range.start, range.end, 400)
      : monthKeys.flatMap((mk) => {
          const [y, m] = mk.split('-').map(Number);
          return getAllDaysForYear(y).filter((d) => d.startsWith(`${y}-${String(m).padStart(2, '0')}`));
        });

  const habitRate =
    activeHabits.length > 0 && daysForHabits.length > 0
      ? Math.round(
          activeHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, daysForHabits), 0) /
            activeHabits.length
        )
      : null;

  const components: Array<{ value: number; weight: number }> = [];
  if (annual.length > 0) components.push({ value: goalAvg, weight: 0.5 });
  if (taskRate !== null) components.push({ value: taskRate, weight: 0.25 });
  if (habitRate !== null) components.push({ value: habitRate, weight: 0.25 });

  const overall =
    components.length > 0
      ? Math.round(
          components.reduce((acc, c) => acc + c.value * c.weight, 0) /
            components.reduce((acc, c) => acc + c.weight, 0)
        )
      : 0;

  return {
    overall,
    goalAvg,
    multiYearAvg,
    annualCount: annual.length,
    multiYearCount: multiYear.length,
    taskRate: taskRate ?? 0,
    habitRate: habitRate ?? 0,
    hasData: components.length > 0 || multiYear.length > 0,
    completedTasks,
    totalTasks: tasksInPeriod.length,
  };
}

function collectDaysInRange(startISO: string, endISO: string, maxDays = 400): string[] {
  if (!isValidISODate(startISO) || !isValidISODate(endISO) || startISO > endISO) return [];
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  const out: string[] = [];
  let cur = start;
  let count = 0;
  while (cur <= end && count < maxDays) {
    const dt = new Date(cur);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    out.push(`${y}-${m}-${d}`);
    cur += 86400000;
    count++;
  }
  return out;
}

export function computeMonthlyOverviewSeries(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const monthKeys = getPeriodMonths(period, state, weekStartsOn);
  const spanYears = new Set(monthKeys.map((k) => k.slice(0, 4))).size;
  const includeYear = spanYears > 1;
  const activeGoals = state.goals.filter((g) => !g.archived && g.horizon !== 'multi_year');

  return monthKeys.map((mKey) => {
    const goalsDone = activeGoals.filter(
      (g) => (g.status === 'completed' || getGoalProgress(g) === 100) && getGoalCompletionMonth(g) === mKey
    ).length;
    const tasksDone = state.tasks.filter((tk) => tk.completed && tk.date.startsWith(mKey)).length;
    const habitsDone = state.habits.reduce(
      (acc, h) => acc + Object.entries(h.logs).filter(([d, v]) => v && d.startsWith(mKey)).length,
      0
    );
    const milestonesDone = state.goals.reduce(
      (acc, g) =>
        acc +
        (g.archived
          ? 0
          : g.milestones.filter(
              (m) => m.completed && getMilestoneMonth(m.completedAt, m.dueDate) === mKey
            ).length),
      0
    );
    return {
      key: mKey,
      month: formatMonthLabel(mKey, lang, 'short', includeYear),
      goals: goalsDone,
      tasks: tasksDone,
      habits: habitsDone,
      milestones: milestonesDone,
      total: goalsDone + tasksDone + habitsDone + milestonesDone,
    };
  });
}

export function computeProductivityTrend(
  state: LifeOSState,
  mode: 'weekly' | 'monthly' | 'quarterly',
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);

  if (mode === 'monthly') {
    return computeMonthlyOverviewSeries(state, period, weekStartsOn, lang).map((m) => ({
      label: m.month,
      score: m.tasks + m.milestones + m.goals * 3 + Math.round(m.habits / 2),
      tasks: m.tasks,
      habits: m.habits,
      goals: m.goals,
    }));
  }

  if (mode === 'quarterly') {
    const monthly = computeMonthlyOverviewSeries(state, period, weekStartsOn, lang);
    const yearsInPeriod = Array.from(new Set(monthly.map((m) => Number(m.key.slice(0, 4))))).sort(
      (a, b) => a - b
    );
    const multiYear = yearsInPeriod.length > 1;
    const rows: Array<{ label: string; score: number; tasks: number; habits: number; goals: number }> = [];
    for (const y of yearsInPeriod) {
      for (const q of getYearQuarters(y)) {
        const slice = monthly.filter((m) => q.months.includes(m.key));
        if (slice.length === 0) continue;
        const tasks = slice.reduce((a, b) => a + b.tasks, 0);
        const habits = slice.reduce((a, b) => a + b.habits, 0);
        const goals = slice.reduce((a, b) => a + b.goals, 0);
        const milestones = slice.reduce((a, b) => a + b.milestones, 0);
        rows.push({
          label: multiYear ? q.key : q.id,
          score: tasks + milestones + goals * 3 + Math.round(habits / 2),
          tasks,
          habits,
          goals,
        });
      }
    }
    return rows;
  }

  // Weekly buckets with year-qualified ISO week labels (e.g., 2027-W01)
  const weekMap = new Map<string, { tasks: number; habits: number; milestones: number }>();
  const add = (iso: string | undefined, key: 'tasks' | 'habits' | 'milestones') => {
    if (!iso || !isValidISODate(iso.slice(0, 10))) return;
    const day = iso.slice(0, 10);
    if (!isDateInRange(day, range)) return;
    const wk = getISOWeekLabel(day);
    const e = weekMap.get(wk) || { tasks: 0, habits: 0, milestones: 0 };
    e[key]++;
    weekMap.set(wk, e);
  };

  for (const tk of state.tasks) {
    if (tk.completed) add(tk.date, 'tasks');
  }
  for (const h of state.habits) {
    for (const [d, v] of Object.entries(h.logs)) {
      if (v) add(d, 'habits');
    }
  }
  for (const g of state.goals) {
    if (g.archived) continue;
    for (const m of g.milestones) {
      if (m.completed) add(m.completedAt || m.dueDate, 'milestones');
    }
  }

  const keys = Array.from(weekMap.keys()).sort();
  if (keys.length === 0) return [];
  const multiYear = new Set(keys.map((k) => k.slice(0, 4))).size > 1;
  return keys.map((wk) => {
    const e = weekMap.get(wk)!;
    return {
      label: multiYear ? wk : wk.slice(5),
      score: e.tasks + e.milestones + Math.round(e.habits / 2),
      tasks: e.tasks,
      habits: e.habits,
      goals: e.milestones,
    };
  });
}

export function computeLifeCategoryBreakdown(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
): DonutDatum[] {
  const range = resolvePeriodRange(period, weekStartsOn);
  const { allInRange } = getScopedGoals(state, range);
  const projects = state.projects.filter((p) => isProjectInRange(p, range));
  const englishLogs = state.englishLogs.filter((l) => isDateInRange(l.date, range));
  const txs = state.transactions.filter((tx) => isDateInRange(tx.date, range));
  const workouts = state.workouts.filter((w) => isDateInRange(w.date, range));
  const sleeps = state.sleepLogs.filter((s) => isDateInRange(s.date, range));

  const careerScore =
    allInRange.filter((g) => g.category === 'career').reduce((a, g) => a + getGoalProgress(g), 0) +
    state.careerPlans.reduce((a, c) => a + c.progress, 0) +
    state.roadmapItems.filter((r) => r.track === 'financial_research' && r.status === 'completed').length * 25;

  const englishScore =
    englishLogs.reduce((a, l) => a + l.minutes, 0) +
    state.roadmapItems.filter((r) => r.track === 'english' && r.status === 'completed').length * 60;

  const businessScore =
    allInRange.filter((g) => g.category === 'business').reduce((a, g) => a + getGoalProgress(g), 0) +
    projects.reduce((a, p) => a + getProjectProgress(p), 0);

  const financeScore =
    allInRange.filter((g) => g.category === 'finance').reduce((a, g) => a + getGoalProgress(g), 0) +
    txs.length * 10 +
    state.savingsGoals.reduce(
      (a, s) => a + Math.min(100, Math.round((s.currentAmount / Math.max(1, s.targetAmount)) * 100)),
      0
    );

  const healthScore =
    allInRange.filter((g) => g.category === 'health').reduce((a, g) => a + getGoalProgress(g), 0) +
    workouts.length * 15 +
    sleeps.length * 10;

  const personalScore =
    allInRange
      .filter(
        (g) =>
          g.category === 'personal' ||
          g.category === 'mindset' ||
          g.category === 'relationships' ||
          g.category === 'learning'
      )
      .reduce((a, g) => a + getGoalProgress(g), 0) +
    state.books.filter((b) => b.status === 'finished').length * 40;

  return [
    { name: categoryLabels.career[lang], value: Math.round(careerScore), color: CHART_COLORS.blue },
    { name: lang === 'ar' ? 'الإنجليزية' : 'English', value: Math.round(englishScore), color: CHART_COLORS.cyan },
    { name: categoryLabels.business[lang], value: Math.round(businessScore), color: CHART_COLORS.violet },
    { name: categoryLabels.finance[lang], value: Math.round(financeScore), color: CHART_COLORS.emerald },
    { name: categoryLabels.health[lang], value: Math.round(healthScore), color: CHART_COLORS.rose },
    { name: lang === 'ar' ? 'التطور الشخصي' : 'Personal Growth', value: Math.round(personalScore), color: CHART_COLORS.amber },
  ];
}

export function computeCategoryRadialStats(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const { allInRange } = getScopedGoals(state, range);
  const projects = state.projects.filter((p) => isProjectInRange(p, range));
  const avg = (vals: number[]) =>
    vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;

  const catAvg = (cats: GoalCategory[]) => {
    const items = allInRange.filter((g) => cats.includes(g.category)).map(getGoalProgress);
    return items.length > 0 ? avg(items) : null;
  };

  const txs = state.transactions.filter((tx) => isDateInRange(tx.date, range));
  const inc = txs.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const exp = txs.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const finPct = inc > 0 ? Math.max(0, Math.min(100, Math.round(((inc - exp) / inc) * 100))) : catAvg(['finance']);

  const finRoad = state.roadmapItems.filter((r) => r.track === 'financial_research');
  const finRoadPct =
    finRoad.length > 0
      ? Math.round((finRoad.filter((r) => r.status === 'completed').length / finRoad.length) * 100)
      : null;

  const engDays = new Set(state.englishLogs.filter((l) => isDateInRange(l.date, range)).map((l) => l.date)).size;
  const careerVal = catAvg(['career']) ?? finRoadPct ?? 0;
  const businessVal = projects.length > 0 ? avg(projects.map(getProjectProgress)) : catAvg(['business']) ?? 0;
  const activeHabits = state.habits.filter((h) => !h.archived);
  const healthVal =
    catAvg(['health']) ??
    (state.workouts.filter((w) => isDateInRange(w.date, range)).length > 0
      ? Math.min(100, state.workouts.filter((w) => isDateInRange(w.date, range)).length * 5)
      : activeHabits.length > 0
      ? avg(
          activeHabits.map((h) =>
            getHabitConsistencyForDates(
              h,
              Object.keys(h.logs).filter((d) => isDateInRange(d, range))
            )
          )
        )
      : 0);
  const personalVal =
    catAvg(['personal', 'mindset', 'relationships', 'learning']) ??
    (state.books.length > 0
      ? Math.round((state.books.filter((b) => b.status === 'finished').length / state.books.length) * 100)
      : 0);

  return [
    { label: categoryLabels.career[lang], value: careerVal, color: CHART_COLORS.blue },
    { label: lang === 'ar' ? 'الإنجليزية' : 'English', value: Math.min(100, engDays * 5), color: CHART_COLORS.cyan },
    { label: categoryLabels.business[lang], value: businessVal, color: CHART_COLORS.violet },
    { label: categoryLabels.finance[lang], value: finPct ?? 0, color: CHART_COLORS.emerald },
    { label: categoryLabels.health[lang], value: healthVal, color: CHART_COLORS.rose },
    { label: lang === 'ar' ? 'التطور' : 'Growth', value: personalVal, color: CHART_COLORS.amber },
  ];
}

export function computeGoalAnalytics(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const { allInRange, annual, multiYear } = getScopedGoals(state, range);

  const byCatMap = new Map<GoalCategory, { sum: number; count: number }>();
  for (const g of allInRange) {
    const e = byCatMap.get(g.category) || { sum: 0, count: 0 };
    e.sum += getGoalProgress(g);
    e.count++;
    byCatMap.set(g.category, e);
  }
  const byCategory = Array.from(byCatMap.entries()).map(([cat, { sum, count }], idx) => ({
    name: categoryLabels[cat][lang],
    progress: Math.round(sum / count),
    count,
    color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
  }));

  const targetYear = period.year;
  const byQuarter = getYearQuarters(targetYear).map((q) => {
    const qGoals = annual.filter((g) => g.targetDate >= q.start && g.targetDate <= q.end);
    const avg =
      qGoals.length > 0
        ? Math.round(qGoals.reduce((a, g) => a + getGoalProgress(g), 0) / qGoals.length)
        : 0;
    return {
      quarter: q.id,
      progress: avg,
      completed: qGoals.filter((g) => g.status === 'completed' || getGoalProgress(g) === 100).length,
      total: qGoals.length,
    };
  });

  const months = getPeriodMonths(period, state, weekStartsOn);
  const includeYear = new Set(months.map((m) => m.slice(0, 4))).size > 1;
  const monthlyTrend = months.map((mKey) => ({
    month: formatMonthLabel(mKey, lang, 'short', includeYear),
    completed: annual.filter(
      (g) => (g.status === 'completed' || getGoalProgress(g) === 100) && getGoalCompletionMonth(g) === mKey
    ).length,
    milestones: allInRange.reduce(
      (acc, g) =>
        acc +
        g.milestones.filter((m) => m.completed && getMilestoneMonth(m.completedAt, m.dueDate) === mKey).length,
      0
    ),
  }));

  const totalMilestones = allInRange.reduce((a, g) => a + g.milestones.length, 0);
  const doneMilestones = allInRange.reduce(
    (a, g) => a + g.milestones.filter((m) => m.completed).length,
    0
  );

  const priorityCounts = {
    high: allInRange.filter((g) => g.priority === 'high').length,
    medium: allInRange.filter((g) => g.priority === 'medium').length,
    low: allInRange.filter((g) => g.priority === 'low').length,
  };

  return {
    byCategory,
    byQuarter,
    monthlyTrend,
    totalMilestones,
    doneMilestones,
    priorityCounts,
    annualCount: annual.length,
    multiYearCount: multiYear.length,
  };
}

export function computeMultiYearGoalTimeline(state: LifeOSState) {
  return state.goals
    .filter((g) => !g.archived && g.horizon === 'multi_year')
    .map((g) => {
      const startISO = getGoalStartISO(g) || g.targetDate;
      const startYear = Number((startISO || '').slice(0, 4)) || g.year || new Date().getFullYear();
      const endYear = Number((g.targetDate || '').slice(0, 4)) || startYear;
      return {
        id: g.id,
        title: g.title,
        category: g.category,
        startYear,
        endYear: Math.max(startYear, endYear),
        spanYears: Math.max(1, endYear - startYear + 1),
        progress: getGoalProgress(g),
        status: g.status,
      };
    })
    .sort((a, b) => a.startYear - b.startYear || a.endYear - b.endYear);
}

export function computeFinanceAnalytics(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const months = getPeriodMonths(period, state, weekStartsOn);
  const includeYear = new Set(months.map((m) => m.slice(0, 4))).size > 1;

  let cumulative = 0;
  const monthly = months.map((mKey) => {
    const income = roundCurrency(
      state.transactions
        .filter((tx) => tx.date.startsWith(mKey) && isDateInRange(tx.date, range) && tx.type === 'income')
        .reduce((a, b) => a + b.amount, 0)
    );
    const expense = roundCurrency(
      state.transactions
        .filter((tx) => tx.date.startsWith(mKey) && isDateInRange(tx.date, range) && tx.type === 'expense')
        .reduce((a, b) => a + b.amount, 0)
    );
    const net = roundCurrency(income - expense);
    cumulative = roundCurrency(cumulative + net);
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;
    return {
      key: mKey,
      month: formatMonthLabel(mKey, lang, 'short', includeYear),
      income,
      expense,
      net,
      cumulative,
      savingsRate,
    };
  });

  const expenseMap = new Map<string, number>();
  for (const tx of state.transactions) {
    if (!isDateInRange(tx.date, range) || tx.type !== 'expense') continue;
    expenseMap.set(tx.category, roundCurrency((expenseMap.get(tx.category) || 0) + tx.amount));
  }
  const expenseCategories: DonutDatum[] = Array.from(expenseMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], idx) => ({
      name,
      value,
      color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
    }));

  const totalSavingsTarget = roundCurrency(state.savingsGoals.reduce((a, s) => a + s.targetAmount, 0));
  const totalSavingsCurrent = roundCurrency(state.savingsGoals.reduce((a, s) => a + s.currentAmount, 0));

  return {
    monthly,
    expenseCategories,
    totalSavingsTarget,
    totalSavingsCurrent,
    savingsRemaining: roundCurrency(Math.max(0, totalSavingsTarget - totalSavingsCurrent)),
  };
}

export function computeCareerAnalytics(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const finItems = state.roadmapItems.filter((r) => r.track === 'financial_research');
  const finCompleted = finItems.filter((r) => r.status === 'completed').length;
  const finInProgress = finItems.filter((r) => r.status === 'in_progress').length;
  const finNotStarted = finItems.filter((r) => r.status === 'not_started').length;

  const filteredLogs = state.englishLogs.filter((l) => isDateInRange(l.date, range));
  const skillOrder = ['reading', 'listening', 'speaking', 'writing', 'vocabulary'] as const;
  const skillNames: Record<(typeof skillOrder)[number], string> = {
    reading: lang === 'ar' ? 'القراءة' : 'Reading',
    listening: lang === 'ar' ? 'الاستماع' : 'Listening',
    speaking: lang === 'ar' ? 'المحادثة' : 'Speaking',
    writing: lang === 'ar' ? 'الكتابة' : 'Writing',
    vocabulary: lang === 'ar' ? 'المفردات' : 'Vocabulary',
  };
  const engSkillBreakdown: DonutDatum[] = skillOrder.map((sk, idx) => ({
    name: skillNames[sk],
    value: filteredLogs.filter((l) => l.skill === sk).reduce((a, l) => a + l.minutes, 0),
    color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
  }));

  const courseDone = state.courses.reduce((a, c) => a + Math.min(c.completedModules, c.totalModules), 0);
  const courseTotal = state.courses.reduce((a, c) => a + c.totalModules, 0);
  const coursePct = courseTotal > 0 ? Math.round((courseDone / courseTotal) * 100) : 0;

  const months = getPeriodMonths(period, state, weekStartsOn);
  const includeYear = new Set(months.map((m) => m.slice(0, 4))).size > 1;
  const monthlyEnglishHours = months.map((mKey) => {
    const mins = filteredLogs
      .filter((l) => l.date.startsWith(mKey))
      .reduce((a, l) => a + l.minutes, 0);
    return {
      month: formatMonthLabel(mKey, lang, 'short', includeYear),
      hours: Math.round((mins / 60) * 10) / 10,
    };
  });

  const skillsMatrix = state.skills.map((s) => ({
    name: s.name,
    current: s.currentLevel,
    target: s.targetLevel,
  }));

  return {
    finCompleted,
    finInProgress,
    finNotStarted,
    finTotal: finItems.length,
    engSkillBreakdown,
    courseDone,
    courseTotal,
    coursePct,
    monthlyEnglishHours,
    skillsMatrix,
  };
}

export function computeHealthAnalytics(
  state: LifeOSState,
  period: PeriodFilter,
  weekStartsOn: 0 | 1 | 6,
  lang: Language
) {
  const range = resolvePeriodRange(period, weekStartsOn);
  const months = getPeriodMonths(period, state, weekStartsOn);
  const includeYear = new Set(months.map((m) => m.slice(0, 4))).size > 1;

  const monthly = months.map((mKey) => {
    const wks = state.workouts.filter((w) => w.date.startsWith(mKey) && isDateInRange(w.date, range));
    const minutes = wks.reduce((a, w) => a + w.durationMinutes, 0);
    const sleeps = state.sleepLogs.filter((s) => s.date.startsWith(mKey) && isDateInRange(s.date, range));
    const avgSleep =
      sleeps.length > 0
        ? Math.round((sleeps.reduce((a, s) => a + s.hours, 0) / sleeps.length) * 10) / 10
        : 0;
    const routineChecks = state.routines.reduce(
      (a, r) =>
        a +
        Object.entries(r.completedDates).filter(([d, v]) => v && d.startsWith(mKey) && isDateInRange(d, range))
          .length,
      0
    );
    return {
      month: formatMonthLabel(mKey, lang, 'short', includeYear),
      workouts: wks.length,
      minutes,
      avgSleep,
      routines: routineChecks,
    };
  });

  const readingBreakdown: DonutDatum[] = [
    {
      name: lang === 'ar' ? 'مكتمل' : 'Finished',
      value: state.books.filter((b) => b.status === 'finished').length,
      color: CHART_COLORS.emerald,
    },
    {
      name: lang === 'ar' ? 'قيد القراءة' : 'Reading',
      value: state.books.filter((b) => b.status === 'reading').length,
      color: CHART_COLORS.blue,
    },
    {
      name: lang === 'ar' ? 'للقراءة' : 'To read',
      value: state.books.filter((b) => b.status === 'to_read').length,
      color: CHART_COLORS.slate,
    },
  ];

  return { monthly, readingBreakdown };
}

export function computeActivityHeatmap(
  state: LifeOSState,
  year: number,
  weekStartsOn: 0 | 1 | 6 = 0
): {
  days: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }>;
  leadingBlanks: number;
  totalActions: number;
  activeDays: number;
} {
  const allDays = getAllDaysForYear(year);
  const counts = new Map<string, number>();
  const bump = (iso: string | undefined) => {
    if (!iso || !iso.startsWith(`${year}-`)) return;
    const d = iso.slice(0, 10);
    counts.set(d, (counts.get(d) || 0) + 1);
  };

  for (const tk of state.tasks) {
    if (tk.completed) bump(tk.date);
  }
  for (const h of state.habits) {
    for (const [d, v] of Object.entries(h.logs)) {
      if (v) bump(d);
    }
  }
  for (const w of state.workouts) bump(w.date);
  for (const e of state.englishLogs) bump(e.date);

  const maxCount = Math.max(1, ...Array.from(counts.values()));
  let totalActions = 0;
  let activeDays = 0;
  const days = allDays.map((date) => {
    const count = counts.get(date) || 0;
    totalActions += count;
    if (count > 0) activeDays++;
    const ratio = count / maxCount;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
    return { date, count, level };
  });

  const jan1Dow = new Date(year, 0, 1).getDay();
  const leadingBlanks = (jan1Dow - weekStartsOn + 7) % 7;

  return { days, leadingBlanks, totalActions, activeDays };
}

export interface YearComparisonRow {
  year: number;
  range: DateRange;
  goalsCompleted: number;
  goalsTotal: number;
  goalCompletionPct: number | null;
  tasksCompleted: number;
  tasksTotal: number;
  habitConsistencyPct: number | null;
  habitChecks: number;
  learningHours: number;
  workoutMinutes: number;
  avgSleep: number | null;
  booksFinished: number;
  projectsCompleted: number;
  income: number;
  expenses: number;
  netCashflow: number;
  monthlyTasksAndGoals: number[];
}

export function calcPctDelta(current: number, baseline: number): number | null {
  if (!Number.isFinite(baseline) || baseline === 0) return null;
  return Math.round(((current - baseline) / Math.abs(baseline)) * 1000) / 10;
}

export function computeYearOverYearComparison(
  state: LifeOSState,
  years: number[],
  basis: 'full_year' | 'ytd',
  cutoffMMDD: string,
  lang: Language
): {
  rows: YearComparisonRow[];
  monthlySeries: Array<Record<string, string | number>>;
} {
  const safeCutoff = /^\d{2}-\d{2}$/.test(cutoffMMDD) ? cutoffMMDD : '12-31';
  const sortedYears = Array.from(new Set(years)).sort((a, b) => a - b);

  const rows: YearComparisonRow[] = sortedYears.map((y) => {
    const start = `${y}-01-01`;
    let end = basis === 'ytd' ? `${y}-${safeCutoff}` : `${y}-12-31`;
    if (!isValidISODate(end)) {
      // Handle 02-29 in non-leap years gracefully -> clamp to 02-28
      end = safeCutoff === '02-29' ? `${y}-02-28` : `${y}-12-31`;
    }
    const range: DateRange = { start, end };

    const { annual } = getScopedGoals(state, range);
    const goalsCompleted = annual.filter(
      (g) => g.status === 'completed' || getGoalProgress(g) === 100
    ).length;
    const goalCompletionPct =
      annual.length > 0 ? Math.round((goalsCompleted / annual.length) * 100) : null;

    const tasks = state.tasks.filter((tk) => isDateInRange(tk.date, range));
    const tasksCompleted = tasks.filter((tk) => tk.completed).length;

    const yearDays = collectDaysInRange(start, end, 370);
    const activeHabits = state.habits.filter((h) => !h.archived);
    const habitChecks = state.habits.reduce(
      (acc, h) => acc + Object.entries(h.logs).filter(([d, v]) => v && isDateInRange(d, range)).length,
      0
    );
    const habitConsistencyPct =
      activeHabits.length > 0 && yearDays.length > 0
        ? Math.round(
            activeHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, yearDays), 0) /
              activeHabits.length
          )
        : null;

    const engMins = state.englishLogs
      .filter((l) => isDateInRange(l.date, range))
      .reduce((a, l) => a + l.minutes, 0);
    const roadHrs = state.roadmapItems
      .filter((r) => isDateInRange(r.dueDate, range))
      .reduce((a, r) => a + r.hoursSpent, 0);
    const learningHours = Math.round((engMins / 60 + roadHrs) * 10) / 10;

    const workoutMinutes = state.workouts
      .filter((w) => isDateInRange(w.date, range))
      .reduce((a, w) => a + w.durationMinutes, 0);

    const sleeps = state.sleepLogs.filter((s) => isDateInRange(s.date, range));
    const avgSleep =
      sleeps.length > 0
        ? Math.round((sleeps.reduce((a, s) => a + s.hours, 0) / sleeps.length) * 10) / 10
        : null;

    const booksFinished = state.books.filter(
      (b) => b.status === 'finished' && (b.finishedAt ? isDateInRange(b.finishedAt, range) : false)
    ).length;

    const projectsCompleted = state.projects.filter(
      (p) => p.status === 'completed' && isProjectInRange(p, range)
    ).length;

    const txs = state.transactions.filter((tx) => isDateInRange(tx.date, range));
    const income = roundCurrency(
      txs.filter((tx) => tx.type === 'income').reduce((a, tx) => a + tx.amount, 0)
    );
    const expenses = roundCurrency(
      txs.filter((tx) => tx.type === 'expense').reduce((a, tx) => a + tx.amount, 0)
    );
    const netCashflow = roundCurrency(income - expenses);

    const monthlyTasksAndGoals = getYearMonths(y).map((mk) => {
      const tDone = tasks.filter((tk) => tk.completed && tk.date.startsWith(mk)).length;
      const gDone = annual.filter(
        (g) => (g.status === 'completed' || getGoalProgress(g) === 100) && getGoalCompletionMonth(g) === mk
      ).length;
      const hDone = state.habits.reduce(
        (acc, h) => acc + Object.entries(h.logs).filter(([d, v]) => v && d.startsWith(mk) && isDateInRange(d, range)).length,
        0
      );
      return tDone + gDone * 3 + Math.round(hDone / 2);
    });

    return {
      year: y,
      range,
      goalsCompleted,
      goalsTotal: annual.length,
      goalCompletionPct,
      tasksCompleted,
      tasksTotal: tasks.length,
      habitConsistencyPct,
      habitChecks,
      learningHours,
      workoutMinutes,
      avgSleep,
      booksFinished,
      projectsCompleted,
      income,
      expenses,
      netCashflow,
      monthlyTasksAndGoals,
    };
  });

  const sampleMonths = getYearMonths(sortedYears[0] || new Date().getFullYear());
  const monthlySeries = sampleMonths.map((mk, idx) => {
    const point: Record<string, string | number> = {
      month: formatMonthLabel(mk, lang, 'short', false),
    };
    for (const r of rows) {
      point[String(r.year)] = r.monthlyTasksAndGoals[idx] || 0;
    }
    return point;
  });

  return { rows, monthlySeries };
}

export function computeWeekdayFrequency(
  dates: string[],
  lang: Language,
  weekStartsOn: 0 | 1 | 6 = 0
): Array<{ dayIndex: number; label: string; count: number }> {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const iso of dates) {
    if (!isValidISODate(iso)) continue;
    const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
    counts[dow] += 1;
  }
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
  const orderedIndices = Array.from({ length: 7 }, (_, i) => (weekStartsOn + i) % 7);
  return orderedIndices.map((dayIndex) => ({
    dayIndex,
    // 2023-01-01 was a Sunday (UTC day 0)
    label: fmt.format(new Date(Date.UTC(2023, 0, 1 + dayIndex))),
    count: counts[dayIndex],
  }));
}

export function computeQuarterRadialRings(
  state: LifeOSState,
  year: number
): Array<{ key: string; label: string; value: number; color: string; detail: string }> {
  const quarterColors = [
    CHART_COLORS.cyan,
    CHART_COLORS.violet,
    CHART_COLORS.emerald,
    CHART_COLORS.amber,
  ];
  return getYearQuarters(year).map((q, idx) => {
    const qRange: DateRange = { start: q.start, end: q.end };
    const { annual } = getScopedGoals(state, qRange);
    const goalPct =
      annual.length > 0
        ? Math.round(annual.reduce((a, g) => a + getGoalProgress(g), 0) / annual.length)
        : 0;
    const tasks = state.tasks.filter((tk) => isDateInRange(tk.date, qRange));
    const taskPct =
      tasks.length > 0
        ? Math.round((tasks.filter((tk) => tk.completed).length / tasks.length) * 100)
        : 0;
    const hasGoals = annual.length > 0;
    const hasTasks = tasks.length > 0;
    const value =
      hasGoals && hasTasks
        ? Math.round(goalPct * 0.6 + taskPct * 0.4)
        : hasGoals
        ? goalPct
        : hasTasks
        ? taskPct
        : 0;
    return {
      key: `Q${idx + 1}`,
      label: `Q${idx + 1}`,
      value,
      color: quarterColors[idx],
      detail: `${annual.length}G · ${tasks.length}T`,
    };
  });
}

export function computeIncomeExpenseButterfly(
  state: LifeOSState,
  period: PeriodFilter,
  lang: Language,
  weekStartsOn: 0 | 1 | 6 = 0
): Array<{ key: string; label: string; left: number; right: number }> {
  const range = resolvePeriodRange(period, weekStartsOn);
  const txs = state.transactions.filter((tx) => isDateInRange(tx.date, range));
  const months = getPeriodMonths(period, state);
  const multiYear = period.mode === 'all_time' || period.mode === 'custom';
  return months.map((mk) => {
    const mTxs = txs.filter((tx) => tx.date.startsWith(mk));
    const income = roundCurrency(
      mTxs.filter((tx) => tx.type === 'income').reduce((a, tx) => a + tx.amount, 0)
    );
    const expenses = roundCurrency(
      mTxs.filter((tx) => tx.type === 'expense').reduce((a, tx) => a + tx.amount, 0)
    );
    return {
      key: mk,
      label: formatMonthLabel(mk, lang, 'short', multiYear),
      left: income,
      right: expenses,
    };
  }).filter((row) => row.left > 0 || row.right > 0);
}

