import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Circle,
  Trash2,
  Pencil,
  Calendar,
  Download,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { categoryLabels, priorityLabels } from '../i18n/translations';
import { exportCalendarICS } from '../store/storage';
import { DailyReflection, GoalCategory, Priority, Task } from '../types';
import { formatDateShort, formatMonthLabel, generateId, getMonthDays, getWeekDates } from '../utils/dateAndStats';
import {
  Button,
  Input,
  MinimalStatCard,
  Modal,
  PageHeader,
  SegmentedTabs,
  Select,
  Textarea,
} from '../components/ui';
import { CHART_COLORS } from '../components/charts/AnalyticsCharts';
import { DualGradientBarCard } from '../components/charts/AdvancedCharts';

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

export function DailyPlannerView() {
  const { state, t, selectedDate, setSelectedDate, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;

  const [tab, setTab] = useState<'tasks' | 'calendar' | 'reflection'>('tasks');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    notes: '',
    date: selectedDate,
    dueDate: selectedDate,
    priority: 'medium' as Priority,
    category: 'personal' as GoalCategory,
    goalId: '',
    projectId: '',
  });

  // Schedule block inline composer
  const [blockTitle, setBlockTitle] = useState('');
  const [blockStart, setBlockStart] = useState('09:00');
  const [blockEnd, setBlockEnd] = useState('10:30');
  const [blockCat, setBlockCat] = useState<GoalCategory>('career');

  // Calendar view year & month (0-11 across any year)
  const [calYear, setCalYear] = useState(() => Number(selectedDate.slice(0, 4)) || new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => {
    const m = Number(selectedDate.slice(5, 7));
    return m >= 1 && m <= 12 ? m - 1 : 0;
  });

  useEffect(() => {
    const y = Number(selectedDate.slice(0, 4));
    const m = Number(selectedDate.slice(5, 7));
    if (y >= 1970 && y <= 2200) setCalYear(y);
    if (m >= 1 && m <= 12) setCalMonth(m - 1);
  }, [selectedDate]);

  // Reflection state synced with selectedDate
  const existingReflection = state.reflections[selectedDate];
  const [reflection, setReflection] = useState<DailyReflection>(
    existingReflection || {
      date: selectedDate,
      mood: 3,
      energy: 3,
      gratitude: '',
      wins: '',
      challenges: '',
      tomorrowFocus: '',
      updatedAt: '',
    }
  );

  useEffect(() => {
    setReflection(
      state.reflections[selectedDate] || {
        date: selectedDate,
        mood: 3,
        energy: 3,
        gratitude: '',
        wins: '',
        challenges: '',
        tomorrowFocus: '',
        updatedAt: '',
      }
    );
  }, [selectedDate, state.reflections]);

  const dayTasks = useMemo(() => {
    return state.tasks
      .filter((tk) => tk.date === selectedDate)
      .filter((tk) => {
        if (taskFilter === 'pending') return !tk.completed;
        if (taskFilter === 'completed') return tk.completed;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const pOrder = { high: 0, medium: 1, low: 2 };
        return pOrder[a.priority] - pOrder[b.priority];
      });
  }, [state.tasks, selectedDate, taskFilter]);

  const dayBlocks = useMemo(
    () =>
      state.scheduleBlocks
        .filter((b) => b.date === selectedDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.scheduleBlocks, selectedDate]
  );

  const shiftDay = (delta: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    const next = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    setSelectedDate(next);
    setCalYear(dt.getFullYear());
    setCalMonth(dt.getMonth());
  };

  const shiftCalMonth = (delta: number) => {
    const dt = new Date(calYear, calMonth + delta, 1);
    setCalYear(dt.getFullYear());
    setCalMonth(dt.getMonth());
  };

  const openNewTask = () => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      notes: '',
      date: selectedDate,
      dueDate: selectedDate,
      priority: 'medium',
      category: 'personal',
      goalId: '',
      projectId: '',
    });
    setTaskModalOpen(true);
  };

  const openEditTask = (tk: Task) => {
    setEditingTask(tk);
    setTaskForm({
      title: tk.title,
      notes: tk.notes,
      date: tk.date,
      dueDate: tk.dueDate || tk.date,
      priority: tk.priority,
      category: tk.category,
      goalId: tk.goalId || '',
      projectId: tk.projectId || '',
    });
    setTaskModalOpen(true);
  };

  const saveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    if (editingTask) {
      updateState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === editingTask.id ? { ...tk, ...taskForm, title: taskForm.title.trim() } : tk
        ),
      }));
    } else {
      updateState((prev) => ({
        ...prev,
        tasks: [
          {
            id: generateId('task'),
            ...taskForm,
            title: taskForm.title.trim(),
            completed: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.tasks,
        ],
      }));
    }
    setTaskModalOpen(false);
    showToast(t.saved);
  };

  const toggleTask = (id: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((tk) =>
        tk.id === id
          ? { ...tk, completed: !tk.completed, completedAt: !tk.completed ? new Date().toISOString() : undefined }
          : tk
      ),
    }));
  };

  const deleteTask = (id: string) => {
    updateState((prev) => ({ ...prev, tasks: prev.tasks.filter((tk) => tk.id !== id) }));
  };

  const addBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    if (blockEnd <= blockStart) {
      showToast(t.invalidTimeRange, 'error');
      return;
    }
    updateState((prev) => ({
      ...prev,
      scheduleBlocks: [
        ...prev.scheduleBlocks,
        {
          id: generateId('blk'),
          date: selectedDate,
          startTime: blockStart,
          endTime: blockEnd,
          title: blockTitle.trim(),
          category: blockCat,
          completed: false,
        },
      ],
    }));
    setBlockTitle('');
    showToast(t.saved);
  };

  const toggleBlock = (id: string) => {
    updateState((prev) => ({
      ...prev,
      scheduleBlocks: prev.scheduleBlocks.map((b) => (b.id === id ? { ...b, completed: !b.completed } : b)),
    }));
  };

  const deleteBlock = (id: string) => {
    updateState((prev) => ({
      ...prev,
      scheduleBlocks: prev.scheduleBlocks.filter((b) => b.id !== id),
    }));
  };

  const saveReflection = () => {
    updateState((prev) => ({
      ...prev,
      reflections: {
        ...prev.reflections,
        [selectedDate]: { ...reflection, date: selectedDate, updatedAt: new Date().toISOString() },
      },
    }));
    showToast(t.saved);
  };

  // Calendar grid generation for active calYear/calMonth
  const calDays = useMemo(() => getMonthDays(calYear, calMonth), [calYear, calMonth]);
  const firstWeekday = useMemo(() => new Date(calYear, calMonth, 1).getDay(), [calYear, calMonth]);
  const weekStartsOn = state.settings.weekStartsOn;
  const leadingBlanks = (firstWeekday - weekStartsOn + 7) % 7;

  const weekdayHeaders = useMemo(() => {
    const base = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(2027, 0, 3 + i); // Jan 3 2027 is Sunday
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short' }).format(dt);
    });
    return [...base.slice(weekStartsOn), ...base.slice(0, weekStartsOn)];
  }, [lang, weekStartsOn]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.plannerTitle}
        description={t.plannerDesc}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                exportCalendarICS(state);
                showToast(t.exportStarted);
              }}
            >
              <Download className="w-4 h-4" />
              {t.exportCalendarBtn}
            </Button>
            <Button onClick={openNewTask}>
              <Plus className="w-4 h-4" />
              {t.addTask}
            </Button>
          </>
        }
      />

      {/* Compact Daily & Weekly Analytics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MinimalStatCard
          value={dayTasks.filter((tk) => tk.completed).length}
          unit={`/ ${dayTasks.length}`}
          label={t.completed}
          sublabel={formatDateShort(selectedDate, lang)}
          tone="emerald"
        />
        <MinimalStatCard
          value={dayTasks.filter((tk) => !tk.completed).length}
          label={t.pending}
          tone="amber"
        />
        <MinimalStatCard
          value={dayTasks.length > 0 ? Math.round((dayTasks.filter((tk) => tk.completed).length / dayTasks.length) * 100) : 0}
          unit="%"
          label={t.tabTasks}
          tone="violet"
        />
        <MinimalStatCard
          value={state.scheduleBlocks.filter((b) => b.date === selectedDate).length}
          label={t.scheduleTitle}
          tone="cyan"
        />
      </div>

      <DualGradientBarCard
        title={t.plannedVsDone}
        subtitle={t.thisWeek}
        data={getWeekDates(selectedDate, weekStartsOn).map((d) => {
          const dTasks = state.tasks.filter((tk) => tk.date === d);
          return {
            date: d,
            day: new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
              weekday: 'short',
              timeZone: 'UTC',
            }).format(new Date(`${d}T00:00:00Z`)),
            planned: dTasks.length,
            completed: dTasks.filter((tk) => tk.completed).length,
          };
        })}
        xKey="day"
        series={[
          { key: 'planned', label: t.pending, color: CHART_COLORS.violet },
          { key: 'completed', label: t.completed, color: CHART_COLORS.emerald },
        ]}
        isDark={state.settings.theme === 'dark'}
        emptyMessage={t.noTasksForDay}
        height={176}
        onBarClick={(datum) => {
          if (typeof datum.date === 'string') setSelectedDate(datum.date);
        }}
      />

      {/* Date Navigation & View Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SegmentedTabs
          tabs={[
            { id: 'tasks', label: t.tabTasks },
            { id: 'calendar', label: t.tabCalendar },
            { id: 'reflection', label: t.tabReflection },
          ]}
          active={tab}
          onChange={setTab}
        />

        <div className="inline-flex items-center gap-1 self-start md:self-auto surface-card rounded-lg p-1">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label={lang === 'ar' ? 'اليوم السابق' : 'Previous day'}
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (!e.target.value) return;
              setSelectedDate(e.target.value);
              setCalYear(Number(e.target.value.slice(0, 4)) || calYear);
              setCalMonth(Number(e.target.value.slice(5, 7)) - 1);
            }}
            className="bg-transparent px-2 text-xs font-data text-[var(--text-primary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => shiftDay(1)}
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label={lang === 'ar' ? 'اليوم التالي' : 'Next day'}
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Tasks & Schedule Tab */}
      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* To-Do List */}
          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.todayTasks} · {formatDateShort(selectedDate, lang)}
              </h2>
              <SegmentedTabs
                tabs={[
                  { id: 'all', label: t.filterAll },
                  { id: 'pending', label: t.filterPending },
                  { id: 'completed', label: t.filterCompleted },
                ]}
                active={taskFilter}
                onChange={setTaskFilter}
              />
            </div>

            {dayTasks.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-[var(--text-secondary)]">{t.noTasksForDay}</p>
                <Button variant="secondary" size="sm" onClick={openNewTask}>
                  <Plus className="w-3.5 h-3.5" />
                  {t.addTask}
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {dayTasks.map((tk) => {
                  const linkedGoal = state.goals.find((g) => g.id === tk.goalId);
                  const linkedProject = state.projects.find((p) => p.id === tk.projectId);
                  return (
                    <li key={tk.id} className="py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTask(tk.id)}
                        className="mt-0.5 text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                      >
                        {tk.completed ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            tk.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {tk.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)] mt-0.5">
                          <span className={tk.priority === 'high' ? 'text-amber-500' : ''}>
                            {priorityLabels[tk.priority][lang]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{categoryLabels[tk.category][lang]}</span>
                          {linkedGoal && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[160px]">{linkedGoal.title}</span>
                            </>
                          )}
                          {linkedProject && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{linkedProject.name}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditTask(tk)}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          aria-label={t.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(tk.id)}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-rose-500 hover:bg-[var(--bg-hover)] cursor-pointer"
                          aria-label={t.delete}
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

          {/* Time-Blocked Daily Schedule */}
          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--text-muted)]" />
                {t.scheduleTitle}
              </h2>
              <span className="text-xs font-data text-[var(--text-muted)]">{dayBlocks.length}</span>
            </div>

            <form onSubmit={addBlock} className="space-y-2.5 pb-4 border-b border-subtle">
              <input
                type="text"
                value={blockTitle}
                onChange={(e) => setBlockTitle(e.target.value)}
                placeholder={t.blockTitle}
                className="w-full rounded-lg bg-[var(--bg-canvas)] border border-subtle px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500 min-h-[40px]"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="time"
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                  className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2.5 py-1.5 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                />
                <input
                  type="time"
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                  className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2.5 py-1.5 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                />
                <select
                  value={blockCat}
                  onChange={(e) => setBlockCat(e.target.value as GoalCategory)}
                  className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2 py-1.5 text-xs text-[var(--text-primary)] min-h-[38px]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {categoryLabels[c][lang]}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm" className="min-h-[38px]">
                  <Plus className="w-3.5 h-3.5" />
                  {t.add}
                </Button>
              </div>
            </form>

            {dayBlocks.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">{t.noBlocksForDay}</p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {dayBlocks.map((b) => (
                  <li key={b.id} className="py-2.5 flex items-center gap-3">
                    <span className="text-xs font-data text-[var(--text-secondary)] w-24 shrink-0">
                      {b.startTime}–{b.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBlock(b.id)}
                      className="text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                    >
                      {b.completed ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm truncate ${
                          b.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {b.title}
                      </p>
                      <span className="text-xs text-[var(--text-muted)]">{categoryLabels[b.category][lang]}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteBlock(b.id)}
                      className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Multi-Year Calendar View */}
      {tab === 'calendar' && (
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftCalMonth(-1)}
                className="p-2 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <h2 className="text-base font-semibold text-[var(--text-primary)] min-w-[160px] text-center">
                {formatMonthLabel(`${calYear}-${String(calMonth + 1).padStart(2, '0')}`, lang, 'long')} {calYear}
              </h2>
              <button
                type="button"
                onClick={() => shiftCalMonth(1)}
                className="p-2 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{t.calendarLegend}</p>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[640px] grid grid-cols-7 gap-px bg-[var(--border-subtle)] rounded-lg overflow-hidden border border-subtle">
              {weekdayHeaders.map((wd) => (
                <div
                  key={wd}
                  className="bg-[var(--bg-elevated)] px-2 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  {wd}
                </div>
              ))}
              {Array.from({ length: leadingBlanks }).map((_, i) => (
                <div key={`blank_${i}`} className="bg-[var(--bg-canvas)] min-h-[92px]" />
              ))}
              {calDays.map((dayISO) => {
                const dayNum = Number(dayISO.slice(8, 10));
                const dTasks = state.tasks.filter((tk) => tk.date === dayISO || tk.dueDate === dayISO);
                const dGoals = state.goals.filter((g) => g.targetDate === dayISO);
                const dBlocks = state.scheduleBlocks.filter((b) => b.date === dayISO);
                const isSelected = dayISO === selectedDate;
                return (
                  <button
                    key={dayISO}
                    type="button"
                    onClick={() => {
                      setSelectedDate(dayISO);
                      setTab('tasks');
                    }}
                    className={`bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] p-2 min-h-[92px] text-start flex flex-col gap-1 transition-colors cursor-pointer ${
                      isSelected ? 'ring-2 ring-inset ring-emerald-500' : ''
                    }`}
                  >
                    <span className="text-xs font-data font-medium text-[var(--text-secondary)]">{dayNum}</span>
                    {dGoals.slice(0, 1).map((g) => (
                      <span
                        key={g.id}
                        className="text-[11px] truncate text-emerald-500 font-medium w-full"
                      >
                        {g.title}
                      </span>
                    ))}
                    {dTasks.slice(0, 2).map((tk) => (
                      <span
                        key={tk.id}
                        className={`text-[11px] truncate w-full ${
                          tk.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {tk.title}
                      </span>
                    ))}
                    {dBlocks.length > 0 && dTasks.length + dGoals.length < 3 && (
                      <span className="text-[10px] font-data text-[var(--text-muted)]">
                        {dBlocks.length} block{dBlocks.length > 1 ? 's' : ''}
                      </span>
                    )}
                    {dTasks.length + dGoals.length > 3 && (
                      <span className="text-[10px] font-data text-[var(--text-muted)]">
                        +{dTasks.length + dGoals.length - 3}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Daily Reflection Tab */}
      {tab === 'reflection' && (
        <div className="surface-card rounded-xl p-6 max-w-3xl space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-subtle">
            <h2 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
              {t.reflectionTitle} · {formatDateShort(selectedDate, lang)}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.mood} · <span className="font-data text-[var(--text-primary)]">{reflection.mood}/5</span>
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReflection({ ...reflection, mood: n })}
                    className={`flex-1 py-2 rounded-lg text-xs font-data font-medium border transition-colors cursor-pointer ${
                      reflection.mood === n
                        ? 'bg-[var(--accent-soft)] border-emerald-500 text-[var(--accent-text)]'
                        : 'bg-[var(--bg-canvas)] border-subtle text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.energy} · <span className="font-data text-[var(--text-primary)]">{reflection.energy}/5</span>
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReflection({ ...reflection, energy: n })}
                    className={`flex-1 py-2 rounded-lg text-xs font-data font-medium border transition-colors cursor-pointer ${
                      reflection.energy === n
                        ? 'bg-[var(--accent-soft)] border-emerald-500 text-[var(--accent-text)]'
                        : 'bg-[var(--bg-canvas)] border-subtle text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Textarea
            label={t.wins}
            value={reflection.wins}
            onChange={(e) => setReflection({ ...reflection, wins: e.target.value })}
          />
          <Textarea
            label={t.gratitude}
            value={reflection.gratitude}
            onChange={(e) => setReflection({ ...reflection, gratitude: e.target.value })}
          />
          <Textarea
            label={t.challenges}
            value={reflection.challenges}
            onChange={(e) => setReflection({ ...reflection, challenges: e.target.value })}
          />
          <Textarea
            label={t.tomorrowFocus}
            value={reflection.tomorrowFocus}
            onChange={(e) => setReflection({ ...reflection, tomorrowFocus: e.target.value })}
          />
          <div className="flex justify-end">
            <Button onClick={saveReflection}>{t.saveReflection}</Button>
          </div>
        </div>
      )}

      {/* Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? t.editTask : t.addTask}
      >
        <form onSubmit={saveTask} className="space-y-4">
          <Input
            label={t.taskTitle}
            required
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
          />
          <Textarea
            label={t.notes}
            value={taskForm.notes}
            onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t.dueDate}
              type="date"
              value={taskForm.date}
              onChange={(e) => setTaskForm({ ...taskForm, date: e.target.value, dueDate: e.target.value })}
            />
            <Select
              label={t.priority}
              value={taskForm.priority}
              onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}
            >
              <option value="high">{t.high}</option>
              <option value="medium">{t.moderate}</option>
              <option value="low">{t.low}</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label={t.category}
              value={taskForm.category}
              onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value as GoalCategory })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabels[c][lang]}
                </option>
              ))}
            </Select>
            <Select
              label={t.linkGoal}
              value={taskForm.goalId}
              onChange={(e) => setTaskForm({ ...taskForm, goalId: e.target.value })}
            >
              <option value="">{t.none}</option>
              {state.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
            <Select
              label={t.linkProject}
              value={taskForm.projectId}
              onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
            >
              <option value="">{t.none}</option>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-subtle">
            <Button variant="secondary" onClick={() => setTaskModalOpen(false)}>
              {t.cancel}
            </Button>
            <Button type="submit">{t.save}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
