import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, Check, Circle, Briefcase, Lightbulb } from 'lucide-react';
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
import { IdeaStatus, Priority, Project, ProjectStatus } from '../types';
import { priorityLabels } from '../i18n/translations';
import { formatDateShort, generateId, getProjectProgress } from '../utils/dateAndStats';
import { isProjectInRange } from '../utils/period';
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
import {
  CHART_COLORS,
  ChartCard,
  DonutChartCard,
  MetricLegend,
  RadialGauge,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  DualGradientBarCard,
  MilestoneTimeline,
} from '../components/charts/AdvancedCharts';

export function ProjectsView() {
  const { state, t, periodRange, activeYear, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const chartTheme = useChartTheme(isDark);

  const visibleProjects = useMemo(
    () => state.projects.filter((p) => isProjectInRange(p, periodRange)),
    [state.projects, periodRange]
  );

  const [tab, setTab] = useState<'workspace' | 'ideas'>('workspace');
  const [selectedId, setSelectedId] = useState<string>(visibleProjects[0]?.id || state.projects[0]?.id || '');
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<Project | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [projForm, setProjForm] = useState({
    name: '',
    tagline: '',
    description: '',
    category: 'Business',
    status: 'planning' as ProjectStatus,
    startDate: `${activeYear}-01-01`,
    targetDate: `${activeYear}-12-31`,
  });

  // Inline milestone & task composers
  const [msTitle, setMsTitle] = useState('');
  const [msDue, setMsDue] = useState(`${activeYear}-06-30`);
  const [tkTitle, setTkTitle] = useState('');
  const [tkPriority, setTkPriority] = useState<Priority>('medium');
  const [tkDue, setTkDue] = useState(`${activeYear}-03-31`);

  // Idea inbox
  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [ideaForm, setIdeaForm] = useState({
    title: '',
    projectTag: state.projects[0]?.name || '',
    status: 'idea' as IdeaStatus,
    notes: '',
  });
  const [ideaFilter, setIdeaFilter] = useState<'all' | IdeaStatus>('all');

  const activeProject = useMemo(
    () => visibleProjects.find((p) => p.id === selectedId) || visibleProjects[0] || null,
    [visibleProjects, selectedId]
  );

  const filteredIdeas = useMemo(() => {
    return state.businessIdeas.filter((i) => ideaFilter === 'all' || i.status === ideaFilter);
  }, [state.businessIdeas, ideaFilter]);

  const projectComparison = useMemo(() => {
    return visibleProjects.map((p) => ({
      name: p.name.length > 16 ? `${p.name.slice(0, 15)}…` : p.name,
      fullName: p.name,
      progress: getProjectProgress(p),
      milestonesDone: p.milestones.filter((m) => m.completed).length,
      milestonesTotal: p.milestones.length,
      tasksDone: p.tasks.filter((tk) => tk.completed).length,
      tasksTotal: p.tasks.length,
    }));
  }, [visibleProjects]);

  const projectStatusData = useMemo(
    () => [
      { name: t.active, value: visibleProjects.filter((p) => p.status === 'active').length, color: CHART_COLORS.emerald },
      { name: t.planning, value: visibleProjects.filter((p) => p.status === 'planning').length, color: CHART_COLORS.blue },
      { name: t.paused, value: visibleProjects.filter((p) => p.status === 'paused').length, color: CHART_COLORS.amber },
      { name: t.completed, value: visibleProjects.filter((p) => p.status === 'completed').length, color: CHART_COLORS.violet },
    ],
    [visibleProjects, t]
  );

  const projectTotals = useMemo(() => {
    return visibleProjects.reduce(
      (acc, p) => ({
        msDone: acc.msDone + p.milestones.filter((m) => m.completed).length,
        msTotal: acc.msTotal + p.milestones.length,
        tkDone: acc.tkDone + p.tasks.filter((tk) => tk.completed).length,
        tkTotal: acc.tkTotal + p.tasks.length,
      }),
      { msDone: 0, msTotal: 0, tkDone: 0, tkTotal: 0 }
    );
  }, [visibleProjects]);

  const statusLabel = (s: ProjectStatus) =>
    s === 'active' ? t.active : s === 'paused' ? t.paused : s === 'completed' ? t.completed : t.planning;

  const ideaStatusLabel = (s: IdeaStatus) =>
    s === 'validating' ? t.validating : s === 'planned' ? t.planned : s === 'archived' ? t.archived : t.idea;

  const openCreateProject = () => {
    setEditingProj(null);
    setProjForm({
      name: '',
      tagline: '',
      description: '',
      category: 'Business',
      status: 'planning',
      startDate: `${activeYear}-01-01`,
      targetDate: `${activeYear}-12-31`,
    });
    setProjModalOpen(true);
  };

  const openEditProject = (p: Project) => {
    setEditingProj(p);
    setProjForm({
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      category: p.category,
      status: p.status,
      startDate: p.startDate || `${activeYear}-01-01`,
      targetDate: p.targetDate,
    });
    setProjModalOpen(true);
  };

  const saveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projForm.name.trim()) return;
    if (editingProj) {
      updateState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === editingProj.id ? { ...p, ...projForm, name: projForm.name.trim() } : p
        ),
      }));
    } else {
      const next: Project = {
        id: generateId('proj'),
        ...projForm,
        name: projForm.name.trim(),
        milestones: [],
        tasks: [],
        notes: '',
        createdAt: new Date().toISOString(),
      };
      updateState((prev) => ({ ...prev, projects: [...prev.projects, next] }));
      setSelectedId(next.id);
    }
    setProjModalOpen(false);
    showToast(t.saved);
  };

  const deleteProject = (id: string) => {
    const remaining = state.projects.filter((p) => p.id !== id);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id || '');
    }
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    showToast(t.saved);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.projectsTitle}
        description={t.projectsDesc}
        actions={
          tab === 'workspace' ? (
            <Button onClick={openCreateProject}>
              <Plus className="w-4 h-4" />
              {t.addProject}
            </Button>
          ) : (
            <Button onClick={() => setIdeaModalOpen(true)}>
              <Plus className="w-4 h-4" />
              {t.addIdea}
            </Button>
          )
        }
      />

      <SegmentedTabs
        tabs={[
          { id: 'workspace', label: t.tabOverview, count: visibleProjects.length },
          { id: 'ideas', label: t.tabIdeas, count: state.businessIdeas.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'workspace' && (
        visibleProjects.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="w-5 h-5" />}
            title={t.noProjectsYet}
            description={t.projectsDesc}
            action={
              <Button onClick={openCreateProject}>
                <Plus className="w-4 h-4" />
                {t.addProject}
              </Button>
            }
          />
        ) : (
          <div className="space-y-5">
            {/* Project Cards Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleProjects.map((p) => {
                const prog = getProjectProgress(p);
                const isSelected = activeProject?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`surface-card rounded-xl p-5 text-start transition-colors cursor-pointer space-y-3 ${
                      isSelected ? 'ring-1 ring-emerald-500 border-emerald-500/50' : 'hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[var(--text-muted)]">
                          {p.category} · {statusLabel(p.status)}
                        </p>
                        <h3 className="text-lg font-semibold text-[var(--text-primary)] truncate mt-0.5">
                          {p.name}
                        </h3>
                      </div>
                      <RadialGauge
                        value={prog}
                        size={48}
                        strokeWidth={4.5}
                        color={prog >= 100 ? CHART_COLORS.emerald : CHART_COLORS.blue}
                        isDark={isDark}
                      />
                    </div>
                    <ProgressBar value={prog} />
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-data">
                      <span>
                        {p.milestones.filter((m) => m.completed).length}/{p.milestones.length} {t.milestones}
                      </span>
                      <span>
                        {p.tasks.filter((tk) => tk.completed).length}/{p.tasks.length} {t.tasksCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Project Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              <DualGradientBarCard
                title={t.projectComparison}
                subtitle={`${projectTotals.msDone}/${projectTotals.msTotal} MS · ${projectTotals.tkDone}/${projectTotals.tkTotal} T`}
                data={projectComparison as Array<Record<string, string | number>>}
                xKey="name"
                series={[{ key: 'progress', label: t.manualProgress, color: CHART_COLORS.violet }]}
                isDark={isDark}
                emptyMessage={t.noProjectsYet}
                valueFormatter={(v) => `${v}%`}
                height={224}
                accent="violet"
                onBarClick={(datum) => {
                  const found = visibleProjects.find((p) => p.name === datum.fullName);
                  if (found) setSelectedId(found.id);
                }}
              />

              <DonutChartCard
                title={t.projectStatusDist}
                data={projectStatusData}
                centerValue={String(visibleProjects.length)}
                centerLabel={t.tabOverview}
                isDark={isDark}
                emptyMessage={t.noProjectsYet}
                size={172}
                accent="emerald"
              />
            </div>

            {/* Project Timeline */}
            <MilestoneTimeline
              title={t.milestoneTimelineTitle}
              subtitle={t.milestoneTimelineSub}
              items={visibleProjects
                .filter((p) => p.targetDate)
                .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
                .slice(0, 6)
                .map((p) => ({
                  id: p.id,
                  periodLabel: p.startDate
                    ? `${p.startDate.slice(0, 4)} → ${p.targetDate}`
                    : p.targetDate,
                  title: p.name,
                  description: p.description || p.status,
                  color:
                    p.status === 'completed'
                      ? CHART_COLORS.emerald
                      : p.status === 'paused'
                      ? CHART_COLORS.amber
                      : CHART_COLORS.violet,
                  progress: getProjectProgress(p),
                }))}
              emptyMessage={t.noProjectsYet}
              onSelectItem={(item) => setSelectedId(item.id)}
            />

            {/* Active Project Workspace */}
            {activeProject && (
              <div className="surface-card rounded-xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-subtle">
                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {activeProject.category} · {statusLabel(activeProject.status)} ·{' '}
                      <span className="font-data">{formatDateShort(activeProject.targetDate, lang)}</span>
                    </div>
                    <h2 className="text-xl font-semibold text-[var(--text-primary)] mt-1">
                      {activeProject.name}
                    </h2>
                    {activeProject.description && (
                      <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
                        {activeProject.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="secondary" size="sm" onClick={() => openEditProject(activeProject)}>
                      <Pencil className="w-3.5 h-3.5" />
                      {t.edit}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(activeProject.id)}
                      className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-rose-500 hover:bg-[var(--bg-hover)] cursor-pointer"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Milestones */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.milestones}</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!msTitle.trim()) return;
                        updateState((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === activeProject.id
                              ? {
                                  ...p,
                                  milestones: [
                                    ...p.milestones,
                                    { id: generateId('pms'), title: msTitle.trim(), dueDate: msDue, completed: false },
                                  ],
                                }
                              : p
                          ),
                        }));
                        setMsTitle('');
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="text"
                        value={msTitle}
                        onChange={(e) => setMsTitle(e.target.value)}
                        placeholder={t.addProjectMilestone}
                        className="flex-1 min-w-[160px] rounded-lg bg-[var(--bg-canvas)] border border-subtle px-3 py-1.5 text-xs text-[var(--text-primary)] min-h-[38px]"
                      />
                      <input
                        type="date"
                        value={msDue}
                        onChange={(e) => setMsDue(e.target.value)}
                        className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2 py-1.5 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                      />
                      <Button type="submit" size="sm" className="min-h-[38px]">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </form>

                    {activeProject.milestones.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-4">{t.noItemsYet}</p>
                    ) : (
                      <ul className="divide-y divide-[var(--border-subtle)] border-t border-subtle">
                        {activeProject.milestones.map((ms) => (
                          <li key={ms.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  updateState((prev) => ({
                                    ...prev,
                                    projects: prev.projects.map((p) =>
                                      p.id === activeProject.id
                                        ? {
                                            ...p,
                                            milestones: p.milestones.map((x) =>
                                              x.id === ms.id ? { ...x, completed: !x.completed } : x
                                            ),
                                          }
                                        : p
                                    ),
                                  }))
                                }
                                className="cursor-pointer shrink-0 text-[var(--text-secondary)] hover:text-emerald-500"
                              >
                                {ms.completed ? (
                                  <Check className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>
                              <span
                                className={`text-sm truncate ${
                                  ms.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {ms.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-xs font-data text-[var(--text-muted)]">
                                {formatDateShort(ms.dueDate, lang)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateState((prev) => ({
                                    ...prev,
                                    projects: prev.projects.map((p) =>
                                      p.id === activeProject.id
                                        ? { ...p, milestones: p.milestones.filter((x) => x.id !== ms.id) }
                                        : p
                                    ),
                                  }))
                                }
                                className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Project Tasks */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.projectTasks}</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!tkTitle.trim()) return;
                        updateState((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === activeProject.id
                              ? {
                                  ...p,
                                  tasks: [
                                    ...p.tasks,
                                    {
                                      id: generateId('ptk'),
                                      title: tkTitle.trim(),
                                      priority: tkPriority,
                                      dueDate: tkDue,
                                      completed: false,
                                      assigneeNote: '',
                                    },
                                  ],
                                }
                              : p
                          ),
                        }));
                        setTkTitle('');
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <input
                        type="text"
                        value={tkTitle}
                        onChange={(e) => setTkTitle(e.target.value)}
                        placeholder={t.addProjectTask}
                        className="flex-1 min-w-[140px] rounded-lg bg-[var(--bg-canvas)] border border-subtle px-3 py-1.5 text-xs text-[var(--text-primary)] min-h-[38px]"
                      />
                      <select
                        value={tkPriority}
                        onChange={(e) => setTkPriority(e.target.value as Priority)}
                        className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2 py-1.5 text-xs text-[var(--text-primary)] min-h-[38px]"
                      >
                        <option value="high">{t.high}</option>
                        <option value="medium">{t.moderate}</option>
                        <option value="low">{t.low}</option>
                      </select>
                      <input
                        type="date"
                        value={tkDue}
                        onChange={(e) => setTkDue(e.target.value)}
                        className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2 py-1.5 text-xs font-data text-[var(--text-primary)] min-h-[38px]"
                      />
                      <Button type="submit" size="sm" className="min-h-[38px]">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </form>

                    {activeProject.tasks.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-4">{t.noItemsYet}</p>
                    ) : (
                      <ul className="divide-y divide-[var(--border-subtle)] border-t border-subtle">
                        {activeProject.tasks.map((tk) => (
                          <li key={tk.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  updateState((prev) => ({
                                    ...prev,
                                    projects: prev.projects.map((p) =>
                                      p.id === activeProject.id
                                        ? {
                                            ...p,
                                            tasks: p.tasks.map((x) =>
                                              x.id === tk.id ? { ...x, completed: !x.completed } : x
                                            ),
                                          }
                                        : p
                                    ),
                                  }))
                                }
                                className="cursor-pointer shrink-0 text-[var(--text-secondary)] hover:text-emerald-500"
                              >
                                {tk.completed ? (
                                  <Check className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm truncate ${
                                    tk.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {tk.title}
                                </p>
                                <span className="text-xs text-[var(--text-muted)]">
                                  {priorityLabels[tk.priority][lang]} · {formatDateShort(tk.dueDate, lang)}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  projects: prev.projects.map((p) =>
                                    p.id === activeProject.id
                                      ? { ...p, tasks: p.tasks.filter((x) => x.id !== tk.id) }
                                      : p
                                  ),
                                }))
                              }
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

                {/* Project Notes */}
                <div className="pt-4 border-t border-subtle">
                  <Textarea
                    label={t.projectNotes}
                    value={activeProject.notes}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === activeProject.id ? { ...p, notes: e.target.value } : p
                        ),
                      }))
                    }
                    className="min-h-[110px]"
                  />
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* Business Ideas & Notes Tab */}
      {tab === 'ideas' && (
        <div className="space-y-4">
          <SegmentedTabs
            tabs={[
              { id: 'all', label: t.all },
              { id: 'idea', label: t.idea },
              { id: 'validating', label: t.validating },
              { id: 'planned', label: t.planned },
              { id: 'archived', label: t.archived },
            ]}
            active={ideaFilter}
            onChange={setIdeaFilter}
          />

          {filteredIdeas.length === 0 ? (
            <EmptyState
              icon={<Lightbulb className="w-5 h-5" />}
              title={t.noIdeasYet}
              description={t.ideasEmptyHint}
              action={
                <Button onClick={() => setIdeaModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  {t.addIdea}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIdeas.map((idea) => (
                <div key={idea.id} className="surface-card rounded-xl p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {idea.projectTag || 'General'} · {ideaStatusLabel(idea.status)}
                      </p>
                      <h3 className="text-base font-semibold text-[var(--text-primary)] mt-0.5">
                        {idea.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          businessIdeas: prev.businessIdeas.filter((x) => x.id !== idea.id),
                        }))
                      }
                      className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {idea.notes && <p className="text-sm text-[var(--text-secondary)]">{idea.notes}</p>}
                  <div className="pt-2 flex items-center gap-2">
                    <select
                      value={idea.status}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          businessIdeas: prev.businessIdeas.map((x) =>
                            x.id === idea.id ? { ...x, status: e.target.value as IdeaStatus } : x
                          ),
                        }))
                      }
                      className="rounded-lg bg-[var(--bg-canvas)] border border-subtle px-2.5 py-1 text-xs text-[var(--text-primary)]"
                    >
                      <option value="idea">{t.idea}</option>
                      <option value="validating">{t.validating}</option>
                      <option value="planned">{t.planned}</option>
                      <option value="archived">{t.archived}</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Project Modal */}
      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title={editingProj ? t.editProject : t.addProject}
      >
        <form onSubmit={saveProject} className="space-y-4">
          <Input
            label={t.projectName}
            required
            value={projForm.name}
            onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
          />
          <Textarea
            label={t.description}
            value={projForm.description}
            onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t.category}
              value={projForm.category}
              onChange={(e) => setProjForm({ ...projForm, category: e.target.value })}
            />
            <Select
              label={t.status}
              value={projForm.status}
              onChange={(e) => setProjForm({ ...projForm, status: e.target.value as ProjectStatus })}
            >
              <option value="planning">{t.planning}</option>
              <option value="active">{t.active}</option>
              <option value="paused">{t.paused}</option>
              <option value="completed">{t.completed}</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t.startDate}
              type="date"
              value={projForm.startDate}
              onChange={(e) => setProjForm({ ...projForm, startDate: e.target.value })}
            />
            <Input
              label={t.targetDate}
              type="date"
              value={projForm.targetDate}
              onChange={(e) => setProjForm({ ...projForm, targetDate: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-subtle">
            <Button variant="secondary" onClick={() => setProjModalOpen(false)}>
              {t.cancel}
            </Button>
            <Button type="submit">{t.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Idea Modal */}
      <Modal open={ideaModalOpen} onClose={() => setIdeaModalOpen(false)} title={t.addIdea}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ideaForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              businessIdeas: [
                { id: generateId('idea'), ...ideaForm, createdAt: new Date().toISOString() },
                ...prev.businessIdeas,
              ],
            }));
            setIdeaForm({ title: '', projectTag: activeProject?.name || state.projects[0]?.name || '', status: 'idea', notes: '' });
            setIdeaModalOpen(false);
            showToast(t.saved);
          }}
        >
          <Input label={t.ideaTitle} required value={ideaForm.title} onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.linkProject} value={ideaForm.projectTag} onChange={(e) => setIdeaForm({ ...ideaForm, projectTag: e.target.value })} />
            <Select label={t.ideaStatus} value={ideaForm.status} onChange={(e) => setIdeaForm({ ...ideaForm, status: e.target.value as IdeaStatus })}>
              <option value="idea">{t.idea}</option>
              <option value="validating">{t.validating}</option>
              <option value="planned">{t.planned}</option>
              <option value="archived">{t.archived}</option>
            </Select>
          </div>
          <Textarea label={t.notes} value={ideaForm.notes} onChange={(e) => setIdeaForm({ ...ideaForm, notes: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIdeaModalOpen(false)}>{t.cancel}</Button>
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
        onConfirm={() => deleteId && deleteProject(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
