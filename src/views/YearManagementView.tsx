import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarRange,
  Check,
  Compass,
  FolderOpen,
  Plus,
} from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { createYearWorkspace } from '../store/storage';
import { Goal } from '../types';
import { generateId } from '../utils/dateAndStats';
import { StatusTag } from '../components/ui';

function countRecordsForYear(state: ReturnType<typeof useLifeOS>['state'], year: number) {
  const prefix = `${year}-`;
  const goals = state.goals.filter(
    (g) => !g.archived && g.horizon !== 'multi_year' && (g.year === year || g.targetDate.startsWith(prefix))
  ).length;
  const tasks = state.tasks.filter((tk) => tk.date.startsWith(prefix)).length;
  const transactions = state.transactions.filter((tx) => tx.date.startsWith(prefix)).length;
  const habitLogs = state.habits.reduce(
    (a, h) => a + Object.entries(h.logs).filter(([d, v]) => v && d.startsWith(prefix)).length,
    0
  );
  const workouts = state.workouts.filter((w) => w.date.startsWith(prefix)).length;
  const reviews =
    Object.keys(state.monthlyReviews).filter((k) => k.startsWith(prefix)).length +
    Object.keys(state.quarterlyReviews).filter((k) => k.startsWith(prefix)).length;
  return { goals, tasks, transactions, habitLogs, workouts, reviews };
}

export function YearManagementView() {
  const {
    state,
    t,
    availableYears,
    period,
    setPeriod,
    setActiveSection,
    updateState,
    ensureYearWorkspace,
    toggleArchiveYear,
    showToast,
  } = useLifeOS();

  const maxYear = Math.max(...availableYears, new Date().getFullYear());
  const [targetYear, setTargetYear] = useState(String(maxYear + 1));
  const [sourceYear, setSourceYear] = useState(period.year);
  const [theme, setTheme] = useState('');
  const [planMode, setPlanMode] = useState<'fresh' | 'incomplete' | 'selected'>('incomplete');
  const [selectedGoalIds, setSelectedGoalIds] = useState<Record<string, boolean>>({});
  const [keepHabitIds, setKeepHabitIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const h of state.habits) {
      if (!h.archived) init[h.id] = true;
    }
    return init;
  });
  const [editingThemeYear, setEditingThemeYear] = useState<number | null>(null);
  const [themeDraft, setThemeDraft] = useState('');

  const sourceGoals = useMemo(
    () =>
      state.goals.filter(
        (g) =>
          !g.archived &&
          g.horizon !== 'multi_year' &&
          (g.year === sourceYear || g.targetDate.startsWith(`${sourceYear}-`))
      ),
    [state.goals, sourceYear]
  );

  const handleCreateYearPlan = (e: React.FormEvent) => {
    e.preventDefault();
    const y = Math.max(1970, Math.min(2200, Math.floor(Number(targetYear))));
    if (!Number.isFinite(y)) return;

    const goalsToCopy: Goal[] =
      planMode === 'fresh'
        ? []
        : planMode === 'incomplete'
        ? sourceGoals.filter((g) => g.status !== 'completed')
        : sourceGoals.filter((g) => selectedGoalIds[g.id]);

    const nowISO = new Date().toISOString();
    updateState((prev) => {
      const yKey = String(y);
      const existingWs = prev.yearWorkspaces[yKey];
      const nextWs = existingWs
        ? { ...existingWs, theme: theme.trim() || existingWs.theme }
        : createYearWorkspace(y, { theme: theme.trim() });

      const copiedGoals: Goal[] = goalsToCopy.map((g) => {
        const mmdd = /^\d{4}-\d{2}-\d{2}$/.test(g.targetDate) ? g.targetDate.slice(5) : '12-31';
        const isLeap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
        const safeMmdd = mmdd === '02-29' && !isLeap ? '02-28' : mmdd;
        return {
          ...g,
          id: generateId('goal'),
          originGoalId: g.originGoalId || g.id,
          year: y,
          horizon: 'annual',
          startDate: `${y}-01-01`,
          targetDate: `${y}-${safeMmdd}`,
          status: 'not_started',
          manualProgress: 0,
          archived: false,
          milestones: g.milestones.map((m) => ({
            ...m,
            id: generateId('ms'),
            completed: false,
            completedAt: undefined,
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(m.dueDate)
              ? `${y}-${m.dueDate.slice(5) === '02-29' && !isLeap ? '02-28' : m.dueDate.slice(5)}`
              : '',
            period: m.period.replace(/^\d{4}-/, `${y}-`),
          })),
          createdAt: nowISO,
          updatedAt: nowISO,
        };
      });

      const nextHabits = prev.habits.map((h) => {
        if (keepHabitIds[h.id]) return { ...h, archived: false };
        return h;
      });

      return {
        ...prev,
        yearWorkspaces: { ...prev.yearWorkspaces, [yKey]: nextWs },
        goals: [...copiedGoals, ...prev.goals],
        habits: nextHabits,
      };
    });

    setPeriod({ ...period, mode: 'year', year: y });
    setTheme('');
    setSelectedGoalIds({});
    setTargetYear(String(y + 1));
    showToast(t.carrySuccess);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {t.yearsTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">{t.yearsDesc}</p>
        </div>
      </div>

      {/* Year Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {availableYears
          .slice()
          .sort((a, b) => b - a)
          .map((year) => {
            const ws = state.yearWorkspaces[String(year)];
            const counts = countRecordsForYear(state, year);
            const isActive = period.mode === 'year' && period.year === year;
            const isArchived = Boolean(ws?.archived);

            return (
              <div
                key={year}
                className={`surface-card rounded-2xl p-5 flex flex-col gap-4 ${
                  isActive ? 'kpi-accent-violet ring-1 ring-[var(--brand-violet-border)]' : ''
                } ${isArchived ? 'opacity-80' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-semibold font-data text-[var(--text-primary)]">
                        {year}
                      </span>
                      {isArchived && <StatusTag tone="neutral">{t.archivedLabel}</StatusTag>}
                      {isActive && !isArchived && (
                        <StatusTag tone="violet">{t.activeYearLabel}</StatusTag>
                      )}
                    </div>
                    {editingThemeYear === year ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          ensureYearWorkspace(year, themeDraft.trim());
                          setEditingThemeYear(null);
                        }}
                        className="flex items-center gap-1.5 mt-2"
                      >
                        <input
                          type="text"
                          value={themeDraft}
                          onChange={(e) => setThemeDraft(e.target.value)}
                          placeholder={t.yearTheme}
                          className="px-2 py-1 rounded bg-[var(--bg-canvas)] border border-strong text-xs text-[var(--text-primary)]"
                        />
                        <button
                          type="submit"
                          className="px-2 py-1 rounded bg-[var(--accent)] text-white text-xs cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingThemeYear(year);
                          setThemeDraft(ws?.theme || '');
                        }}
                        className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mt-1 cursor-pointer text-start"
                      >
                        {ws?.theme || `+ ${t.yearTheme}`}
                      </button>
                    )}
                  </div>
                  <CalendarRange className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.goalsCompletedLabel}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.goals}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.tasksCompletedLabel}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.tasks}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.habitsCompletedLabel}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.habitLogs}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.transactionsCount}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.transactions}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.tabWorkouts}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.workouts}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
                    <div className="text-[var(--text-muted)]">{t.tabMonthlyReview}</div>
                    <div className="text-sm font-semibold font-data text-[var(--text-primary)] mt-0.5">
                      {counts.reviews}
                    </div>
                  </div>
                </div>

                {isArchived && (
                  <p className="text-[11px] text-[var(--text-muted)]">{t.yearArchivedNote}</p>
                )}

                <div className="flex flex-wrap gap-2 mt-auto pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPeriod({ ...period, mode: 'year', year });
                      setActiveSection('overview');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs font-medium cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{t.openYear}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPeriod({ ...period, mode: 'year', year });
                      setActiveSection('review');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-subtle text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>{t.reviewYear}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleArchiveYear(year)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-subtle text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer ms-auto"
                  >
                    {isArchived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                    <span>{isArchived ? t.unarchiveYear : t.archiveYear}</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>

      {/* New Year / Carry-Forward Planner */}
      <form onSubmit={handleCreateYearPlan} className="surface-card rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Plus className="w-5 h-5 text-[var(--accent-text)]" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{t.createYear}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)] font-medium">{t.targetYearLabel}</span>
            <input
              type="number"
              min={1970}
              max={2200}
              required
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-sm font-data text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)] font-medium">{t.sourceYear}</span>
            <select
              value={sourceYear}
              onChange={(e) => setSourceYear(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-sm font-data text-[var(--text-primary)]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-[var(--text-secondary)] font-medium">{t.yearTheme}</span>
            <input
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder={t.yearTheme}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-sm text-[var(--text-primary)]"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'fresh', label: t.freshPlan },
              { id: 'incomplete', label: t.carryForwardIncomplete },
              { id: 'selected', label: t.duplicateGoals },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPlanMode(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                planMode === opt.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/40'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-subtle hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {planMode !== 'fresh' && (
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">
              {t.selectGoalsToCarry} ({sourceYear})
            </h3>
            {sourceGoals.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{t.noGoalsToCarry}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sourceGoals.map((g) => {
                  const checked =
                    planMode === 'incomplete'
                      ? g.status !== 'completed'
                      : Boolean(selectedGoalIds[g.id]);
                  return (
                    <label
                      key={g.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={planMode === 'incomplete'}
                        onChange={(e) =>
                          setSelectedGoalIds((prev) => ({ ...prev, [g.id]: e.target.checked }))
                        }
                        className="accent-[var(--accent)]"
                      />
                      <span className="truncate text-[var(--text-primary)]">{g.title}</span>
                      <span className="ms-auto font-data text-[var(--text-muted)] shrink-0">
                        {g.status}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {state.habits.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">
              {t.selectHabitsToKeep}
            </h3>
            <div className="flex flex-wrap gap-2">
              {state.habits.map((h) => (
                <label
                  key={h.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-subtle text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(keepHabitIds[h.id])}
                    onChange={(e) =>
                      setKeepHabitIds((prev) => ({ ...prev, [h.id]: e.target.checked }))
                    }
                    className="accent-[var(--accent)]"
                  />
                  <span>{h.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.createYear}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
