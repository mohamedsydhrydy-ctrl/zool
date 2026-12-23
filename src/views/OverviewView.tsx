import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Circle,
  Plus,
  Calendar,
  Target,
  CheckSquare,
  Wallet,
  Briefcase,
  GitCompare,
} from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { categoryLabels, priorityLabels } from '../i18n/translations';
import {
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  generateId,
  getGoalProgress,
  getHabitConsistencyForDates,
  getMonthDays,
  getTaskCompletionRate,
  getUpcomingDeadlines,
  getWeekDates,
  roundCurrency,
} from '../utils/dateAndStats';
import {
  computeActivityHeatmap,
  computeCategoryRadialStats,
  computeFinanceAnalytics,
  computeGoalStatusBreakdown,
  computeLifeCategoryBreakdown,
  computeMonthlyOverviewSeries,
  computeOverviewPerformance,
  computeProductivityTrend,
  computeQuarterRadialRings,
  getScopedGoals,
} from '../utils/analytics';
import { formatPeriodLabel, isDateInRange, isProjectInRange } from '../utils/period';
import { GoalCategory } from '../types';
import { Button, ProgressBar, SegmentedTabs, StatusTag } from '../components/ui';
import {
  CATEGORY_SERIES_COLORS,
  CHART_COLORS,
  ChartCard,
  DonutChartCard,
  DonutDatum,
  RadialGauge,
} from '../components/charts/AnalyticsCharts';
import {
  ActivityHeatmapPanel,
  ConcentricRadialRings,
  DualGradientBarCard,
  GradientAreaChartCard,
  KpiSparklineCard,
  RankedMetricTable,
} from '../components/charts/AdvancedCharts';

export function OverviewView() {
  const {
    state,
    t,
    period,
    setPeriod,
    periodRange,
    activeYear,
    selectedDate,
    setSelectedDate,
    setActiveSection,
    updateState,
    showToast,
  } = useLifeOS();
  const [quickTask, setQuickTask] = useState('');
  const [trendMode, setTrendMode] = useState<'weekly' | 'monthly' | 'quarterly'>('monthly');
  const [goalStatusFilter, setGoalStatusFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [selectedQuarterKey, setSelectedQuarterKey] = useState<string | null>(null);

  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const weekStartsOn = state.settings.weekStartsOn;
  const periodLabel = formatPeriodLabel(period, lang, weekStartsOn);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    const base = h < 12 ? t.welcomeMorning : h < 18 ? t.welcomeAfternoon : t.welcomeEvening;
    return state.settings.userName ? `${base}, ${state.settings.userName}` : base;
  }, [state.settings.userName, t]);

  const scopedGoals = useMemo(() => getScopedGoals(state, periodRange), [state, periodRange]);
  const goalStatus = useMemo(
    () => computeGoalStatusBreakdown(state, periodRange),
    [state, periodRange]
  );
  const perf = useMemo(
    () => computeOverviewPerformance(state, period, weekStartsOn),
    [state, period, weekStartsOn]
  );

  const dayTasks = useMemo(
    () => state.tasks.filter((tk) => tk.date === selectedDate),
    [state.tasks, selectedDate]
  );
  const dayTasksDone = useMemo(() => dayTasks.filter((tk) => tk.completed).length, [dayTasks]);

  const weekDates = useMemo(
    () => getWeekDates(selectedDate, weekStartsOn),
    [selectedDate, weekStartsOn]
  );
  const weekTasks = useMemo(
    () => state.tasks.filter((tk) => weekDates.includes(tk.date)),
    [state.tasks, weekDates]
  );
  const weeklyRate = useMemo(() => getTaskCompletionRate(weekTasks), [weekTasks]);

  const selectedMonthKey = selectedDate.slice(0, 7);
  const monthTasks = useMemo(
    () => state.tasks.filter((tk) => tk.date.startsWith(selectedMonthKey)),
    [state.tasks, selectedMonthKey]
  );
  const monthlyRate = useMemo(() => getTaskCompletionRate(monthTasks), [monthTasks]);

  const monthlySeries = useMemo(
    () => computeMonthlyOverviewSeries(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );

  const trendSeries = useMemo(
    () => computeProductivityTrend(state, trendMode, period, weekStartsOn, lang),
    [state, trendMode, period, weekStartsOn, lang]
  );

  const lifeCategoryData = useMemo(
    () => computeLifeCategoryBreakdown(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );

  const radialStats = useMemo(
    () => computeCategoryRadialStats(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );

  const quarterRings = useMemo(
    () => computeQuarterRadialRings(state, activeYear),
    [state, activeYear]
  );

  const finAnalytics = useMemo(
    () => computeFinanceAnalytics(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );

  const heatmap = useMemo(
    () => computeActivityHeatmap(state, activeYear, weekStartsOn),
    [state, activeYear, weekStartsOn]
  );

  const categoryProgress = useMemo(() => {
    const map = new Map<GoalCategory, { sum: number; count: number }>();
    for (const g of scopedGoals.allInRange) {
      const entry = map.get(g.category) || { sum: 0, count: 0 };
      entry.sum += getGoalProgress(g);
      entry.count += 1;
      map.set(g.category, entry);
    }
    return Array.from(map.entries())
      .map(([cat, { sum, count }]) => ({ category: cat, avg: Math.round(sum / count), count }))
      .sort((a, b) => b.avg - a.avg);
  }, [scopedGoals.allInRange]);

  const deadlines = useMemo(
    () => getUpcomingDeadlines(state, selectedDate, 6, periodRange.end || undefined),
    [state, selectedDate, periodRange.end]
  );

  const activeHabits = useMemo(() => state.habits.filter((h) => !h.archived), [state.habits]);
  const avgHabitConsistency = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    const [yy, mm] = selectedMonthKey.split('-').map(Number);
    const days = getMonthDays(yy || activeYear, (mm || 1) - 1);
    const total = activeHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, days), 0);
    return Math.round(total / activeHabits.length);
  }, [activeHabits, selectedMonthKey, activeYear]);

  const periodTxs = useMemo(
    () => state.transactions.filter((tx) => isDateInRange(tx.date, periodRange)),
    [state.transactions, periodRange]
  );

  const netCashflow = useMemo(() => {
    const inc = periodTxs.filter((tx) => tx.type === 'income').reduce((acc, tx) => acc + tx.amount, 0);
    const exp = periodTxs.filter((tx) => tx.type === 'expense').reduce((acc, tx) => acc + tx.amount, 0);
    return roundCurrency(inc - exp);
  }, [periodTxs]);

  const activeProjects = useMemo(
    () => state.projects.filter((p) => p.status !== 'completed' && isProjectInRange(p, periodRange)),
    [state.projects, periodRange]
  );

  const filteredGoalsPreview = useMemo(() => {
    if (!goalStatusFilter) return [];
    return scopedGoals.annual.filter((g) => {
      const p = getGoalProgress(g);
      if (goalStatusFilter === 'completed') return g.status === 'completed' || p === 100;
      if (goalStatusFilter === 'in_progress') return g.status === 'in_progress' && p < 100;
      if (goalStatusFilter === 'not_started') return g.status === 'not_started' && p === 0;
      if (goalStatusFilter === 'missed') return g.status === 'missed';
      return true;
    });
  }, [goalStatusFilter, scopedGoals.annual]);

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTask.trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      tasks: [
        {
          id: generateId('task'),
          title,
          notes: '',
          date: selectedDate,
          dueDate: selectedDate,
          priority: 'medium',
          category: 'personal',
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.tasks,
      ],
    }));
    setQuickTask('');
    showToast(t.saved);
  };

  const toggleTask = (id: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((tk) =>
        tk.id === id
          ? {
              ...tk,
              completed: !tk.completed,
              completedAt: !tk.completed ? new Date().toISOString() : undefined,
            }
          : tk
      ),
    }));
  };

  const goalDonutData: DonutDatum[] = [
    { key: 'completed', name: t.completed, value: goalStatus.completed, color: CHART_COLORS.emerald },
    { key: 'in_progress', name: t.inProgress, value: goalStatus.inProgress, color: CHART_COLORS.violet },
    { key: 'not_started', name: t.notStarted, value: goalStatus.notStarted, color: CHART_COLORS.slate },
    ...(goalStatus.missed > 0
      ? [{ key: 'missed', name: t.missed, value: goalStatus.missed, color: CHART_COLORS.rose }]
      : []),
  ];

  // Sparkline series derived strictly from real period data
  const goalsSpark = useMemo(() => monthlySeries.map((m) => m.goals), [monthlySeries]);
  const tasksSpark = useMemo(() => monthlySeries.map((m) => m.tasks), [monthlySeries]);
  const habitsSpark = useMemo(() => monthlySeries.map((m) => m.habits), [monthlySeries]);
  const cashSpark = useMemo(
    () => finAnalytics.monthly.map((m) => roundCurrency(m.income - m.expense)),
    [finAnalytics.monthly]
  );

  const rankedRows = useMemo(
    () =>
      categoryProgress.map((cp, idx) => ({
        id: cp.category,
        label: categoryLabels[cp.category][lang],
        subtitle: `${cp.count} ${t.goalsCount}`,
        metric: `${cp.avg}%`,
        status: cp.avg >= 75 ? t.completed : cp.avg > 0 ? t.inProgress : t.notStarted,
        statusTone: (cp.avg >= 75 ? 'emerald' : cp.avg > 0 ? 'violet' : 'neutral') as
          | 'emerald'
          | 'violet'
          | 'neutral',
        color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
      })),
    [categoryProgress, lang, t]
  );

  const handleQuarterSelect = (key: string | null) => {
    setSelectedQuarterKey(key);
    if (!key) return;
    const qNum = Number(key.replace('Q', '')) as 1 | 2 | 3 | 4;
    if (qNum >= 1 && qNum <= 4) {
      setPeriod({ ...period, mode: 'quarter', year: activeYear, quarter: qNum });
    }
  };

  return (
    <div className="space-y-5">
      {/* Greeting Command Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            {greeting}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t.welcomeSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-subtle text-xs text-[var(--text-secondary)] min-h-[40px]">
            <Calendar className="w-3.5 h-3.5 text-[var(--brand-violet-text)]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="bg-transparent text-[var(--text-primary)] font-data text-xs focus:outline-none"
            />
          </label>
          <Button variant="secondary" onClick={() => setActiveSection('compare')}>
            <GitCompare className="w-4 h-4" />
            {t.openCompare}
          </Button>
          <Button onClick={() => setActiveSection('goals')}>
            <Plus className="w-4 h-4" />
            {t.quickAddGoal}
          </Button>
        </div>
      </div>

      {/* Row 1: 4 Bento KPI Sparkline Cards (Image 2 Row 1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiSparklineCard
          title={t.annualProgress}
          value={`${perf.goalAvg}%`}
          delta={
            goalStatus.total > 0 ? `${goalStatus.completed}/${goalStatus.total}` : null
          }
          deltaPositive={perf.goalAvg >= 50}
          sublabel={
            perf.multiYearCount > 0
              ? `${periodLabel} · +${perf.multiYearCount} ${t.horizonMultiYear}`
              : periodLabel
          }
          series={goalsSpark}
          color={CHART_COLORS.violet}
          tone="violet"
          variant="area"
          isDark={isDark}
          onClick={() => setActiveSection('goals')}
        />

        <KpiSparklineCard
          title={t.tasksCompletedLabel}
          value={perf.taskRate}
          unit="%"
          delta={
            weekTasks.length > 0
              ? `${weekTasks.filter((tk) => tk.completed).length}/${weekTasks.length} ${t.timeframeWeekly}`
              : null
          }
          deltaPositive={perf.taskRate >= 60}
          sublabel={`${dayTasksDone}/${dayTasks.length} · ${formatDateShort(selectedDate, lang)}`}
          series={tasksSpark}
          color={CHART_COLORS.cyan}
          tone="cyan"
          variant="area"
          isDark={isDark}
          onClick={() => setActiveSection('planner')}
        />

        <KpiSparklineCard
          title={t.habitSnapshot}
          value={`${avgHabitConsistency}%`}
          delta={activeHabits.length > 0 ? `${activeHabits.length}` : null}
          deltaPositive={avgHabitConsistency >= 65}
          sublabel={`${t.monthlyCompletion}: ${monthlyRate}%`}
          series={habitsSpark}
          color={CHART_COLORS.ember}
          tone="amber"
          variant="bar"
          isDark={isDark}
          onClick={() => setActiveSection('habits')}
        />

        <KpiSparklineCard
          title={t.financeSnapshot}
          value={formatCurrency(netCashflow, state.settings.currency, lang)}
          delta={periodTxs.length > 0 ? `${periodTxs.length}` : null}
          deltaPositive={netCashflow >= 0}
          sublabel={periodLabel}
          series={cashSpark}
          color={netCashflow < 0 ? CHART_COLORS.rose : CHART_COLORS.emerald}
          tone={netCashflow < 0 ? 'rose' : 'emerald'}
          variant="area"
          isDark={isDark}
          onClick={() => setActiveSection('finance')}
        />
      </div>

      {/* Row 2 (8/4 Split): Smooth Growth Area Chart + Interactive Goal Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <GradientAreaChartCard
            title={t.productivityTrend}
            subtitle={periodLabel}
            data={trendSeries as Array<Record<string, string | number>>}
            xKey="label"
            series={[
              { key: 'score', label: t.productivityTrend, color: CHART_COLORS.violet },
            ]}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            emptyHint={t.chartEmptyHint}
            height={252}
            accent="violet"
            action={
              <SegmentedTabs
                tabs={[
                  { id: 'weekly', label: t.timeframeWeekly },
                  { id: 'monthly', label: t.timeframeMonthly },
                  { id: 'quarterly', label: t.timeframeQuarterly },
                ]}
                active={trendMode}
                onChange={setTrendMode}
              />
            }
          />
        </div>

        <div className="lg:col-span-4 flex flex-col min-w-0">
          <DonutChartCard
            title={t.goalStatusBreakdown}
            subtitle={`${goalStatus.total} ${t.goalsCount} · ${t.clickToFilter}`}
            data={goalDonutData}
            centerValue={`${perf.goalAvg}%`}
            centerLabel={t.annualProgress}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            emptyHint={t.noGoalsChart}
            size={172}
            layout="stacked"
            activeKey={goalStatusFilter}
            onSelectSegment={(item) => setGoalStatusFilter(item?.key ?? null)}
            accent="emerald"
          />
        </div>
      </div>

      {/* Interactive Drill-Down Strip when clicking Goal Donut segment */}
      {goalStatusFilter && (
        <div className="surface-card kpi-accent-violet rounded-2xl p-4 animate-view-enter">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <StatusTag tone="violet">{t.activeFilterPrefix}</StatusTag>
              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {goalDonutData.find((d) => d.key === goalStatusFilter)?.name} ({filteredGoalsPreview.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGoalStatusFilter(null)}
              className="text-xs font-medium text-[var(--brand-violet-text)] hover:underline cursor-pointer shrink-0"
            >
              {t.clearFilter}
            </button>
          </div>
          {filteredGoalsPreview.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t.noDataYet}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredGoalsPreview.slice(0, 6).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveSection('goals')}
                  className="surface-elevated rounded-xl p-3 text-start hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{g.title}</p>
                    <span className="text-xs font-data text-[var(--text-secondary)] shrink-0">
                      {getGoalProgress(g)}%
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={getGoalProgress(g)} tone="violet" height="h-1" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Row 3 (6/6 Split): Hero Concentric Radial Command Dial (Image 4) + Top Ranked Life Areas (Image 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <ConcentricRadialRings
          title={`${t.quarterlyCommand} (${activeYear})`}
          subtitle={t.quarterlyCommandSub}
          items={quarterRings}
          centerValue={`${perf.overall}%`}
          centerLabel={t.overallPerformance}
          mode="full"
          isDark={isDark}
          emptyMessage={t.noDataYet}
          emptyHint={t.chartEmptyHint}
          activeKey={selectedQuarterKey}
          onSelectRing={(item) => handleQuarterSelect(item?.key ?? null)}
          accent="violet"
        />

        <RankedMetricTable
          title={t.topLifeAreas}
          subtitle={`${t.topLifeAreasSub} · ${periodLabel}`}
          rows={rankedRows}
          emptyMessage={t.noGoalsChart}
          emptyHint={t.chartEmptyHint}
          onSelectRow={() => setActiveSection('goals')}
          action={
            <button
              type="button"
              onClick={() => setActiveSection('goals')}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              {t.goalsTitle}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          }
        />
      </div>

      {/* Row 4 (7/5 Split): Stacked Gradient Monthly Activity Bar + Interactive Life Category Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 flex flex-col min-w-0">
          <DualGradientBarCard
            title={`${t.monthlyActivity} (${periodLabel})`}
            data={monthlySeries as Array<Record<string, string | number>>}
            xKey="month"
            stacked
            series={[
              { key: 'goals', label: t.goalsCompletedLabel, color: CHART_COLORS.violet },
              { key: 'tasks', label: t.tasksCompletedLabel, color: CHART_COLORS.emerald },
              { key: 'habits', label: t.habitsCompletedLabel, color: CHART_COLORS.cyan },
            ]}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            emptyHint={t.chartEmptyHint}
            height={250}
            action={
              <Button variant="ghost" size="sm" onClick={() => setActiveSection('planner')}>
                {t.addTask}
              </Button>
            }
          />
        </div>

        <div className="lg:col-span-5 flex flex-col min-w-0">
          <DonutChartCard
            title={t.categoryBreakdown}
            subtitle={periodLabel}
            data={lifeCategoryData}
            centerValue={String(lifeCategoryData.filter((d) => d.value > 0).length)}
            centerLabel={t.category}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            emptyHint={t.chartEmptyHint}
            size={180}
            activeKey={categoryFilter}
            onSelectSegment={(item) => setCategoryFilter(item?.name ?? null)}
          />
        </div>
      </div>

      {/* Row 5: Dual Wave Cashflow Area Chart + Warm-Ember Annual Activity Heatmap (Image 3) */}
      <GradientAreaChartCard
        title={`${t.incomeVsExpenseFlow} (${periodLabel})`}
        data={finAnalytics.monthly as Array<Record<string, string | number>>}
        xKey="month"
        series={[
          { key: 'income', label: t.income, color: CHART_COLORS.emerald },
          { key: 'expense', label: t.expense, color: CHART_COLORS.rose },
        ]}
        isDark={isDark}
        emptyMessage={t.noDataYet}
        emptyHint={t.noTransactionsDesc}
        valueFormatter={(v) => formatCurrency(v, state.settings.currency, lang)}
        height={232}
        accent="emerald"
        action={
          <button
            type="button"
            onClick={() => setActiveSection('finance')}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            {t.financeTitle}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        }
      />

      <ActivityHeatmapPanel
        title={`${t.activityHeatmap} (${activeYear})`}
        subtitle={`${heatmap.totalActions} · ${heatmap.activeDays} ${t.days}`}
        days={heatmap.days}
        year={activeYear}
        lang={lang}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        lessLabel={t.less}
        moreLabel={t.more}
      />

      {/* Category Performance Radials */}
      <ChartCard title={t.categoryPerformance} subtitle={periodLabel}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-2 place-items-center">
          {radialStats.map((item) => (
            <RadialGauge
              key={item.label}
              value={item.value}
              size={68}
              strokeWidth={5.5}
              color={item.color}
              isDark={isDark}
              label={item.label}
            />
          ))}
        </div>
      </ChartCard>

      {/* Row 6: Daily Tasks, Upcoming Deadlines & Category Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.todayTasks}</h2>
            <button
              type="button"
              onClick={() => setActiveSection('planner')}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              {t.plannerTitle}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <form onSubmit={handleQuickAddTask} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder={t.quickAddTask}
              className="flex-1 min-w-0 rounded-xl bg-[var(--bg-canvas)] border border-subtle px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-violet)] min-h-[40px]"
            />
            <Button type="submit" size="sm" className="min-h-[40px]">
              <Plus className="w-4 h-4" />
            </Button>
          </form>
          {dayTasks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">{t.noTasksForDay}</p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] max-h-56 overflow-y-auto">
              {dayTasks.map((tk) => (
                <li key={tk.id} className="py-2.5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTask(tk.id)}
                    className="text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                  >
                    {tk.completed ? <Check className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4" />}
                  </button>
                  <p className={`text-sm truncate flex-1 ${tk.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                    {tk.title}
                  </p>
                  <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
                    {priorityLabels[tk.priority][lang]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.upcomingDeadlines}</h2>
            <button
              type="button"
              onClick={() => setActiveSection('planner')}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              {t.tabCalendar}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {deadlines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <p className="text-sm text-[var(--text-secondary)]">{t.noDeadlines}</p>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-[220px]">{t.noDeadlinesCta}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {deadlines.map((d) => (
                <li key={d.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-[var(--text-primary)] truncate">{d.title}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                      {d.kind} · {priorityLabels[d.priority][lang]}
                    </p>
                  </div>
                  <span className="text-xs font-data text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                    {formatDateShort(d.date, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.progressByCategory}</h2>
            <button
              type="button"
              onClick={() => setActiveSection('goals')}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              {t.goalsTitle}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {categoryProgress.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
              <Target className="w-6 h-6 text-[var(--text-muted)] mb-2" />
              <p className="text-sm text-[var(--text-secondary)]">{t.noGoalsChart}</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {categoryProgress.map((cp) => (
                <div key={cp.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {categoryLabels[cp.category][lang]}{' '}
                      <span className="text-[var(--text-muted)] font-normal">· {cp.count}</span>
                    </span>
                    <span className="font-data text-[var(--text-secondary)]">{cp.avg}%</span>
                  </div>
                  <ProgressBar value={cp.avg} tone="violet" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cross-Module Quick Snapshots */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveSection('habits')}
          className="surface-card-interactive kpi-accent-amber rounded-2xl p-4 text-start cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <span className="text-xs text-[var(--text-secondary)]">{t.habitSnapshot}</span>
            <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
              {avgHabitConsistency}%
            </p>
            <span className="text-xs text-[var(--text-muted)]">
              {activeHabits.length} {t.habitsTitle.toLowerCase()}
            </span>
          </div>
          <CheckSquare className="w-5 h-5 text-amber-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('finance')}
          className="surface-card-interactive kpi-accent-emerald rounded-2xl p-4 text-start cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <span className="text-xs text-[var(--text-secondary)]">
              {t.financeSnapshot} ({periodLabel})
            </span>
            <p className={`text-xl font-semibold font-data mt-1 ${netCashflow < 0 ? 'text-rose-500' : 'text-[var(--text-primary)]'}`}>
              {formatCurrency(netCashflow, state.settings.currency, lang)}
            </p>
            <span className="text-xs text-[var(--text-muted)]">
              {periodTxs.length} {t.transactionsCount}
            </span>
          </div>
          <Wallet className="w-5 h-5 text-emerald-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('projects')}
          className="surface-card-interactive kpi-accent-violet rounded-2xl p-4 text-start cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <span className="text-xs text-[var(--text-secondary)]">{t.activeProjects}</span>
            <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
              {activeProjects.length}
            </p>
            <span className="text-xs text-[var(--text-muted)] truncate block">
              {activeProjects.slice(0, 2).map((p) => p.name).join(' · ') || '—'}
            </span>
          </div>
          <Briefcase className="w-5 h-5 text-[var(--brand-violet-text)] shrink-0" />
        </button>
      </div>
    </div>
  );
}
