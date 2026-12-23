import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Printer } from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { createEmptyYearPrep } from '../store/storage';
import { categoryLabels } from '../i18n/translations';
import { GoalCategory, MonthlyReview, QuarterlyReview } from '../types';
import {
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  generateId,
  getGoalProgress,
  getMonthsForYear,
  roundCurrency,
} from '../utils/dateAndStats';
import { getQuarterDateRange, isGoalInRange } from '../utils/period';
import {
  Button,
  Input,
  Modal,
  PageHeader,
  SegmentedTabs,
  Select,
  Textarea,
} from '../components/ui';
import { computeQuarterRadialRings } from '../utils/analytics';
import { CHART_COLORS } from '../components/charts/AnalyticsCharts';
import {
  ConcentricRadialRings,
  GradientAreaChartCard,
  MilestoneTimeline,
} from '../components/charts/AdvancedCharts';

const CATEGORIES: GoalCategory[] = ['career', 'finance', 'health', 'learning', 'business', 'personal', 'relationships', 'mindset'];
const QUARTERS: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

export function ReviewView() {
  const { state, t, activeYear, selectedDate, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const nextYear = activeYear + 1;
  const nextYearKey = String(nextYear);

  const yearMonths = useMemo(() => getMonthsForYear(activeYear), [activeYear]);

  const [tab, setTab] = useState<'monthly' | 'quarterly' | 'achievements' | 'prep_next'>('monthly');
  const [activeMonth, setActiveMonth] = useState(() =>
    yearMonths.includes(selectedDate.slice(0, 7)) ? selectedDate.slice(0, 7) : yearMonths[0]
  );
  const [activeQuarter, setActiveQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>('Q1');

  useEffect(() => {
    if (!activeMonth.startsWith(`${activeYear}-`)) {
      setActiveMonth(yearMonths[0]);
    }
  }, [activeYear, yearMonths, activeMonth]);

  const quarterKey = `${activeYear}-${activeQuarter}`;
  const legacyQuarterKey = activeYear === 2027 ? activeQuarter : '';

  const [mDraft, setMDraft] = useState<MonthlyReview>(
    state.monthlyReviews[activeMonth] || {
      month: activeMonth,
      score: 0,
      highlights: '',
      lowlights: '',
      lessons: '',
      nextMonthFocus: '',
      updatedAt: '',
    }
  );
  const [qDraft, setQDraft] = useState<QuarterlyReview>(
    state.quarterlyReviews[quarterKey] ||
      (legacyQuarterKey ? state.quarterlyReviews[legacyQuarterKey] : undefined) || {
        quarter: activeQuarter,
        year: activeYear,
        score: 0,
        wins: '',
        bottlenecks: '',
        lessons: '',
        nextQuarterFocus: '',
        updatedAt: '',
      }
  );

  useEffect(() => {
    setMDraft(
      state.monthlyReviews[activeMonth] || {
        month: activeMonth,
        score: 0,
        highlights: '',
        lowlights: '',
        lessons: '',
        nextMonthFocus: '',
        updatedAt: '',
      }
    );
  }, [activeMonth, state.monthlyReviews]);

  useEffect(() => {
    setQDraft(
      state.quarterlyReviews[quarterKey] ||
        (legacyQuarterKey ? state.quarterlyReviews[legacyQuarterKey] : undefined) || {
          quarter: activeQuarter,
          year: activeYear,
          score: 0,
          wins: '',
          bottlenecks: '',
          lessons: '',
          nextQuarterFocus: '',
          updatedAt: '',
        }
    );
  }, [quarterKey, legacyQuarterKey, activeQuarter, activeYear, state.quarterlyReviews]);

  // Achievements / Lessons Modals
  const [achModal, setAchModal] = useState(false);
  const [achForm, setAchForm] = useState({ title: '', date: selectedDate, category: 'career' as GoalCategory, impact: '' });
  const [lesModal, setLesModal] = useState(false);
  const [lesForm, setLesForm] = useState({ title: '', date: selectedDate, category: 'personal' as GoalCategory, takeaway: '' });

  // Live metrics for activeMonth
  const mTasks = useMemo(() => state.tasks.filter((tk) => tk.date.startsWith(activeMonth)), [state.tasks, activeMonth]);
  const mTasksDone = mTasks.filter((tk) => tk.completed).length;
  const mInc = roundCurrency(
    state.transactions.filter((tx) => tx.date.startsWith(activeMonth) && tx.type === 'income').reduce((a, b) => a + b.amount, 0)
  );
  const mExp = roundCurrency(
    state.transactions.filter((tx) => tx.date.startsWith(activeMonth) && tx.type === 'expense').reduce((a, b) => a + b.amount, 0)
  );

  // Live completed / incomplete goals scoped to activeYear
  const yearRange = useMemo(
    () => ({ start: `${activeYear}-01-01`, end: `${activeYear}-12-31` }),
    [activeYear]
  );
  const yearGoals = useMemo(
    () => state.goals.filter((g) => !g.archived && isGoalInRange(g, yearRange)),
    [state.goals, yearRange]
  );
  const completedGoals = useMemo(
    () => yearGoals.filter((g) => g.status === 'completed' || getGoalProgress(g) === 100),
    [yearGoals]
  );
  const incompleteGoals = useMemo(
    () => yearGoals.filter((g) => g.status !== 'completed' && getGoalProgress(g) < 100),
    [yearGoals]
  );

  const yearAchievements = useMemo(
    () => state.achievements.filter((a) => a.date.startsWith(`${activeYear}-`)),
    [state.achievements, activeYear]
  );
  const yearLessons = useMemo(
    () => state.lessons.filter((l) => l.date.startsWith(`${activeYear}-`)),
    [state.lessons, activeYear]
  );

  // Quarter-scoped goals snapshot
  const quarterGoals = useMemo(() => {
    const qNum = Number(activeQuarter.slice(1)) as 1 | 2 | 3 | 4;
    const [start, end] = getQuarterDateRange(activeYear, qNum);
    return state.goals.filter((g) => !g.archived && g.targetDate >= start && g.targetDate <= end);
  }, [state.goals, activeYear, activeQuarter]);
  const qCompletedCount = quarterGoals.filter((g) => g.status === 'completed' || getGoalProgress(g) === 100).length;
  const qIncompleteCount = quarterGoals.length - qCompletedCount;

  // Next Year Prep stored dynamically in yearlyPreps[nextYear] (and synced to legacy prep2028 when nextYear === 2028)
  const storedPrep =
    state.yearlyPreps?.[nextYearKey] ||
    (nextYear === 2028 ? state.prep2028 : undefined) ||
    createEmptyYearPrep();
  const [prep, setPrep] = useState(storedPrep);
  useEffect(() => {
    setPrep(
      state.yearlyPreps?.[nextYearKey] ||
        (nextYear === 2028 ? state.prep2028 : undefined) ||
        createEmptyYearPrep()
    );
  }, [nextYearKey, nextYear, state.yearlyPreps, state.prep2028]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t.reviewTitle} — ${activeYear}`}
        description={t.reviewDesc}
        actions={
          <Button variant="secondary" onClick={() => window.print()} className="no-print">
            <Printer className="w-4 h-4" />
            {t.printReport}
          </Button>
        }
      />

      {/* Hero Year-in-Review Visual Analytics (Images 4 & 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch no-print">
        <ConcentricRadialRings
          title={`${t.quarterlyCommand} (${activeYear})`}
          subtitle={t.quarterlyCommandSub}
          items={computeQuarterRadialRings(state, activeYear)}
          centerValue={`${Math.round(
            yearMonths.reduce((acc, mk) => acc + (state.monthlyReviews[mk]?.score ?? 0), 0) /
              Math.max(
                1,
                yearMonths.filter((mk) => typeof state.monthlyReviews[mk]?.score === 'number' && state.monthlyReviews[mk].score > 0).length
              )
          )}/10`}
          centerLabel={t.satisfactionScore}
          mode="full"
          isDark={state.settings.theme === 'dark'}
          emptyMessage={t.noDataYet}
          accent="violet"
        />

        <GradientAreaChartCard
          title={`${t.satisfactionScore} (${activeYear})`}
          data={yearMonths.map((mk) => ({
            month: formatMonthLabel(mk, lang, 'short'),
            score: state.monthlyReviews[mk]?.score ?? 0,
          }))}
          xKey="month"
          series={[{ key: 'score', label: t.satisfactionScore, color: CHART_COLORS.cyan }]}
          isDark={state.settings.theme === 'dark'}
          emptyMessage={t.noDataYet}
          valueFormatter={(v) => `${v}/10`}
          height={224}
          accent="cyan"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <SegmentedTabs
          tabs={[
            { id: 'monthly', label: t.tabMonthlyReview },
            { id: 'quarterly', label: t.tabQuarterlyReview },
            { id: 'achievements', label: t.tabAchievements },
            { id: 'prep_next', label: `${t.tabPrep2028} (${nextYear})` },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'monthly' && (
          <select
            value={activeMonth}
            onChange={(e) => setActiveMonth(e.target.value)}
            className="rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] min-h-[36px]"
          >
            {yearMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m, lang, 'long')} {activeYear}
              </option>
            ))}
          </select>
        )}

        {tab === 'quarterly' && (
          <SegmentedTabs
            tabs={QUARTERS.map((q) => ({ id: q, label: `${q} ${activeYear}` }))}
            active={activeQuarter}
            onChange={setActiveQuarter}
          />
        )}
      </div>

      {/* Monthly Review */}
      {tab === 'monthly' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-card rounded-xl p-4">
              <span className="text-xs text-[var(--text-secondary)]">{t.tasksCount}</span>
              <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
                {mTasksDone} / {mTasks.length}
              </p>
            </div>
            <div className="surface-card rounded-xl p-4">
              <span className="text-xs text-[var(--text-secondary)]">{t.netCashflow}</span>
              <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
                {formatCurrency(mInc - mExp, state.settings.currency, lang)}
              </p>
            </div>
            <div className="surface-card rounded-xl p-4">
              <span className="text-xs text-[var(--text-secondary)]">{t.satisfactionScore}</span>
              <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
                {mDraft.score} / 10
              </p>
            </div>
          </div>

          <div className="surface-card rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {formatMonthLabel(activeMonth, lang, 'long')} {activeYear}
              </h2>
              <input
                type="range"
                min={0}
                max={10}
                value={mDraft.score}
                onChange={(e) => setMDraft({ ...mDraft, score: Number(e.target.value) })}
                className="w-40 accent-emerald-500"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea label={t.highlights} value={mDraft.highlights} onChange={(e) => setMDraft({ ...mDraft, highlights: e.target.value })} />
              <Textarea label={t.lowlights} value={mDraft.lowlights} onChange={(e) => setMDraft({ ...mDraft, lowlights: e.target.value })} />
              <Textarea label={t.lessonsLearnedLabel} value={mDraft.lessons} onChange={(e) => setMDraft({ ...mDraft, lessons: e.target.value })} />
              <Textarea label={t.nextMonthFocus} value={mDraft.nextMonthFocus} onChange={(e) => setMDraft({ ...mDraft, nextMonthFocus: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    monthlyReviews: {
                      ...prev.monthlyReviews,
                      [activeMonth]: { ...mDraft, month: activeMonth, updatedAt: new Date().toISOString() },
                    },
                  }));
                  showToast(t.saved);
                }}
              >
                {t.saveReview}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Quarterly Review */}
      {tab === 'quarterly' && (
        <div className="surface-card rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-subtle pb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{activeQuarter} {activeYear}</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {t.completedGoals}: {qCompletedCount} · {t.missedGoals}: {qIncompleteCount}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-data text-[var(--text-primary)]">{qDraft.score}/10</span>
              <input
                type="range"
                min={0}
                max={10}
                value={qDraft.score}
                onChange={(e) => setQDraft({ ...qDraft, score: Number(e.target.value) })}
                className="w-36 accent-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Textarea label={t.wins} value={qDraft.wins} onChange={(e) => setQDraft({ ...qDraft, wins: e.target.value })} />
            <Textarea label={t.bottlenecks} value={qDraft.bottlenecks} onChange={(e) => setQDraft({ ...qDraft, bottlenecks: e.target.value })} />
            <Textarea label={t.lessonsLearnedLabel} value={qDraft.lessons} onChange={(e) => setQDraft({ ...qDraft, lessons: e.target.value })} />
            <Textarea label={t.nextQuarterFocus} value={qDraft.nextQuarterFocus} onChange={(e) => setQDraft({ ...qDraft, nextQuarterFocus: e.target.value })} />
          </div>
          <div className="flex justify-end">
            <Button
              onClick={() => {
                updateState((prev) => ({
                  ...prev,
                  quarterlyReviews: {
                    ...prev.quarterlyReviews,
                    [quarterKey]: {
                      ...qDraft,
                      quarter: activeQuarter,
                      year: activeYear,
                      updatedAt: new Date().toISOString(),
                    },
                  },
                }));
                showToast(t.saved);
              }}
            >
              {t.saveReview}
            </Button>
          </div>
        </div>
      )}

      {/* Achievements, Goals Summary & Lessons */}
      {tab === 'achievements' && (
        <div className="space-y-5">
          {yearAchievements.length > 0 && (
            <MilestoneTimeline
              title={`${t.tabAchievements} (${activeYear})`}
              items={yearAchievements
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ach, idx) => ({
                  id: ach.id,
                  periodLabel: ach.date,
                  title: ach.title,
                  description: ach.impact || categoryLabels[ach.category][lang],
                  color: [CHART_COLORS.emerald, CHART_COLORS.violet, CHART_COLORS.cyan, CHART_COLORS.amber][idx % 4],
                }))}
              emptyMessage={t.noAchievementsYet}
            />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="surface-card rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-emerald-500">
                {t.completedGoals} ({completedGoals.length})
              </h3>
              {completedGoals.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">{t.noDataYet}</p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] text-sm">
                  {completedGoals.map((g) => (
                    <li key={g.id} className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-primary)] truncate">{g.title}</span>
                      <span className="text-xs text-[var(--text-muted)]">{categoryLabels[g.category][lang]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-card rounded-xl p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-amber-500">
                {t.missedGoals} ({incompleteGoals.length})
              </h3>
              {incompleteGoals.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">{t.noDataYet}</p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)] text-sm">
                  {incompleteGoals.map((g) => (
                    <li key={g.id} className="py-2 flex justify-between gap-2">
                      <span className="text-[var(--text-primary)] truncate">{g.title}</span>
                      <span className="text-xs font-data text-[var(--text-muted)]">{getGoalProgress(g)}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="surface-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Achievements ({activeYear})
                </h3>
                <Button size="sm" variant="secondary" onClick={() => { setAchForm({ title: '', date: selectedDate, category: 'career', impact: '' }); setAchModal(true); }}>
                  <Plus className="w-3.5 h-3.5" />
                  {t.addAchievement}
                </Button>
              </div>
              {yearAchievements.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-4">{t.noAchievementsYet}</p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {yearAchievements.map((a) => (
                    <li key={a.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)]">{a.title}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {categoryLabels[a.category][lang]} · {formatDateShort(a.date, lang)}
                        </p>
                        {a.impact && <p className="text-xs text-[var(--text-secondary)] mt-1">{a.impact}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, achievements: p.achievements.filter((x) => x.id !== a.id) }))}
                        className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.lessonsLearnedLabel} ({activeYear})
                </h3>
                <Button size="sm" variant="secondary" onClick={() => { setLesForm({ title: '', date: selectedDate, category: 'personal', takeaway: '' }); setLesModal(true); }}>
                  <Plus className="w-3.5 h-3.5" />
                  {t.addLesson}
                </Button>
              </div>
              {yearLessons.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-4">{t.noLessonsYet}</p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {yearLessons.map((l) => (
                    <li key={l.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)]">{l.title}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {categoryLabels[l.category][lang]} · {formatDateShort(l.date, lang)}
                        </p>
                        {l.takeaway && <p className="text-xs text-[var(--text-secondary)] mt-1">{l.takeaway}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, lessons: p.lessons.filter((x) => x.id !== l.id) }))}
                        className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Next Year Preparation */}
      {tab === 'prep_next' && (
        <div className="surface-card rounded-xl p-6 space-y-4 max-w-4xl">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {t.tabPrep2028} · {nextYear}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label={`${t.theme2028} (${nextYear})`} value={prep.theme} onChange={(e) => setPrep({ ...prep, theme: e.target.value })} />
          </div>
          <Textarea label={`${t.vision2028} (${nextYear})`} value={prep.vision} onChange={(e) => setPrep({ ...prep, vision: e.target.value })} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Textarea label={t.keepDoing} value={prep.keepDoing} onChange={(e) => setPrep({ ...prep, keepDoing: e.target.value })} />
            <Textarea label={t.stopDoing} value={prep.stopDoing} onChange={(e) => setPrep({ ...prep, stopDoing: e.target.value })} />
            <Textarea label={t.startDoing} value={prep.startDoing} onChange={(e) => setPrep({ ...prep, startDoing: e.target.value })} />
          </div>
          <Textarea label={`${t.carryOver} (${nextYear})`} value={prep.carryOverGoals} onChange={(e) => setPrep({ ...prep, carryOverGoals: e.target.value })} />
          <div className="flex justify-end">
            <Button
              onClick={() => {
                const updated = { ...prep, year: nextYear, updatedAt: new Date().toISOString() };
                updateState((p) => ({
                  ...p,
                  yearlyPreps: {
                    ...p.yearlyPreps,
                    [nextYearKey]: updated,
                  },
                  prep2028: nextYear === 2028 ? updated : p.prep2028,
                }));
                showToast(t.saved);
              }}
            >
              {t.save}
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={achModal} onClose={() => setAchModal(false)} title={t.addAchievement}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!achForm.title.trim()) return;
            updateState((p) => ({ ...p, achievements: [{ id: generateId('ach'), ...achForm }, ...p.achievements] }));
            setAchForm({ title: '', date: selectedDate, category: 'career', impact: '' });
            setAchModal(false);
            showToast(t.saved);
          }}
        >
          <Input label={t.achievementTitleLabel} required value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Select label={t.category} value={achForm.category} onChange={(e) => setAchForm({ ...achForm, category: e.target.value as GoalCategory })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabels[c][lang]}</option>)}
            </Select>
            <Input label={t.dateLabel} type="date" value={achForm.date} onChange={(e) => setAchForm({ ...achForm, date: e.target.value })} />
          </div>
          <Textarea label={t.impact} value={achForm.impact} onChange={(e) => setAchForm({ ...achForm, impact: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setAchModal(false)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={lesModal} onClose={() => setLesModal(false)} title={t.addLesson}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!lesForm.title.trim()) return;
            updateState((p) => ({ ...p, lessons: [{ id: generateId('les'), ...lesForm }, ...p.lessons] }));
            setLesForm({ title: '', date: selectedDate, category: 'personal', takeaway: '' });
            setLesModal(false);
            showToast(t.saved);
          }}
        >
          <Input label={t.lessonTitleLabel} required value={lesForm.title} onChange={(e) => setLesForm({ ...lesForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Select label={t.category} value={lesForm.category} onChange={(e) => setLesForm({ ...lesForm, category: e.target.value as GoalCategory })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabels[c][lang]}</option>)}
            </Select>
            <Input label={t.dateLabel} type="date" value={lesForm.date} onChange={(e) => setLesForm({ ...lesForm, date: e.target.value })} />
          </div>
          <Textarea label={t.takeaway} value={lesForm.takeaway} onChange={(e) => setLesForm({ ...lesForm, takeaway: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setLesModal(false)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
