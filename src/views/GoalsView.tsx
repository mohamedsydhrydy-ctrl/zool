import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  Circle,
  ChevronDown,
  ChevronUp,
  Target,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import {
  Goal,
  GoalCategory,
  GoalHorizon,
  GoalStatus,
  MilestoneLevel,
  Priority,
} from '../types';
import { categoryLabels, priorityLabels } from '../i18n/translations';
import { formatDateShort, generateId, getGoalProgress } from '../utils/dateAndStats';
import { computeGoalAnalytics, getScopedGoals } from '../utils/analytics';
import { formatPeriodLabel, getGoalStartISO } from '../utils/period';
import {
  CATEGORY_SERIES_COLORS,
  CHART_COLORS,
  ChartCard,
  ChartEmptyState,
  DonutChartCard,
  RadialGauge,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  ConcentricRadialRings,
  DualGradientBarCard,
  GradientAreaChartCard,
  MilestoneTimeline,
} from '../components/charts/AdvancedCharts';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  SegmentedTabs,
  Select,
  Textarea,
} from '../components/ui';

const CATEGORIES: GoalCategory[] = [
  'career',
  'finance',
  'health',
  'learning',
  'business',
  'personal',
  'relationships',
  'mindset',
];

export function GoalsView() {
  const { state, t, period, periodRange, activeYear, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const ch = useChartTheme(isDark);
  const weekStartsOn = state.settings.weekStartsOn;

  const scoped = useMemo(() => getScopedGoals(state, periodRange), [state, periodRange]);
  const analytics = useMemo(
    () => computeGoalAnalytics(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );

  const [filterCat, setFilterCat] = useState<'all' | GoalCategory>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | GoalStatus>('all');
  const [filterHorizon, setFilterHorizon] = useState<'all' | GoalHorizon>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'career' as GoalCategory,
    priority: 'high' as Priority,
    horizon: 'annual' as GoalHorizon,
    startDate: `${activeYear}-01-01`,
    targetDate: `${activeYear}-12-31`,
    status: 'in_progress' as GoalStatus,
    manualProgress: 0,
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [msTitle, setMsTitle] = useState('');
  const [msLevel, setMsLevel] = useState<MilestoneLevel>('quarterly');
  const [msPeriod, setMsPeriod] = useState(`${activeYear}-Q1`);
  const [msDueDate, setMsDueDate] = useState(`${activeYear}-03-31`);

  const filtered = useMemo(() => {
    return scoped.allInRange.filter((g) => {
      if (filterCat !== 'all' && g.category !== filterCat) return false;
      if (filterStatus !== 'all' && g.status !== filterStatus) return false;
      if (filterHorizon !== 'all' && (g.horizon || 'annual') !== filterHorizon) return false;
      return true;
    });
  }, [scoped.allInRange, filterCat, filterStatus, filterHorizon]);

  const openCreate = () => {
    setEditingGoal(null);
    setForm({
      title: '',
      description: '',
      category: 'career',
      priority: 'high',
      horizon: 'annual',
      startDate: `${activeYear}-01-01`,
      targetDate: `${activeYear}-12-31`,
      status: 'in_progress',
      manualProgress: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingGoal(g);
    setForm({
      title: g.title,
      description: g.description,
      category: g.category,
      priority: g.priority,
      horizon: g.horizon || 'annual',
      startDate: g.startDate || getGoalStartISO(g) || `${activeYear}-01-01`,
      targetDate: g.targetDate,
      status: g.status,
      manualProgress: g.manualProgress,
    });
    setModalOpen(true);
  };

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    const targetYear = Number(form.targetDate.slice(0, 4)) || activeYear;
    if (editingGoal) {
      updateState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === editingGoal.id
            ? {
                ...g,
                ...form,
                title: form.title.trim(),
                year: form.horizon === 'annual' ? targetYear : g.year,
                updatedAt: now,
              }
            : g
        ),
      }));
    } else {
      const newGoal: Goal = {
        id: generateId('goal'),
        ...form,
        title: form.title.trim(),
        year: form.horizon === 'annual' ? targetYear : undefined,
        milestones: [],
        createdAt: now,
        updatedAt: now,
      };
      updateState((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
      setExpandedId(newGoal.id);
    }
    setModalOpen(false);
    showToast(t.saved);
  };

  const deleteGoal = (id: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
    showToast(t.saved);
  };

  const addMilestone = (goalId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        return {
          ...g,
          updatedAt: new Date().toISOString(),
          milestones: [
            ...g.milestones,
            {
              id: generateId('ms'),
              title: msTitle.trim(),
              level: msLevel,
              period: msPeriod.trim() || msLevel,
              dueDate: msDueDate,
              completed: false,
            },
          ],
        };
      }),
    }));
    setMsTitle('');
    showToast(t.saved);
  };

  const toggleMilestone = (goalId: string, msId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextMs = g.milestones.map((m) =>
          m.id === msId
            ? { ...m, completed: !m.completed, completedAt: !m.completed ? new Date().toISOString() : undefined }
            : m
        );
        const allDone = nextMs.length > 0 && nextMs.every((m) => m.completed);
        return {
          ...g,
          milestones: nextMs,
          status: allDone ? 'completed' : g.status === 'completed' ? 'in_progress' : g.status,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  const deleteMilestone = (goalId: string, msId: string) => {
    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, milestones: g.milestones.filter((m) => m.id !== msId) } : g
      ),
    }));
  };

  const statusLabel = (s: GoalStatus) =>
    s === 'completed' ? t.completed : s === 'in_progress' ? t.inProgress : s === 'missed' ? t.missed : t.notStarted;

  const levelLabel = (lvl: MilestoneLevel) =>
    lvl === 'quarterly' ? t.quarterly : lvl === 'monthly' ? t.monthly : t.weekly;

  const periodLabel = formatPeriodLabel(period, lang, weekStartsOn);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.goalsTitle}
        description={t.goalsDesc}
        actions={
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            {t.addGoal}
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            tabs={[
              { id: 'all', label: t.all, count: scoped.allInRange.length },
              { id: 'annual', label: t.horizonAnnual, count: scoped.annual.length },
              { id: 'multi_year', label: t.horizonMultiYear, count: scoped.multiYear.length },
            ]}
            active={filterHorizon}
            onChange={setFilterHorizon}
          />
          <SegmentedTabs
            tabs={[
              { id: 'all', label: t.all },
              { id: 'in_progress', label: t.inProgress },
              { id: 'completed', label: t.completed },
              { id: 'missed', label: t.missed },
            ]}
            active={filterStatus}
            onChange={setFilterStatus}
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value as 'all' | GoalCategory)}
          className="rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] min-h-[36px] focus:outline-none focus:border-emerald-500"
        >
          <option value="all">{t.category}: {t.all}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabels[c][lang]}
            </option>
          ))}
        </select>
      </div>

      {/* Distinction Note */}
      {scoped.multiYear.length > 0 && (
        <p className="text-xs text-[var(--text-muted)]">
          {t.annualStatsNote} {t.longTermProgressNote}
        </p>
      )}

      {/* Goals Analytics Area */}
      {scoped.allInRange.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <ConcentricRadialRings
              title={t.progressByCategory}
              subtitle={`${scoped.allInRange.length} ${t.goalsCount} · ${periodLabel}`}
              items={analytics.byCategory.slice(0, 6).map((c, idx) => ({
                key: c.name,
                label: c.name,
                value: c.progress,
                color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
              }))}
              centerValue={
                scoped.allInRange.length > 0
                  ? `${Math.round(
                      scoped.allInRange.reduce((a, g) => a + getGoalProgress(g), 0) /
                        scoped.allInRange.length
                    )}%`
                  : '0%'
              }
              centerLabel={t.annualProgress}
              mode="open"
              isDark={isDark}
              emptyMessage={t.noDataYet}
              accent="violet"
            />

            <DonutChartCard
              title={t.milestoneProgress}
              subtitle={`${analytics.doneMilestones} / ${analytics.totalMilestones} ${t.milestones} · ${periodLabel}`}
              data={[
                { key: 'done', name: t.completed, value: analytics.doneMilestones, color: CHART_COLORS.emerald },
                { key: 'left', name: t.remaining, value: Math.max(0, analytics.totalMilestones - analytics.doneMilestones), color: CHART_COLORS.slate },
              ]}
              centerValue={
                analytics.totalMilestones > 0
                  ? `${Math.round((analytics.doneMilestones / analytics.totalMilestones) * 100)}%`
                  : '0%'
              }
              centerLabel={t.milestones}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              emptyHint={t.milestoneHint}
              size={172}
              accent="emerald"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            <DonutChartCard
              title={t.priorityDistribution}
              subtitle={`${scoped.allInRange.length} ${t.goalsCount}`}
              data={[
                { key: 'high', name: t.high, value: analytics.priorityCounts.high, color: CHART_COLORS.rose },
                { key: 'medium', name: t.moderate, value: analytics.priorityCounts.medium, color: CHART_COLORS.amber },
                { key: 'low', name: t.low, value: analytics.priorityCounts.low, color: CHART_COLORS.cyan },
              ]}
              centerValue={String(scoped.allInRange.length)}
              centerLabel={t.goalsCount}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              size={156}
              layout="stacked"
            />

            <DualGradientBarCard
              title={`${t.quarterlyComparison} (${activeYear})`}
              data={analytics.byQuarter as Array<Record<string, string | number>>}
              xKey="quarter"
              series={[{ key: 'progress', label: t.quarterlyComparison, color: CHART_COLORS.violet }]}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              valueFormatter={(v) => `${v}%`}
              height={210}
            />

            <GradientAreaChartCard
              title={t.monthlyActivity}
              data={analytics.monthlyTrend as Array<Record<string, string | number>>}
              xKey="month"
              series={[
                { key: 'completed', label: t.goalsCompletedLabel, color: CHART_COLORS.violet },
                { key: 'milestones', label: t.milestones, color: CHART_COLORS.emerald },
              ]}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              emptyHint={t.chartEmptyHint}
              height={210}
            />
          </div>

          {/* Alternating Milestone & Multi-Year Timeline (Image 1 style) */}
          <MilestoneTimeline
            title={t.milestoneTimelineTitle}
            subtitle={t.milestoneTimelineSub}
            items={scoped.allInRange
              .filter((g) => g.targetDate)
              .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
              .slice(0, 6)
              .map((g, idx) => ({
                id: g.id,
                periodLabel:
                  g.horizon === 'multi_year' && getGoalStartISO(g)
                    ? `${getGoalStartISO(g)!.slice(0, 4)} → ${g.targetDate.slice(0, 4)}`
                    : g.targetDate,
                title: g.title,
                description: `${categoryLabels[g.category][lang]} · ${statusLabel(g.status)}`,
                color:
                  g.horizon === 'multi_year'
                    ? CHART_COLORS.cyan
                    : CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
                progress: getGoalProgress(g),
              }))}
            emptyMessage={t.noGoalsYet}
            onSelectItem={(item) => setExpandedId(item.id)}
          />
        </div>
      )}

      {/* Goals List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title={t.noGoalsYet}
          description={t.noGoalsDesc}
          action={
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              {t.addGoal}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((goal) => {
            const prog = getGoalProgress(goal);
            const isExpanded = expandedId === goal.id;
            const msDone = goal.milestones.filter((m) => m.completed).length;
            const isMulti = goal.horizon === 'multi_year';
            const startISO = getGoalStartISO(goal);

            return (
              <div key={goal.id} className="surface-card rounded-xl overflow-hidden">
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <RadialGauge
                        value={prog}
                        size={48}
                        strokeWidth={4.5}
                        color={goal.status === 'missed' ? CHART_COLORS.rose : prog === 100 ? CHART_COLORS.emerald : CHART_COLORS.blue}
                        isDark={isDark}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
                          <span>{categoryLabels[goal.category][lang]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{priorityLabels[goal.priority][lang]}</span>
                          <span aria-hidden="true">·</span>
                          <span className={goal.status === 'missed' ? 'text-rose-500' : goal.status === 'completed' ? 'text-emerald-500' : ''}>
                            {statusLabel(goal.status)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-data">
                            {isMulti && startISO
                              ? `${startISO.slice(0, 4)} → ${goal.targetDate.slice(0, 4)}`
                              : formatDateShort(goal.targetDate, lang)}
                          </span>
                          {isMulti && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10px] font-medium">
                              {t.horizonMultiYear}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">{goal.title}</h3>
                        {goal.description && (
                          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-3xl">{goal.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                        aria-label={t.edit}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(goal.id)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-rose-500 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                        aria-label={t.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Row */}
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex-1">
                      <ProgressBar
                        value={prog}
                        tone={goal.status === 'missed' ? 'rose' : 'accent'}
                        height="h-2"
                      />
                    </div>
                    <span className="text-sm font-semibold font-data text-[var(--text-primary)] w-12 text-end">
                      {prog}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : goal.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                    >
                      <span>
                        {t.milestones} ({msDone}/{goal.milestones.length})
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Milestones Breakdown */}
                {isExpanded && (
                  <div className="border-t border-subtle bg-[var(--bg-canvas)]/50 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
                        {t.milestones} · {t.milestoneHint}
                      </h4>
                    </div>

                    {(['quarterly', 'monthly', 'weekly'] as MilestoneLevel[]).map((lvl) => {
                      const items = goal.milestones.filter((m) => m.level === lvl);
                      if (items.length === 0) return null;
                      return (
                        <div key={lvl} className="space-y-1.5">
                          <h5 className="text-xs font-medium text-[var(--text-muted)]">{levelLabel(lvl)}</h5>
                          <ul className="divide-y divide-[var(--border-subtle)] border-t border-subtle">
                            {items.map((ms) => (
                              <li key={ms.id} className="py-2 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleMilestone(goal.id, ms.id)}
                                    className="text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                                  >
                                    {ms.completed ? (
                                      <Check className="w-4 h-4 text-emerald-500" />
                                    ) : (
                                      <Circle className="w-4 h-4" />
                                    )}
                                  </button>
                                  <span
                                    className={`text-sm truncate ${
                                      ms.completed
                                        ? 'line-through text-[var(--text-muted)]'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {ms.title}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-xs font-data text-[var(--text-muted)]">
                                    {ms.period} · {formatDateShort(ms.dueDate, lang)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => deleteMilestone(goal.id, ms.id)}
                                    className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                                    aria-label={t.delete}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}

                    {/* Add Milestone Inline Form */}
                    <form
                      onSubmit={(e) => addMilestone(goal.id, e)}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-subtle"
                    >
                      <input
                        type="text"
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        placeholder={t.addMilestone}
                        className="sm:col-span-5 rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500 min-h-[38px]"
                      />
                      <select
                        value={msLevel}
                        onChange={(e) => {
                          const v = e.target.value as MilestoneLevel;
                          setMsLevel(v);
                          setMsPeriod(
                            v === 'quarterly'
                              ? `${activeYear}-Q1`
                              : v === 'monthly'
                              ? `${activeYear}-01`
                              : `${activeYear}-W01`
                          );
                        }}
                        className="sm:col-span-2 rounded-lg bg-[var(--bg-surface)] border border-subtle px-2.5 py-2 text-xs text-[var(--text-primary)] min-h-[38px]"
                      >
                        <option value="quarterly">{t.quarterly}</option>
                        <option value="monthly">{t.monthly}</option>
                        <option value="weekly">{t.weekly}</option>
                      </select>
                      <input
                        type="text"
                        value={msPeriod}
                        onChange={(e) => setMsPeriod(e.target.value)}
                        placeholder={t.period}
                        className="sm:col-span-2 rounded-lg bg-[var(--bg-surface)] border border-subtle px-2.5 py-2 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                      />
                      <input
                        type="date"
                        value={msDueDate}
                        onChange={(e) => setMsDueDate(e.target.value)}
                        className="sm:col-span-2 rounded-lg bg-[var(--bg-surface)] border border-subtle px-2 py-2 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                      />
                      <Button type="submit" size="sm" className="sm:col-span-1 min-h-[38px]">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? t.editGoal : t.addGoal}
      >
        <form onSubmit={saveGoal} className="space-y-4">
          <Input
            label={t.goalTitle}
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <Textarea
            label={t.description}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label={t.goalHorizon}
              value={form.horizon}
              onChange={(e) => setForm({ ...form, horizon: e.target.value as GoalHorizon })}
            >
              <option value="annual">{t.horizonAnnual}</option>
              <option value="multi_year">{t.horizonMultiYear}</option>
            </Select>
            <Select
              label={t.category}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as GoalCategory })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabels[c][lang]}
                </option>
              ))}
            </Select>
            <Select
              label={t.priority}
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
            >
              <option value="high">{t.high}</option>
              <option value="medium">{t.moderate}</option>
              <option value="low">{t.low}</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label={t.startDate}
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <Input
              label={t.targetDate}
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
            <Select
              label={t.status}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as GoalStatus })}
            >
              <option value="not_started">{t.notStarted}</option>
              <option value="in_progress">{t.inProgress}</option>
              <option value="completed">{t.completed}</option>
              <option value="missed">{t.missed}</option>
            </Select>
          </div>
          {(!editingGoal || editingGoal.milestones.length === 0) && (
            <Input
              label={t.manualProgress}
              type="number"
              min={0}
              max={100}
              value={form.manualProgress}
              onChange={(e) =>
                setForm({ ...form, manualProgress: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
              }
            />
          )}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-subtle">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t.cancel}
            </Button>
            <Button type="submit">{t.save}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t.delete}
        description={t.confirmDelete}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        onConfirm={() => deleteId && deleteGoal(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
