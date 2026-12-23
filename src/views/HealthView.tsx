import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Check, Circle, Dumbbell, Moon, BookOpen } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import { buildStarterRoutinesTemplate } from '../store/storage';
import { BookStatus, RoutinePeriod, WorkoutIntensity } from '../types';
import { computeSleepHours, formatDateShort, generateId } from '../utils/dateAndStats';
import { computeHealthAnalytics, computeWeekdayFrequency } from '../utils/analytics';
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
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  DualGradientBarCard,
  WeekdayFrequencyChart,
} from '../components/charts/AdvancedCharts';

type HealthTab = 'workouts' | 'sleep' | 'books' | 'routines';

export function HealthView() {
  const { state, t, period, periodRange, selectedDate, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const weekStartsOn = state.settings.weekStartsOn;
  const periodLabel = formatPeriodLabel(period, lang, weekStartsOn);

  const [tab, setTab] = useState<HealthTab>('workouts');
  const [modal, setModal] = useState<HealthTab | null>(null);

  const [wkForm, setWkForm] = useState({ date: selectedDate, type: 'Strength Training', durationMinutes: 45, intensity: 'moderate' as WorkoutIntensity, exercises: '', notes: '' });
  const [slForm, setSlForm] = useState({ date: selectedDate, bedTime: '23:00', wakeTime: '07:00', hours: 8, quality: 4, notes: '' });
  const [bkForm, setBkForm] = useState({ title: '', author: '', category: 'Finance', pagesRead: 0, totalPages: 250, status: 'reading' as BookStatus, rating: 0, takeaways: '' });
  const [rtForm, setRtForm] = useState({ period: 'morning' as RoutinePeriod, title: '', durationMinutes: 15 });

  const scopedWorkouts = useMemo(
    () => state.workouts.filter((w) => isDateInRange(w.date, periodRange)),
    [state.workouts, periodRange]
  );
  const scopedSleep = useMemo(
    () => state.sleepLogs.filter((s) => isDateInRange(s.date, periodRange)),
    [state.sleepLogs, periodRange]
  );

  const totalActiveMin = useMemo(
    () => scopedWorkouts.reduce((a, w) => a + w.durationMinutes, 0),
    [scopedWorkouts]
  );

  const avgSleep = useMemo(() => {
    if (scopedSleep.length === 0) return 0;
    const sum = scopedSleep.reduce((a, s) => a + s.hours, 0);
    return Number((sum / scopedSleep.length).toFixed(1));
  }, [scopedSleep]);

  const healthAnalytics = useMemo(
    () => computeHealthAnalytics(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );
  const chartTheme = useChartTheme(isDark);
  const hasHealthData =
    scopedWorkouts.length > 0 ||
    scopedSleep.length > 0 ||
    state.books.length > 0 ||
    state.routines.length > 0;
  const finishedBooks = state.books.filter((b) => b.status === 'finished').length;

  const sleepChartData = useMemo(() => {
    return scopedSleep
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((s) => ({ date: s.date.slice(5), hours: s.hours }));
  }, [scopedSleep]);

  const intensityText = (i: WorkoutIntensity) => (i === 'high' ? t.high : i === 'moderate' ? t.moderate : t.low);
  const bookStatusText = (s: BookStatus) => (s === 'finished' ? t.finished : s === 'reading' ? t.reading : t.toRead);
  const periodText = (p: RoutinePeriod) => (p === 'morning' ? t.morning : p === 'afternoon' ? t.afternoon : t.evening);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.healthTitle}
        description={t.healthDesc}
        actions={
          <Button onClick={() => setModal(tab)}>
            <Plus className="w-4 h-4" />
            {tab === 'workouts' ? t.logWorkout : tab === 'sleep' ? t.logSleep : tab === 'books' ? t.addBook : t.addRoutine}
          </Button>
        }
      />

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card kpi-accent-emerald rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[var(--text-secondary)]">{t.weeklyMinutes}</span>
            <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
              {totalActiveMin} <span className="text-sm font-normal text-[var(--text-muted)]">min</span>
            </p>
          </div>
          <Dumbbell className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="surface-card kpi-accent-cyan rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[var(--text-secondary)]">{t.avgSleep}</span>
            <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
              {avgSleep} <span className="text-sm font-normal text-[var(--text-muted)]">h</span>
            </p>
          </div>
          <Moon className="w-5 h-5 text-cyan-500" />
        </div>
        <div className="surface-card kpi-accent-violet rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[var(--text-secondary)]">{t.tabBooks}</span>
            <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
              {state.books.filter((b) => b.status === 'finished').length}
              <span className="text-sm font-normal text-[var(--text-muted)]"> / {state.books.length}</span>
            </p>
          </div>
          <BookOpen className="w-5 h-5 text-[var(--brand-violet-text)]" />
        </div>
      </div>

      {hasHealthData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
          <DualGradientBarCard
            title={t.workoutConsistency}
            subtitle={periodLabel}
            data={healthAnalytics.monthly as Array<Record<string, string | number>>}
            xKey="month"
            series={[{ key: 'minutes', label: t.durationMin, color: CHART_COLORS.emerald }]}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            valueFormatter={(v) => `${v} min`}
            height={196}
            accent="emerald"
          />

          <WeekdayFrequencyChart
            title={t.mostFrequentDay}
            subtitle={`${t.tabWorkouts} · ${periodLabel}`}
            data={computeWeekdayFrequency(
              scopedWorkouts.map((w) => w.date),
              lang,
              state.settings.weekStartsOn
            )}
            isDark={isDark}
            color={CHART_COLORS.emerald}
            emptyMessage={t.noDataYet}
          />

          <DonutChartCard
            title={t.readingProgress}
            subtitle={t.tabBooks}
            data={healthAnalytics.readingBreakdown}
            centerValue={`${finishedBooks}/${state.books.length}`}
            centerLabel={t.finished}
            isDark={isDark}
            emptyMessage={t.noBooksYet}
            size={152}
            layout="stacked"
            accent="violet"
          />

          <DualGradientBarCard
            title={t.monthlyHealthPerf}
            data={healthAnalytics.monthly as Array<Record<string, string | number>>}
            xKey="month"
            series={[
              { key: 'workouts', label: t.tabWorkouts, color: CHART_COLORS.cyan },
              { key: 'routines', label: t.tabRoutines, color: CHART_COLORS.violet },
            ]}
            isDark={isDark}
            emptyMessage={t.noDataYet}
            height={196}
          />
        </div>
      )}

      <SegmentedTabs
        tabs={[
          { id: 'workouts', label: t.tabWorkouts, count: scopedWorkouts.length },
          { id: 'sleep', label: t.tabSleep, count: scopedSleep.length },
          { id: 'books', label: t.tabBooks, count: state.books.length },
          { id: 'routines', label: t.tabRoutines, count: state.routines.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {/* Workouts */}
      {tab === 'workouts' && (
        scopedWorkouts.length === 0 ? (
          <EmptyState
            title={t.noWorkoutsYet}
            description={t.healthDesc}
            action={<Button onClick={() => setModal('workouts')}><Plus className="w-4 h-4" />{t.logWorkout}</Button>}
          />
        ) : (
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-subtle bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-secondary)]">
                    <th className="text-start px-4 py-3 font-medium">{t.dateLabel}</th>
                    <th className="text-start px-4 py-3 font-medium">{t.workoutType}</th>
                    <th className="text-start px-4 py-3 font-medium">{t.intensity}</th>
                    <th className="text-end px-4 py-3 font-medium">{t.durationMin}</th>
                    <th className="w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {scopedWorkouts.slice().sort((a, b) => b.date.localeCompare(a.date)).map((w) => (
                    <tr key={w.id}>
                      <td className="px-4 py-2.5 text-xs font-data text-[var(--text-secondary)]">{formatDateShort(w.date, lang)}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-[var(--text-primary)]">{w.type}</div>
                        {w.exercises && <div className="text-xs text-[var(--text-muted)]">{w.exercises}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)]">{intensityText(w.intensity)}</td>
                      <td className="px-4 py-2.5 text-end font-data text-xs text-[var(--text-primary)]">{w.durationMinutes} min</td>
                      <td className="px-3 py-2.5 text-end">
                        <button
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, workouts: p.workouts.filter((x) => x.id !== w.id) }))}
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
        )
      )}

      {/* Sleep */}
      {tab === 'sleep' && (
        <div className="space-y-4">
          {sleepChartData.length >= 2 && (
            <ChartCard title={t.sleepTrend} subtitle={`${t.avgSleep}: ${avgSleep}h`}>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sleepChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 12]} tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} unit="h" />
                    <Tooltip
                      formatter={(v) => [`${Number(v ?? 0)}h`, t.sleepHours]}
                      contentStyle={tooltipStyle(isDark)}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke={CHART_COLORS.cyan}
                      fill={CHART_COLORS.cyan}
                      fillOpacity={isDark ? 0.16 : 0.12}
                      strokeWidth={2}
                      animationDuration={550}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          )}

          {scopedSleep.length === 0 ? (
            <EmptyState
              title={t.noSleepYet}
              description={t.healthDesc}
              action={<Button onClick={() => setModal('sleep')}><Plus className="w-4 h-4" />{t.logSleep}</Button>}
            />
          ) : (
            <div className="surface-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-subtle bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-secondary)]">
                      <th className="text-start px-4 py-3 font-medium">{t.dateLabel}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.bedTime} → {t.wakeTime}</th>
                      <th className="text-end px-4 py-3 font-medium">{t.sleepHours}</th>
                      <th className="text-end px-4 py-3 font-medium">{t.quality}</th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {scopedSleep.slice().sort((a, b) => b.date.localeCompare(a.date)).map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-2.5 text-xs font-data text-[var(--text-secondary)]">{formatDateShort(s.date, lang)}</td>
                        <td className="px-4 py-2.5 text-xs font-data text-[var(--text-primary)]">{s.bedTime} → {s.wakeTime}</td>
                        <td className="px-4 py-2.5 text-end font-data text-xs font-medium text-[var(--text-primary)]">{s.hours}h</td>
                        <td className="px-4 py-2.5 text-end font-data text-xs text-[var(--text-secondary)]">{s.quality}/5</td>
                        <td className="px-3 py-2.5 text-end">
                          <button
                            type="button"
                            onClick={() => updateState((p) => ({ ...p, sleepLogs: p.sleepLogs.filter((x) => x.id !== s.id) }))}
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

      {/* Books Reading Tracker */}
      {tab === 'books' && (
        state.books.length === 0 ? (
          <EmptyState
            title={t.noBooksYet}
            description={t.healthDesc}
            action={<Button onClick={() => setModal('books')}><Plus className="w-4 h-4" />{t.addBook}</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.books.map((bk) => {
              const pct = bk.totalPages > 0 ? Math.min(100, Math.round((bk.pagesRead / bk.totalPages) * 100)) : 0;
              return (
                <div key={bk.id} className="surface-card rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--text-muted)]">
                        {bk.category} · {bookStatusText(bk.status)}
                        {bk.rating > 0 ? ` · ${bk.rating}/5` : ''}
                      </p>
                      <h3 className="text-base font-semibold text-[var(--text-primary)] truncate mt-0.5">{bk.title}</h3>
                      {bk.author && <p className="text-xs text-[var(--text-secondary)]">{bk.author}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => updateState((p) => ({ ...p, books: p.books.filter((x) => x.id !== bk.id) }))}
                      className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <ProgressBar value={pct} />
                  <div className="flex items-center justify-between text-xs font-data">
                    <span className="text-[var(--text-secondary)]">
                      {bk.pagesRead} / {bk.totalPages} ({pct}%)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateState((p) => ({
                            ...p,
                            books: p.books.map((x) => {
                              if (x.id !== bk.id) return x;
                              const nextPages = Math.min(x.totalPages, x.pagesRead + 20);
                              const isDone = nextPages >= x.totalPages;
                              return {
                                ...x,
                                pagesRead: nextPages,
                                status: isDone ? 'finished' : 'reading',
                                finishedAt: isDone ? x.finishedAt || selectedDate : x.finishedAt,
                              };
                            }),
                          }))
                        }
                        className="px-2 py-1 rounded bg-[var(--bg-elevated)] border border-subtle cursor-pointer"
                      >
                        +20p
                      </button>
                    </div>
                  </div>
                  {bk.takeaways && <p className="text-xs text-[var(--text-secondary)] pt-1 border-t border-subtle">{bk.takeaways}</p>}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Personal Routines */}
      {tab === 'routines' && (
        state.routines.length === 0 ? (
          <EmptyState
            title={t.noRoutinesYet}
            description={t.healthDesc}
            action={<Button onClick={() => setModal('routines')}><Plus className="w-4 h-4" />{t.addRoutine}</Button>}
            secondaryAction={
              <Button
                variant="secondary"
                onClick={() => {
                  updateState((p) => ({ ...p, routines: [...p.routines, ...buildStarterRoutinesTemplate()] }));
                  showToast(t.saved);
                }}
              >
                {t.loadRoutinesTemplate}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['morning', 'afternoon', 'evening'] as RoutinePeriod[]).map((period) => {
              const items = state.routines.filter((r) => r.period === period);
              return (
                <div key={period} className="surface-card rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-subtle pb-2.5">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{periodText(period)}</h3>
                    <span className="text-xs font-data text-[var(--text-muted)]">
                      {items.filter((i) => i.completedDates[selectedDate]).length}/{items.length}
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4">{t.noItemsYet}</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((rt) => {
                        const done = Boolean(rt.completedDates[selectedDate]);
                        return (
                          <li key={rt.id} className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateState((p) => ({
                                  ...p,
                                  routines: p.routines.map((x) => {
                                    if (x.id !== rt.id) return x;
                                    const next = { ...x.completedDates };
                                    if (next[selectedDate]) delete next[selectedDate];
                                    else next[selectedDate] = true;
                                    return { ...x, completedDates: next };
                                  }),
                                }))
                              }
                              className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer"
                            >
                              {done ? (
                                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                              )}
                              <span className={`text-sm truncate ${done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                                {rt.title}
                              </span>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[11px] font-data text-[var(--text-muted)]">{rt.durationMinutes}m</span>
                              <button
                                type="button"
                                onClick={() => updateState((p) => ({ ...p, routines: p.routines.filter((x) => x.id !== rt.id) }))}
                                className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Modals */}
      <Modal open={modal === 'workouts'} onClose={() => setModal(null)} title={t.logWorkout}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            updateState((p) => ({ ...p, workouts: [{ id: generateId('wk'), ...wkForm }, ...p.workouts] }));
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.workoutType} required value={wkForm.type} onChange={(e) => setWkForm({ ...wkForm, type: e.target.value })} />
          <div className="grid grid-cols-3 gap-3">
            <Input label={t.dateLabel} type="date" value={wkForm.date} onChange={(e) => setWkForm({ ...wkForm, date: e.target.value })} />
            <Input label={t.durationMin} type="number" min={1} value={wkForm.durationMinutes} onChange={(e) => setWkForm({ ...wkForm, durationMinutes: Number(e.target.value) || 1 })} />
            <Select label={t.intensity} value={wkForm.intensity} onChange={(e) => setWkForm({ ...wkForm, intensity: e.target.value as WorkoutIntensity })}>
              <option value="low">{t.low}</option>
              <option value="moderate">{t.moderate}</option>
              <option value="high">{t.high}</option>
            </Select>
          </div>
          <Textarea label={t.exercises} value={wkForm.exercises} onChange={(e) => setWkForm({ ...wkForm, exercises: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'sleep'} onClose={() => setModal(null)} title={t.logSleep}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            updateState((p) => ({ ...p, sleepLogs: [{ id: generateId('slp'), ...slForm }, ...p.sleepLogs] }));
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.dateLabel} type="date" value={slForm.date} onChange={(e) => setSlForm({ ...slForm, date: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t.bedTime}
              type="time"
              value={slForm.bedTime}
              onChange={(e) => {
                const bedTime = e.target.value;
                setSlForm({ ...slForm, bedTime, hours: computeSleepHours(bedTime, slForm.wakeTime) });
              }}
            />
            <Input
              label={t.wakeTime}
              type="time"
              value={slForm.wakeTime}
              onChange={(e) => {
                const wakeTime = e.target.value;
                setSlForm({ ...slForm, wakeTime, hours: computeSleepHours(slForm.bedTime, wakeTime) });
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.sleepHours} type="number" step="0.5" min={0} max={24} value={slForm.hours} onChange={(e) => setSlForm({ ...slForm, hours: Number(e.target.value) || 0 })} />
            <Input label={t.quality} type="number" min={1} max={5} value={slForm.quality} onChange={(e) => setSlForm({ ...slForm, quality: Math.max(1, Math.min(5, Number(e.target.value) || 1)) })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'books'} onClose={() => setModal(null)} title={t.addBook}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!bkForm.title.trim()) return;
            updateState((p) => ({
              ...p,
              books: [
                {
                  id: generateId('bk'),
                  ...bkForm,
                  finishedAt: bkForm.status === 'finished' ? selectedDate : undefined,
                },
                ...p.books,
              ],
            }));
            setBkForm({ title: '', author: '', category: 'Finance', pagesRead: 0, totalPages: 250, status: 'reading', rating: 0, takeaways: '' });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.bookTitleLabel} required value={bkForm.title} onChange={(e) => setBkForm({ ...bkForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.author} value={bkForm.author} onChange={(e) => setBkForm({ ...bkForm, author: e.target.value })} />
            <Select label={t.status} value={bkForm.status} onChange={(e) => setBkForm({ ...bkForm, status: e.target.value as BookStatus })}>
              <option value="to_read">{t.toRead}</option>
              <option value="reading">{t.reading}</option>
              <option value="finished">{t.finished}</option>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label={t.pagesRead} type="number" min={0} value={bkForm.pagesRead} onChange={(e) => setBkForm({ ...bkForm, pagesRead: Number(e.target.value) || 0 })} />
            <Input label={t.totalPages} type="number" min={1} value={bkForm.totalPages} onChange={(e) => setBkForm({ ...bkForm, totalPages: Math.max(1, Number(e.target.value) || 1) })} />
            <Input label={t.rating} type="number" min={0} max={5} value={bkForm.rating} onChange={(e) => setBkForm({ ...bkForm, rating: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })} />
          </div>
          <Textarea label={t.takeaways} value={bkForm.takeaways} onChange={(e) => setBkForm({ ...bkForm, takeaways: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'routines'} onClose={() => setModal(null)} title={t.addRoutine}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!rtForm.title.trim()) return;
            updateState((p) => ({
              ...p,
              routines: [...p.routines, { id: generateId('rt'), ...rtForm, completedDates: {} }],
            }));
            setRtForm({ period: 'morning', title: '', durationMinutes: 15 });
            setModal(null);
            showToast(t.saved);
          }}
        >
          <Input label={t.routineTitleLabel} required value={rtForm.title} onChange={(e) => setRtForm({ ...rtForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Select label={t.period} value={rtForm.period} onChange={(e) => setRtForm({ ...rtForm, period: e.target.value as RoutinePeriod })}>
              <option value="morning">{t.morning}</option>
              <option value="afternoon">{t.afternoon}</option>
              <option value="evening">{t.evening}</option>
            </Select>
            <Input label={t.durationMin} type="number" min={1} value={rtForm.durationMinutes} onChange={(e) => setRtForm({ ...rtForm, durationMinutes: Number(e.target.value) || 1 })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
