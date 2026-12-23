import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Check, Circle, ArrowUpRight, BookOpen } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import { buildEnglishTemplate, buildFinancialResearchTemplate } from '../store/storage';
import { EnglishSkill, LearningStatus } from '../types';
import { formatDateShort, generateId } from '../utils/dateAndStats';
import { computeCareerAnalytics } from '../utils/analytics';
import { formatPeriodLabel, isDateInRange } from '../utils/period';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  SegmentedTabs,
  Select,
  Textarea,
} from '../components/ui';
import {
  CHART_COLORS,
  ChartCard,
  DonutChartCard,
  MetricLegend,
  RadialGauge,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';

type CareerTab = 'career' | 'fin_research' | 'english' | 'courses' | 'skills';

export function CareerView() {
  const { state, t, period, periodRange, activeYear, selectedDate, setActiveSection, updateState, updateSettings, showToast } =
    useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const weekStartsOn = state.settings.weekStartsOn;
  const chartTheme = useChartTheme(isDark);
  const periodLabel = formatPeriodLabel(period, lang, weekStartsOn);

  const [tab, setTab] = useState<CareerTab>('fin_research');
  const [modal, setModal] = useState<CareerTab | 'eng_log' | null>(null);

  // Forms
  const [cpForm, setCpForm] = useState({ title: '', targetRole: '', horizon: `Q2 ${activeYear}`, status: 'in_progress' as LearningStatus, progress: 0, notes: '' });
  const [rmForm, setRmForm] = useState({ phase: 'Phase 1', title: '', resource: '', targetHours: 20, hoursSpent: 0, dueDate: `${activeYear}-06-30`, notes: '' });
  const [engLogForm, setEngLogForm] = useState({ date: selectedDate, skill: 'reading' as EnglishSkill, minutes: 30, topic: '', notes: '' });
  const [courseForm, setCourseForm] = useState({ title: '', provider: '', category: 'Finance', completedModules: 0, totalModules: 10, url: '', notes: '' });
  const [skillForm, setSkillForm] = useState({ name: '', category: 'Analysis', currentLevel: 3, targetLevel: 8, hoursPracticed: 0, notes: '' });

  const finItems = useMemo(
    () => state.roadmapItems.filter((r) => r.track === 'financial_research'),
    [state.roadmapItems]
  );
  const engItems = useMemo(
    () => state.roadmapItems.filter((r) => r.track === 'english'),
    [state.roadmapItems]
  );
  const scopedEngLogs = useMemo(
    () => state.englishLogs.filter((l) => isDateInRange(l.date, periodRange)),
    [state.englishLogs, periodRange]
  );

  const totalEngMinutes = useMemo(
    () => scopedEngLogs.reduce((acc, l) => acc + l.minutes, 0),
    [scopedEngLogs]
  );

  const finCompletion = useMemo(() => {
    if (finItems.length === 0) return 0;
    const done = finItems.filter((i) => i.status === 'completed').length;
    return Math.round((done / finItems.length) * 100);
  }, [finItems]);

  const careerAnalytics = useMemo(
    () => computeCareerAnalytics(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );
  const hasCareerAnalytics =
    finItems.length > 0 ||
    scopedEngLogs.length > 0 ||
    state.courses.length > 0 ||
    state.skills.length > 0;

  const cycleRoadmapStatus = (id: string) => {
    const order: LearningStatus[] = ['not_started', 'in_progress', 'completed'];
    updateState((prev) => ({
      ...prev,
      roadmapItems: prev.roadmapItems.map((it) => {
        if (it.id !== id) return it;
        const next = order[(order.indexOf(it.status) + 1) % order.length];
        return { ...it, status: next };
      }),
    }));
  };

  const addHoursToRoadmap = (id: string, delta: number) => {
    updateState((prev) => ({
      ...prev,
      roadmapItems: prev.roadmapItems.map((it) =>
        it.id === id ? { ...it, hoursSpent: Math.max(0, it.hoursSpent + delta) } : it
      ),
    }));
  };

  const statusText = (s: LearningStatus) =>
    s === 'completed' ? t.completed : s === 'in_progress' ? t.inProgress : t.notStarted;

  const skillLabel = (s: EnglishSkill) =>
    s === 'reading'
      ? t.reading
      : s === 'listening'
      ? t.listening
      : s === 'speaking'
      ? t.speaking
      : s === 'writing'
      ? t.writing
      : t.vocabulary;

  return (
    <div className="space-y-6">
      <PageHeader title={t.careerTitle} description={t.careerDesc} />

      {hasCareerAnalytics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <DonutChartCard
            title={t.learningProgress}
            subtitle={t.tabFinResearch}
            data={[
              { key: 'completed', name: t.completed, value: careerAnalytics.finCompleted, color: CHART_COLORS.emerald },
              { key: 'in_progress', name: t.inProgress, value: careerAnalytics.finInProgress, color: CHART_COLORS.amber },
              { key: 'not_started', name: t.notStarted, value: careerAnalytics.finNotStarted, color: isDark ? CHART_COLORS.mutedDark : CHART_COLORS.mutedLight },
            ]}
            centerValue={`${finCompletion}%`}
            centerLabel={t.completed}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            size={168}
            accent="emerald"
          />
          <DonutChartCard
            title={t.englishSkillMix}
            subtitle={t.tabEnglish}
            data={careerAnalytics.engSkillBreakdown}
            centerValue={`${totalEngMinutes}m`}
            centerLabel={t.totalMinutes}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            valueFormatter={(v) => `${v}m`}
            size={168}
            accent="cyan"
          />
          <ChartCard title={t.tabCourses} subtitle={`${state.courses.length} ${t.tabCourses.toLowerCase()}`} accent="violet">
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2">
              <RadialGauge
                value={careerAnalytics.coursePct}
                size={130}
                strokeWidth={11}
                color={careerAnalytics.coursePct >= 100 ? CHART_COLORS.emerald : CHART_COLORS.violet}
                isDark={isDark}
              />
              <p className="text-xs font-data text-[var(--text-secondary)]">
                {careerAnalytics.courseDone} / {careerAnalytics.courseTotal} {t.completedModules}
              </p>
            </div>
          </ChartCard>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          tabs={[
            { id: 'fin_research', label: t.tabFinResearch, count: finItems.length },
            { id: 'english', label: t.tabEnglish, count: scopedEngLogs.length },
            { id: 'career', label: t.tabCareerPlan, count: state.careerPlans.length },
            { id: 'courses', label: t.tabCourses, count: state.courses.length },
            { id: 'skills', label: t.tabSkills, count: state.skills.length },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'career' && (
          <Button size="sm" onClick={() => setModal('career')}>
            <Plus className="w-3.5 h-3.5" />
            {t.addCareerPlan}
          </Button>
        )}
        {tab === 'fin_research' && (
          <Button size="sm" onClick={() => setModal('fin_research')}>
            <Plus className="w-3.5 h-3.5" />
            {t.addRoadmapItem}
          </Button>
        )}
        {tab === 'english' && (
          <Button size="sm" onClick={() => { setEngLogForm({ ...engLogForm, date: selectedDate }); setModal('eng_log'); }}>
            <Plus className="w-3.5 h-3.5" />
            {t.logPractice}
          </Button>
        )}
        {tab === 'courses' && (
          <Button size="sm" onClick={() => setModal('courses')}>
            <Plus className="w-3.5 h-3.5" />
            {t.addCourse}
          </Button>
        )}
        {tab === 'skills' && (
          <Button size="sm" onClick={() => setModal('skills')}>
            <Plus className="w-3.5 h-3.5" />
            {t.addSkill}
          </Button>
        )}
      </div>

      {/* Financial Research Roadmap */}
      {tab === 'fin_research' && (
        <div className="space-y-4">
          {finItems.length === 0 ? (
            <EmptyState
              title={t.tabFinResearch}
              description={t.noItemsYet}
              action={
                <Button onClick={() => setModal('fin_research')}>
                  <Plus className="w-4 h-4" />
                  {t.addRoadmapItem}
                </Button>
              }
              secondaryAction={
                <Button
                  variant="secondary"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      roadmapItems: [...prev.roadmapItems, ...buildFinancialResearchTemplate(activeYear)],
                    }));
                    showToast(t.saved);
                  }}
                >
                  {t.loadFinTemplate}
                </Button>
              }
            />
          ) : (
            <>
              <div className="surface-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[var(--text-secondary)]">{t.tabFinResearch}</span>
                  <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-0.5">
                    {finCompletion}%
                  </p>
                </div>
                <div className="flex-1 max-w-md space-y-1.5">
                  <ProgressBar value={finCompletion} height="h-2" />
                  <p className="text-xs font-data text-[var(--text-muted)] text-end">
                    {finItems.filter((i) => i.status === 'completed').length} / {finItems.length} ·{' '}
                    {finItems.reduce((a, b) => a + b.hoursSpent, 0)}h /{' '}
                    {finItems.reduce((a, b) => a + b.targetHours, 0)}h
                  </p>
                </div>
              </div>

              <div className="surface-card rounded-xl overflow-hidden">
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {finItems.map((it) => (
                    <li key={it.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => cycleRoadmapStatus(it.id)}
                          className="mt-0.5 text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                          title={t.cycleStatus}
                        >
                          {it.status === 'completed' ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Circle className={`w-4 h-4 ${it.status === 'in_progress' ? 'text-amber-500' : ''}`} />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="text-xs text-[var(--text-muted)]">
                            {it.phase} · {statusText(it.status)}
                            {it.dueDate ? ` · ${formatDateShort(it.dueDate, lang)}` : ''}
                          </div>
                          <p
                            className={`text-sm font-medium mt-0.5 ${
                              it.status === 'completed' ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {it.title}
                          </p>
                          {it.resource && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{it.resource}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-data text-[var(--text-secondary)]">
                          {it.hoursSpent}/{it.targetHours}h
                        </span>
                        <button
                          type="button"
                          onClick={() => addHoursToRoadmap(it.id, 1)}
                          className="px-2 py-1 text-xs font-data rounded-md bg-[var(--bg-elevated)] border border-subtle hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          +1h
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              roadmapItems: prev.roadmapItems.filter((r) => r.id !== it.id),
                            }))
                          }
                          className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}

      {/* English Learning Tracker */}
      {tab === 'english' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-card rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">{t.totalMinutes}</span>
              <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
                {totalEngMinutes} <span className="text-sm font-normal text-[var(--text-muted)]">min</span>
              </p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">{t.cefrTarget}</span>
              <div className="mt-1">
                <select
                  value={state.settings.englishCefrTarget}
                  onChange={(e) => updateSettings({ englishCefrTarget: e.target.value })}
                  className="bg-[var(--bg-canvas)] border border-subtle rounded-lg px-2.5 py-1 text-sm font-data font-semibold text-[var(--text-primary)]"
                >
                  {['A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="surface-card rounded-xl p-5 flex items-center justify-between">
              <div>
                <span className="text-xs text-[var(--text-secondary)]">Sessions</span>
                <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
                  {scopedEngLogs.length}
                </p>
              </div>
              {engItems.length === 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      roadmapItems: [...prev.roadmapItems, ...buildEnglishTemplate(activeYear)],
                    }));
                    showToast(t.saved);
                  }}
                >
                  {t.loadEngTemplate}
                </Button>
              )}
            </div>
          </div>

          {scopedEngLogs.length > 0 && (
            <ChartCard title={t.monthlyLearningHours} subtitle={periodLabel}>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={careerAnalytics.monthlyEnglishHours} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} unit="h" />
                    <Tooltip
                      formatter={(v) => [`${Number(v ?? 0)}h`, t.monthlyLearningHours]}
                      contentStyle={tooltipStyle(isDark)}
                    />
                    <Bar dataKey="hours" fill={CHART_COLORS.cyan} radius={[4, 4, 0, 0]} animationDuration={500} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          )}

          {engItems.length > 0 && (
            <div className="surface-card rounded-xl divide-y divide-[var(--border-subtle)]">
              {engItems.map((it) => (
                <div key={it.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => cycleRoadmapStatus(it.id)}
                      className="text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                    >
                      {it.status === 'completed' ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">{it.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {it.phase} · {it.resource}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-data text-[var(--text-secondary)]">
                      {it.hoursSpent}/{it.targetHours}h
                    </span>
                    <button
                      type="button"
                      onClick={() => addHoursToRoadmap(it.id, 1)}
                      className="px-2 py-1 text-xs font-data rounded-md bg-[var(--bg-elevated)] border border-subtle cursor-pointer"
                    >
                      +1h
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {scopedEngLogs.length === 0 ? (
            <EmptyState
              title={t.tabEnglish}
              description={t.noItemsYet}
              action={
                <Button onClick={() => setModal('eng_log')}>
                  <Plus className="w-4 h-4" />
                  {t.logPractice}
                </Button>
              }
            />
          ) : (
            <div className="surface-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-sm">
                  <thead>
                    <tr className="border-b border-subtle bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-secondary)]">
                      <th className="text-start px-4 py-3 font-medium">{t.dateLabel}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.englishSkill}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.topic}</th>
                      <th className="text-end px-4 py-3 font-medium">{t.englishMinutes}</th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {scopedEngLogs.slice().sort((a, b) => b.date.localeCompare(a.date)).map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-2.5 text-xs font-data text-[var(--text-secondary)]">
                          {formatDateShort(log.date, lang)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[var(--text-primary)]">{skillLabel(log.skill)}</td>
                        <td className="px-4 py-2.5 text-sm text-[var(--text-primary)]">{log.topic}</td>
                        <td className="px-4 py-2.5 text-end font-data text-xs text-[var(--text-primary)]">
                          {log.minutes} min
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <button
                            type="button"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                englishLogs: prev.englishLogs.filter((l) => l.id !== log.id),
                              }))
                            }
                            className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Career Plans */}
      {tab === 'career' && (
        state.careerPlans.length === 0 ? (
          <EmptyState
            title={t.tabCareerPlan}
            description={t.noItemsYet}
            action={
              <Button onClick={() => setModal('career')}>
                <Plus className="w-4 h-4" />
                {t.addCareerPlan}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.careerPlans.map((cp) => (
              <div key={cp.id} className="surface-card rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {cp.horizon} · {statusText(cp.status)}
                    </p>
                    <h3 className="text-base font-semibold text-[var(--text-primary)] mt-0.5">{cp.title}</h3>
                    {cp.targetRole && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{cp.targetRole}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        careerPlans: prev.careerPlans.filter((x) => x.id !== cp.id),
                      }))
                    }
                    className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {cp.notes && <p className="text-sm text-[var(--text-secondary)]">{cp.notes}</p>}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-data">
                    <span className="text-[var(--text-muted)]">{cp.progress}%</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={cp.progress}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          careerPlans: prev.careerPlans.map((x) =>
                            x.id === cp.id ? { ...x, progress: Number(e.target.value) } : x
                          ),
                        }))
                      }
                      className="w-32 accent-emerald-500"
                    />
                  </div>
                  <ProgressBar value={cp.progress} />
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Courses & Reading */}
      {tab === 'courses' && (
        <div className="space-y-4">
          <div className="surface-card rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
              <BookOpen className="w-4 h-4 text-[var(--text-muted)]" />
              <span>
                {state.books.length} {t.booksTrackedSummary} · {state.books.filter((b) => b.status === 'finished').length} {t.finished}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('health')}
              className="text-xs font-medium text-emerald-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {t.goToBooks}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {state.courses.length === 0 ? (
            <EmptyState
              title={t.tabCourses}
              description={t.noItemsYet}
              action={
                <Button onClick={() => setModal('courses')}>
                  <Plus className="w-4 h-4" />
                  {t.addCourse}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.courses.map((c) => {
                const pct = c.totalModules > 0 ? Math.round((c.completedModules / c.totalModules) * 100) : 0;
                return (
                  <div key={c.id} className="surface-card rounded-xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs text-[var(--text-muted)]">
                          {c.provider} · {c.category}
                        </p>
                        <h3 className="text-base font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                          {c.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            courses: prev.courses.filter((x) => x.id !== c.id),
                          }))
                        }
                        className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <ProgressBar value={pct} />
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-data text-[var(--text-secondary)]">
                        {c.completedModules} / {c.totalModules} ({pct}%)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              courses: prev.courses.map((x) =>
                                x.id === c.id
                                  ? { ...x, completedModules: Math.max(0, x.completedModules - 1) }
                                  : x
                              ),
                            }))
                          }
                          className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-subtle font-data cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              courses: prev.courses.map((x) =>
                                x.id === c.id
                                  ? {
                                      ...x,
                                      completedModules: Math.min(x.totalModules, x.completedModules + 1),
                                    }
                                  : x
                              ),
                            }))
                          }
                          className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-subtle font-data cursor-pointer"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Skills Matrix */}
      {tab === 'skills' && (
        state.skills.length === 0 ? (
          <EmptyState
            title={t.tabSkills}
            description={t.noItemsYet}
            action={
              <Button onClick={() => setModal('skills')}>
                <Plus className="w-4 h-4" />
                {t.addSkill}
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            <ChartCard
              title={t.tabSkills}
              subtitle={`${t.currentLevel} vs ${t.targetLevel}`}
              action={
                <MetricLegend
                  items={[
                    { label: t.currentLevel, color: CHART_COLORS.emerald },
                    { label: t.targetLevel, color: CHART_COLORS.blue },
                  ]}
                />
              }
            >
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={careerAnalytics.skillsMatrix} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle(isDark)} />
                    <Bar dataKey="current" name={t.currentLevel} fill={CHART_COLORS.emerald} radius={[4, 4, 0, 0]} animationDuration={500} />
                    <Bar dataKey="target" name={t.targetLevel} fill={CHART_COLORS.blue} fillOpacity={0.65} radius={[4, 4, 0, 0]} animationDuration={500} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.skills.map((sk) => (
              <div key={sk.id} className="surface-card rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">{sk.category}</p>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">{sk.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        skills: prev.skills.filter((x) => x.id !== sk.id),
                      }))
                    }
                    className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-data text-[var(--text-secondary)]">
                    <span>Level {sk.currentLevel} / {sk.targetLevel}</span>
                    <span>{sk.hoursPracticed}h</span>
                  </div>
                  <ProgressBar value={Math.min(100, Math.round((sk.currentLevel / Math.max(1, sk.targetLevel)) * 100))} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          skills: prev.skills.map((x) =>
                            x.id === sk.id ? { ...x, currentLevel: Math.max(1, x.currentLevel - 1) } : x
                          ),
                        }))
                      }
                      className="px-2 py-1 text-xs rounded bg-[var(--bg-elevated)] border border-subtle font-data cursor-pointer"
                    >
                      Lv -
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          skills: prev.skills.map((x) =>
                            x.id === sk.id ? { ...x, currentLevel: Math.min(10, x.currentLevel + 1) } : x
                          ),
                        }))
                      }
                      className="px-2 py-1 text-xs rounded bg-[var(--bg-elevated)] border border-subtle font-data cursor-pointer"
                    >
                      Lv +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        skills: prev.skills.map((x) =>
                          x.id === sk.id ? { ...x, hoursPracticed: x.hoursPracticed + 1 } : x
                        ),
                      }))
                    }
                    className="px-2 py-1 text-xs rounded bg-[var(--bg-elevated)] border border-subtle font-data cursor-pointer"
                  >
                    +1h
                  </button>
                </div>
              </div>
            ))}
            </div>
          </div>
        )
      )}

      {/* Modals */}
      <Modal open={modal === 'career'} onClose={() => setModal(null)} title={t.addCareerPlan}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!cpForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              careerPlans: [{ id: generateId('cp'), ...cpForm, createdAt: new Date().toISOString() }, ...prev.careerPlans],
            }));
            setCpForm({ title: '', targetRole: '', horizon: `Q2 ${activeYear}`, status: 'in_progress', progress: 0, notes: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.planTitleLabel} required value={cpForm.title} onChange={(e) => setCpForm({ ...cpForm, title: e.target.value })} />
          <Input label={t.targetRole} value={cpForm.targetRole} onChange={(e) => setCpForm({ ...cpForm, targetRole: e.target.value })} />
          <Input label={t.horizon} value={cpForm.horizon} onChange={(e) => setCpForm({ ...cpForm, horizon: e.target.value })} />
          <Textarea label={t.notes} value={cpForm.notes} onChange={(e) => setCpForm({ ...cpForm, notes: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'fin_research'} onClose={() => setModal(null)} title={t.addRoadmapItem}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!rmForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              roadmapItems: [
                ...prev.roadmapItems,
                { id: generateId('rm'), track: 'financial_research', status: 'not_started', ...rmForm },
              ],
            }));
            setRmForm({ phase: 'Phase 1', title: '', resource: '', targetHours: 20, hoursSpent: 0, dueDate: `${activeYear}-06-30`, notes: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.phase} value={rmForm.phase} onChange={(e) => setRmForm({ ...rmForm, phase: e.target.value })} />
          <Input label={t.moduleTitle} required value={rmForm.title} onChange={(e) => setRmForm({ ...rmForm, title: e.target.value })} />
          <Input label={t.resource} value={rmForm.resource} onChange={(e) => setRmForm({ ...rmForm, resource: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.targetHours} type="number" min={1} value={rmForm.targetHours} onChange={(e) => setRmForm({ ...rmForm, targetHours: Number(e.target.value) || 1 })} />
            <Input label={t.dueDate} type="date" value={rmForm.dueDate} onChange={(e) => setRmForm({ ...rmForm, dueDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'eng_log'} onClose={() => setModal(null)} title={t.logPractice}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!engLogForm.topic.trim()) return;
            updateState((prev) => ({
              ...prev,
              englishLogs: [{ id: generateId('eng'), ...engLogForm }, ...prev.englishLogs],
            }));
            setEngLogForm({ date: selectedDate, skill: 'reading', minutes: 30, topic: '', notes: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.dateLabel} type="date" value={engLogForm.date} onChange={(e) => setEngLogForm({ ...engLogForm, date: e.target.value })} />
            <Select label={t.englishSkill} value={engLogForm.skill} onChange={(e) => setEngLogForm({ ...engLogForm, skill: e.target.value as EnglishSkill })}>
              <option value="reading">{t.reading}</option>
              <option value="listening">{t.listening}</option>
              <option value="speaking">{t.speaking}</option>
              <option value="writing">{t.writing}</option>
              <option value="vocabulary">{t.vocabulary}</option>
            </Select>
          </div>
          <Input label={t.topic} required value={engLogForm.topic} onChange={(e) => setEngLogForm({ ...engLogForm, topic: e.target.value })} />
          <Input label={t.englishMinutes} type="number" min={1} value={engLogForm.minutes} onChange={(e) => setEngLogForm({ ...engLogForm, minutes: Number(e.target.value) || 1 })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'courses'} onClose={() => setModal(null)} title={t.addCourse}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!courseForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              courses: [{ id: generateId('crs'), status: 'in_progress', ...courseForm }, ...prev.courses],
            }));
            setCourseForm({ title: '', provider: '', category: 'Finance', completedModules: 0, totalModules: 10, url: '', notes: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.courseTitleLabel} required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.provider} value={courseForm.provider} onChange={(e) => setCourseForm({ ...courseForm, provider: e.target.value })} />
            <Input label={t.category} value={courseForm.category} onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.completedModules} type="number" min={0} value={courseForm.completedModules} onChange={(e) => setCourseForm({ ...courseForm, completedModules: Number(e.target.value) || 0 })} />
            <Input label={t.totalModules} type="number" min={1} value={courseForm.totalModules} onChange={(e) => setCourseForm({ ...courseForm, totalModules: Math.max(1, Number(e.target.value) || 1) })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'skills'} onClose={() => setModal(null)} title={t.addSkill}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!skillForm.name.trim()) return;
            updateState((prev) => ({
              ...prev,
              skills: [{ id: generateId('skl'), ...skillForm }, ...prev.skills],
            }));
            setSkillForm({ name: '', category: 'Analysis', currentLevel: 3, targetLevel: 8, hoursPracticed: 0, notes: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.skillNameLabel} required value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} />
          <Input label={t.category} value={skillForm.category} onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.currentLevel} type="number" min={1} max={10} value={skillForm.currentLevel} onChange={(e) => setSkillForm({ ...skillForm, currentLevel: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} />
            <Input label={t.targetLevel} type="number" min={1} max={10} value={skillForm.targetLevel} onChange={(e) => setSkillForm({ ...skillForm, targetLevel: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
