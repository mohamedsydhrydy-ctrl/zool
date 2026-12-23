import React, { useMemo, useState } from 'react';
import { Plus, Check, Pencil, Trash2, CheckSquare, Flame, Archive, ArchiveRestore } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import { GoalCategory, Habit } from '../types';
import { categoryLabels } from '../i18n/translations';
import {
  formatMonthLabel,
  generateId,
  getAllDaysForYear,
  getHabitConsistencyForDates,
  getHabitStreaks,
  getMonthDays,
  getMonthsForYear,
  getWeekDates,
} from '../utils/dateAndStats';
import { computeWeekdayFrequency } from '../utils/analytics';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  MinimalStatCard,
  Modal,
  PageHeader,
  Select,
} from '../components/ui';
import {
  CHART_COLORS,
  ChartCard,
  ChartEmptyState,
  RadialGauge,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  ActivityHeatmapPanel,
  GradientAreaChartCard,
  WeekdayFrequencyChart,
} from '../components/charts/AdvancedCharts';

const CATEGORIES: GoalCategory[] = [
  'health',
  'learning',
  'career',
  'business',
  'finance',
  'personal',
  'relationships',
  'mindset',
];

export function HabitsView() {
  const { state, t, activeYear, selectedDate, setSelectedDate, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'health' as GoalCategory,
    cue: '',
    targetPerWeek: 7,
  });

  const visibleHabits = useMemo(
    () => (showArchived ? state.habits : state.habits.filter((h) => !h.archived)),
    [state.habits, showArchived]
  );

  const weekDates = useMemo(
    () => getWeekDates(selectedDate, state.settings.weekStartsOn),
    [selectedDate, state.settings.weekStartsOn]
  );

  const selectedMonthKey = selectedDate.slice(0, 7);
  const monthDays = useMemo(() => {
    const [yy, mm] = selectedMonthKey.split('-').map(Number);
    return getMonthDays(yy || activeYear, (mm || 1) - 1);
  }, [selectedMonthKey, activeYear]);

  const yearDays = useMemo(() => getAllDaysForYear(activeYear), [activeYear]);

  // Build heatmap intensity per day of activeYear honoring weekStartsOn and leap years
  const heatmapDays = useMemo(() => {
    const maxHabits = Math.max(1, visibleHabits.length);
    return yearDays.map((d) => {
      const count = visibleHabits.reduce((acc, h) => acc + (h.logs[d] ? 1 : 0), 0);
      const ratio = count / maxHabits;
      const level: 0 | 1 | 2 | 3 | 4 =
        count === 0 ? 0 : ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
      return { date: d, count, level };
    });
  }, [yearDays, visibleHabits]);

  const totalCheckInsYear = useMemo(
    () => heatmapDays.reduce((acc, d) => acc + d.count, 0),
    [heatmapDays]
  );

  const activeDaysYear = useMemo(
    () => heatmapDays.filter((d) => d.count > 0).length,
    [heatmapDays]
  );

  const weekdayFreq = useMemo(() => {
    const allCompletedDates: string[] = [];
    for (const h of visibleHabits) {
      for (const [d, v] of Object.entries(h.logs)) {
        if (v && d.startsWith(`${activeYear}-`)) allCompletedDates.push(d);
      }
    }
    return computeWeekdayFrequency(allCompletedDates, lang, state.settings.weekStartsOn);
  }, [visibleHabits, activeYear, lang, state.settings.weekStartsOn]);

  const monthlyStats = useMemo(() => {
    return getMonthsForYear(activeYear).map((mKey) => {
      const [yy, mm] = mKey.split('-').map(Number);
      const days = getMonthDays(yy, mm - 1);
      if (visibleHabits.length === 0) {
        return { month: formatMonthLabel(mKey, lang, 'short'), rate: 0 };
      }
      const avg =
        visibleHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, days), 0) /
        visibleHabits.length;
      return { month: formatMonthLabel(mKey, lang, 'short'), rate: Math.round(avg) };
    });
  }, [activeYear, visibleHabits, lang]);

  const weeklyAvg = useMemo(() => {
    if (visibleHabits.length === 0) return 0;
    return Math.round(
      visibleHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, weekDates), 0) /
        visibleHabits.length
    );
  }, [visibleHabits, weekDates]);

  const monthlyAvg = useMemo(() => {
    if (visibleHabits.length === 0) return 0;
    return Math.round(
      visibleHabits.reduce((acc, h) => acc + getHabitConsistencyForDates(h, monthDays), 0) /
        visibleHabits.length
    );
  }, [visibleHabits, monthDays]);

  const dailyAvg = useMemo(() => {
    if (visibleHabits.length === 0) return 0;
    const doneToday = visibleHabits.reduce((acc, h) => acc + (h.logs[selectedDate] ? 1 : 0), 0);
    return Math.round((doneToday / visibleHabits.length) * 100);
  }, [visibleHabits, selectedDate]);

  const weeklySeries = useMemo(() => {
    return weekDates.map((d) => {
      const [yy, mm, dd] = d.split('-').map(Number);
      const dt = new Date(yy, mm - 1, dd);
      const label = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'short',
      }).format(dt);
      const done = visibleHabits.reduce((acc, h) => acc + (h.logs[d] ? 1 : 0), 0);
      const total = visibleHabits.length;
      const rate = total > 0 ? Math.round((done / total) * 100) : 0;
      return { date: d, label, done, total, rate, isSelected: d === selectedDate };
    });
  }, [visibleHabits, weekDates, selectedDate, lang]);

  const habitComparison = useMemo(() => {
    return visibleHabits.map((h) => ({
      name: h.name.length > 18 ? `${h.name.slice(0, 17)}…` : h.name,
      fullName: h.name,
      rate: getHabitConsistencyForDates(h, monthDays),
    }));
  }, [visibleHabits, monthDays]);

  const bestOverallStreak = useMemo(() => {
    return visibleHabits.reduce((mx, h) => Math.max(mx, getHabitStreaks(h, selectedDate).best), 0);
  }, [visibleHabits, selectedDate]);

  const chartTheme = useChartTheme(isDark);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', category: 'health', cue: '', targetPerWeek: 7 });
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setForm({ name: h.name, category: h.category, cue: h.cue, targetPerWeek: h.targetPerWeek });
    setModalOpen(true);
  };

  const saveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === editing.id ? { ...h, ...form, name: form.name.trim() } : h
        ),
      }));
    } else {
      updateState((prev) => ({
        ...prev,
        habits: [
          ...prev.habits,
          {
            id: generateId('hab'),
            ...form,
            name: form.name.trim(),
            logs: {},
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    }
    setModalOpen(false);
    showToast(t.saved);
  };

  const toggleLog = (habitId: string, dateISO: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextLogs = { ...h.logs };
        if (nextLogs[dateISO]) delete nextLogs[dateISO];
        else nextLogs[dateISO] = true;
        return { ...h, logs: nextLogs };
      }),
    }));
  };

  const deleteHabit = (id: string) => {
    updateState((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    showToast(t.saved);
  };

  const toggleArchiveHabit = (id: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, archived: !h.archived } : h)),
    }));
    showToast(t.saved);
  };

  const archivedCount = state.habits.filter((h) => h.archived).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.habitsTitle}
        description={t.habitsDesc}
        actions={
          <>
            {archivedCount > 0 && (
              <Button variant="secondary" onClick={() => setShowArchived((v) => !v)}>
                {showArchived ? t.hideArchived : `${t.showArchived} (${archivedCount})`}
              </Button>
            )}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-2 text-xs font-data text-[var(--text-primary)] min-h-[40px]"
            />
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              {t.addHabit}
            </Button>
          </>
        }
      />

      {state.habits.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-5 h-5" />}
          title={t.noHabitsYet}
          description={t.noHabitsDesc}
          action={
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              {t.addHabit}
            </Button>
          }
        />
      ) : (
        <>
          {/* Hero Full-Year Amber/Ember Activity Heatmap (Image 3) */}
          <ActivityHeatmapPanel
            title={`${t.heatmapTitle} (${activeYear})`}
            subtitle={`${totalCheckInsYear} · ${activeDaysYear}/${yearDays.length} ${t.days}`}
            days={heatmapDays}
            year={activeYear}
            lang={lang}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            lessLabel={t.less}
            moreLabel={t.more}
          />

          {/* 4 Minimal Centered Stat Cards (Image 3 middle row) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MinimalStatCard
              value={totalCheckInsYear}
              unit={t.completed}
              label={`${activeYear}`}
              sublabel={`${visibleHabits.filter((h) => h.logs[selectedDate]).length}/${visibleHabits.length} · ${selectedDate.slice(5)}`}
              tone="amber"
            />
            <MinimalStatCard
              value={activeDaysYear}
              unit={t.days}
              label={`/ ${yearDays.length}`}
              sublabel={`${t.thisWeek}: ${weeklyAvg}%`}
            />
            <MinimalStatCard
              value={monthlyAvg}
              unit="%"
              label={t.consistency}
              sublabel={formatMonthLabel(selectedMonthKey, lang, 'short')}
              tone="amber"
            />
            <MinimalStatCard
              value={bestOverallStreak}
              unit={t.days}
              label={t.bestStreak}
              icon={<Flame className="w-4 h-4 text-amber-500" />}
            />
          </div>

          {/* 6/6 Split: Ember Monthly Area Trend + Peak Weekday Bar Chart (Image 3 bottom row) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <GradientAreaChartCard
              title={`${t.monthlyHabitStats} (${activeYear})`}
              subtitle={`${totalCheckInsYear} · 12m`}
              data={monthlyStats as Array<Record<string, string | number>>}
              xKey="month"
              series={[{ key: 'rate', label: t.consistency, color: CHART_COLORS.ember }]}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              valueFormatter={(v) => `${v}%`}
              height={196}
              accent="amber"
            />

            <WeekdayFrequencyChart
              title={t.mostFrequentDay}
              subtitle={`${t.mostFrequentDay} · ${activeYear}`}
              data={weekdayFreq}
              isDark={isDark}
              color={CHART_COLORS.ember}
              emptyMessage={t.noDataYet}
            />
          </div>

          {/* Weekly Habit Grid */}
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm border-collapse">
                <thead>
                  <tr className="border-b border-subtle bg-[var(--bg-elevated)]/60">
                    <th className="text-start px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
                      {t.habitName}
                    </th>
                    {weekDates.map((d) => {
                      const [yy, mm, dd] = d.split('-').map(Number);
                      const dt = new Date(yy, mm - 1, dd);
                      const wd = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
                        weekday: 'short',
                      }).format(dt);
                      return (
                        <th
                          key={d}
                          className={`text-center px-2 py-2.5 text-xs font-medium ${
                            d === selectedDate ? 'text-emerald-500' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          <div>{wd}</div>
                          <div className="font-data text-[11px] opacity-80">{dd}</div>
                        </th>
                      );
                    })}
                    <th className="text-end px-3 py-3 text-xs font-medium text-[var(--text-secondary)]">
                      {t.currentStreak}
                    </th>
                    <th className="text-end px-3 py-3 text-xs font-medium text-[var(--text-secondary)]">
                      {t.consistency}
                    </th>
                    <th className="px-3 py-3 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {visibleHabits.map((h) => {
                    const streaks = getHabitStreaks(h, selectedDate);
                    const cons = getHabitConsistencyForDates(h, monthDays);
                    return (
                      <tr key={h.id} className="hover:bg-[var(--bg-hover)]/40 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--text-primary)]">{h.name}</div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {categoryLabels[h.category][lang]} · {h.targetPerWeek}x/w
                            {h.cue ? ` · ${h.cue}` : ''}
                          </div>
                        </td>
                        {weekDates.map((d) => {
                          const done = Boolean(h.logs[d]);
                          const isMissed = !done && d < selectedDate;
                          return (
                            <td key={d} className="px-2 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleLog(h.id, d)}
                                className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer border ${
                                  done
                                    ? 'bg-amber-500 border-amber-500 text-white'
                                    : isMissed
                                    ? 'bg-rose-500/10 border-rose-500/30 text-transparent hover:border-rose-500/60'
                                    : 'bg-[var(--bg-canvas)] border-subtle text-transparent hover:border-[var(--border-strong)]'
                                }`}
                                aria-label={`${h.name} ${d}`}
                                title={`${h.name} · ${d} · ${done ? t.completed : isMissed ? t.missed : t.notStarted}`}
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-3 py-3 text-end font-data text-xs text-[var(--text-primary)]">
                          {streaks.current}d
                          <span className="text-[var(--text-muted)]"> / {streaks.best}d</span>
                        </td>
                        <td className="px-3 py-3 text-end">
                          <div className="inline-flex justify-end">
                            <RadialGauge
                              value={cons}
                              size={40}
                              strokeWidth={4}
                              color={cons >= 75 ? CHART_COLORS.emerald : cons >= 40 ? CHART_COLORS.amber : CHART_COLORS.slate}
                              isDark={isDark}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleArchiveHabit(h.id)}
                              title={h.archived ? t.restoreHabit : t.archiveHabit}
                              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              {h.archived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(h)}
                              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteId(h.id)}
                              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Weekly Consistency & Habit Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <ChartCard title={t.weeklyConsistency} subtitle={t.thisWeek} accent="amber">
              <div className="h-56 w-full chart-plot-ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklySeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: chartTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip
                      formatter={(v, _name, item) => [
                        `${Number(v ?? 0)}% (${item?.payload?.done ?? 0}/${item?.payload?.total ?? 0})`,
                        t.consistency,
                      ]}
                      contentStyle={tooltipStyle(isDark)}
                    />
                    <Bar dataKey="rate" radius={[6, 6, 0, 0]} animationDuration={500}>
                      {weeklySeries.map((entry) => (
                        <Cell
                          key={entry.date}
                          fill={entry.isSelected ? CHART_COLORS.ember : CHART_COLORS.amber}
                          fillOpacity={entry.isSelected ? 1 : 0.6}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title={t.habitComparison}
              subtitle={formatMonthLabel(selectedMonthKey, lang, 'long')}
            >
              {habitComparison.length === 0 ? (
                <ChartEmptyState message={t.noDataYet} />
              ) : (
                <div className="h-56 w-full chart-plot-ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={habitComparison}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} horizontal={false} />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        tick={{ fill: chartTheme.axis, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        unit="%"
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={110}
                        tick={{ fill: chartTheme.axis, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(v) => [`${Number(v ?? 0)}%`, t.consistency]}
                        labelFormatter={(_l, payload) => payload?.[0]?.payload?.fullName || ''}
                        contentStyle={tooltipStyle(isDark)}
                      />
                      <Bar dataKey="rate" fill={CHART_COLORS.ember} radius={[0, 6, 6, 0]} animationDuration={500} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>
          </div>
        </>
      )}

      {/* Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t.editHabit : t.addHabit}
      >
        <form onSubmit={saveHabit} className="space-y-4">
          <Input
            label={t.habitName}
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <Input
              label={t.targetPerWeek}
              type="number"
              min={1}
              max={7}
              value={form.targetPerWeek}
              onChange={(e) =>
                setForm({ ...form, targetPerWeek: Math.max(1, Math.min(7, Number(e.target.value) || 1)) })
              }
            />
          </div>
          <Input
            label={t.habitCue}
            value={form.cue}
            onChange={(e) => setForm({ ...form, cue: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-3 border-t border-subtle">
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
        onConfirm={() => deleteId && deleteHabit(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
