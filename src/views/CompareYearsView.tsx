import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import { calcPctDelta, computeYearOverYearComparison } from '../utils/analytics';
import { formatCurrency } from '../utils/dateAndStats';
import { getTodayISOString } from '../utils/period';
import {
  CATEGORY_SERIES_COLORS,
  CHART_COLORS,
  ChartCard,
  ChartEmptyState,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  DivergingButterflyChart,
  DualGradientBarCard,
} from '../components/charts/AdvancedCharts';

export function CompareYearsView() {
  const { state, t, availableYears } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const chTheme = useChartTheme(isDark);

  const [selectedYears, setSelectedYears] = useState<number[]>(() => {
    if (availableYears.length >= 2) return availableYears.slice(-2);
    return availableYears;
  });
  const [basis, setBasis] = useState<'full_year' | 'ytd'>('full_year');
  const [cutoffMMDD, setCutoffMMDD] = useState<string>(() => getTodayISOString().slice(5));

  const toggleYear = (y: number) => {
    setSelectedYears((prev) =>
      prev.includes(y) ? prev.filter((item) => item !== y) : [...prev, y].sort((a, b) => a - b)
    );
  };

  const comparison = useMemo(
    () => computeYearOverYearComparison(state, selectedYears, basis, cutoffMMDD, lang),
    [state, selectedYears, basis, cutoffMMDD, lang]
  );

  const rows = comparison.rows;
  const hasTwo = rows.length >= 2;
  const baseRow = rows[0];
  const latestRow = rows[rows.length - 1];

  const fmtDelta = (curr: number, prev: number) => {
    const d = calcPctDelta(curr, prev);
    if (d === null) return t.notComparableZero;
    const sign = d > 0 ? '+' : '';
    return `${sign}${d}%`;
  };

  const completionMixData = rows.map((r) => ({
    year: String(r.year),
    [t.goalsCompletedLabel]: r.goalsCompleted,
    [t.tasksCompletedLabel]: r.tasksCompleted,
    [t.habitsCompletedLabel]: r.habitChecks,
  }));

  const financeChartData = rows.map((r) => ({
    year: String(r.year),
    [t.totalIncome]: r.income,
    [t.totalExpenses]: r.expenses,
    [t.netCashflow]: r.netCashflow,
  }));

  const hasMonthlyData = comparison.monthlySeries.some((pt) =>
    rows.some((r) => Number(pt[String(r.year)] || 0) > 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {t.compareTitle}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">{t.compareDesc}</p>
      </div>

      {/* Year & Basis Controls */}
      <div className="surface-card rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              {t.selectYearsToCompare}
            </div>
            <div className="flex flex-wrap gap-2">
              {availableYears.map((y) => {
                const active = selectedYears.includes(y);
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleYear(y)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-data font-medium border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/40'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-subtle hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {t.comparisonBasis}
              </div>
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                <button
                  type="button"
                  onClick={() => setBasis('full_year')}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    basis === 'full_year'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.basisFullYear}
                </button>
                <button
                  type="button"
                  onClick={() => setBasis('ytd')}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    basis === 'ytd'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.basisYtd}
                </button>
              </div>
            </div>

            {basis === 'ytd' && (
              <label className="space-y-1.5 text-xs">
                <span className="text-[var(--text-secondary)] font-medium block">
                  {t.cutoffDate}
                </span>
                <input
                  type="text"
                  value={cutoffMMDD}
                  onChange={(e) => setCutoffMMDD(e.target.value)}
                  placeholder="MM-DD"
                  maxLength={5}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-xs font-data text-[var(--text-primary)]"
                />
              </label>
            )}
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          {basis === 'ytd' ? t.basisNoteYtd : t.basisNoteFull}
        </p>
      </div>

      {!hasTwo ? (
        <div className="surface-card rounded-xl p-10">
          <ChartEmptyState message={t.noYearsForCompare} />
        </div>
      ) : (
        <>
          {/* Comparison Table */}
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-canvas)] border-b border-subtle text-xs text-[var(--text-muted)]">
                  <tr>
                    <th className="text-start font-medium px-4 py-3">{t.metricLabel}</th>
                    {rows.map((r) => (
                      <th key={r.year} className="text-end font-semibold font-data px-4 py-3">
                        {r.year}
                      </th>
                    ))}
                    <th className="text-end font-medium px-4 py-3">
                      {t.deltaLabel} ({baseRow.year}→{latestRow.year})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.goalsCompletedLabel}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.goalsCompleted}/{r.goalsTotal}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.goalsCompleted, baseRow.goalsCompleted)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.tasksCompletedLabel}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.tasksCompleted}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.tasksCompleted, baseRow.tasksCompleted)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.habitsRate}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.habitConsistencyPct === null ? '—' : `${r.habitConsistencyPct}%`}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {latestRow.habitConsistencyPct !== null && baseRow.habitConsistencyPct !== null
                        ? fmtDelta(latestRow.habitConsistencyPct, baseRow.habitConsistencyPct)
                        : t.notComparableZero}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.learningMinutes}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.learningHours}h
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.learningHours, baseRow.learningHours)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.workoutMinutes}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.workoutMinutes}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.workoutMinutes, baseRow.workoutMinutes)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.projectsDone}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.projectsCompleted}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.projectsCompleted, baseRow.projectsCompleted)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.booksFinishedLabel}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {r.booksFinished}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.booksFinished, baseRow.booksFinished)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.totalIncome}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {formatCurrency(r.income, state.settings.currency, lang)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.income, baseRow.income)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.totalExpenses}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data">
                        {formatCurrency(r.expenses, state.settings.currency, lang)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.expenses, baseRow.expenses)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{t.netCashflow}</td>
                    {rows.map((r) => (
                      <td key={r.year} className="px-4 py-3 text-end font-data font-medium">
                        {formatCurrency(r.netCashflow, state.settings.currency, lang)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-end font-data text-[var(--text-muted)]">
                      {fmtDelta(latestRow.netCashflow, baseRow.netCashflow)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 2-Year Head-to-Head Butterfly Comparison (Image 1 & 4 style) */}
          {rows.length === 2 && (
            <DivergingButterflyChart
              title={`${rows[0].year} vs ${rows[1].year}`}
              subtitle={basis === 'ytd' ? t.basisYtd : t.basisFullYear}
              leftLabel={String(rows[0].year)}
              rightLabel={String(rows[1].year)}
              leftColor={CHART_COLORS.violet}
              rightColor={CHART_COLORS.emerald}
              emptyMessage={t.noDataYet}
              accent="violet"
              data={[
                { key: 'goals', label: t.goalsCompletedLabel, left: rows[0].goalsCompleted, right: rows[1].goalsCompleted },
                { key: 'tasks', label: t.tasksCompletedLabel, left: rows[0].tasksCompleted, right: rows[1].tasksCompleted },
                { key: 'habits', label: t.habitsCompletedLabel, left: rows[0].habitChecks, right: rows[1].habitChecks },
                { key: 'workouts', label: t.tabWorkouts, left: rows[0].workoutMinutes, right: rows[1].workoutMinutes },
                { key: 'books', label: t.tabBooks, left: rows[0].booksFinished, right: rows[1].booksFinished },
              ]}
            />
          )}

          {/* Multi-Year Line Overlay */}
          <ChartCard title={t.monthlyTrajectory} subtitle={basis === 'ytd' ? t.basisYtd : t.basisFullYear} accent="cyan">
            {!hasMonthlyData ? (
              <ChartEmptyState message={t.noDataYet} hint={t.chartEmptyHint} />
            ) : (
              <div className="h-[280px] w-full chart-plot-ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparison.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chTheme.grid} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: chTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: chTheme.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle(isDark)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {rows.map((r, idx) => (
                      <Line
                        key={r.year}
                        type="monotone"
                        dataKey={String(r.year)}
                        stroke={CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length]}
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <DualGradientBarCard
              title={t.completionMix}
              data={completionMixData as Array<Record<string, string | number>>}
              xKey="year"
              stacked
              series={[
                { key: t.goalsCompletedLabel, label: t.goalsCompletedLabel, color: CHART_COLORS.violet },
                { key: t.tasksCompletedLabel, label: t.tasksCompletedLabel, color: CHART_COLORS.emerald },
                { key: t.habitsCompletedLabel, label: t.habitsCompletedLabel, color: CHART_COLORS.cyan },
              ]}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              height={250}
            />

            <DualGradientBarCard
              title={t.incomeVsExpense}
              data={financeChartData as Array<Record<string, string | number>>}
              xKey="year"
              series={[
                { key: t.totalIncome, label: t.totalIncome, color: CHART_COLORS.emerald },
                { key: t.totalExpenses, label: t.totalExpenses, color: CHART_COLORS.rose },
                { key: t.netCashflow, label: t.netCashflow, color: CHART_COLORS.cyan },
              ]}
              isDark={isDark}
              emptyMessage={t.noDataYet}
              valueFormatter={(v) => formatCurrency(v, state.settings.currency, lang)}
              height={250}
            />
          </div>
        </>
      )}
    </div>
  );
}
