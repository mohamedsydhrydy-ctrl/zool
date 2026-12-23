import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useLifeOS } from '../store/LifeOSContext';
import { PeriodMode } from '../types';
import { formatPeriodLabel, getMonthDateRange, getTodayISOString } from '../utils/period';
import { formatMonthLabel } from '../utils/dateAndStats';

const MODES: PeriodMode[] = ['year', 'quarter', 'month', 'week', 'custom', 'all_time'];

export function GlobalPeriodSelector() {
  const { state, t, period, setPeriod, availableYears, ensureYearWorkspace } = useLifeOS();
  const lang = state.settings.language;
  const [customYearOpen, setCustomYearOpen] = useState(false);
  const [newYearInput, setNewYearInput] = useState(String(Math.max(...availableYears) + 1));

  const modeLabels: Record<PeriodMode, string> = {
    year: t.periodYear,
    quarter: t.periodQuarter,
    month: t.periodMonth,
    week: t.periodWeek,
    custom: t.periodCustom,
    all_time: t.periodAllTime,
  };

  const clampYear = (y: number) => Math.max(1970, Math.min(2200, Math.floor(y)));

  const handleModeChange = (mode: PeriodMode) => {
    const base = { ...period, mode };
    if (mode === 'custom' && (!base.startDate || !base.endDate)) {
      base.startDate = `${period.year}-01-01`;
      base.endDate = `${period.year}-12-31`;
    }
    if (mode === 'week' && !base.weekAnchor) {
      const today = getTodayISOString();
      base.weekAnchor = today.startsWith(`${period.year}-`) ? today : `${period.year}-01-04`;
    }
    setPeriod(base);
  };

  const handleYearChange = (nextYear: number) => {
    const y = clampYear(nextYear);
    if (!Number.isFinite(y)) return;
    const anchor = period.weekAnchor?.slice(4) || '-01-04';
    const nextAnchor = `${y}${anchor}`;
    setPeriod({
      ...period,
      year: y,
      weekAnchor: period.mode === 'week' ? nextAnchor : period.weekAnchor,
    });
  };

  const handleAddYear = (e: React.FormEvent) => {
    e.preventDefault();
    const y = clampYear(Number(newYearInput));
    if (!Number.isFinite(y)) return;
    ensureYearWorkspace(y);
    handleYearChange(y);
    setCustomYearOpen(false);
    setNewYearInput(String(y + 1));
  };

  const handleMonthSelect = (m: number) => {
    const [start] = getMonthDateRange(period.year, m);
    setPeriod({ ...period, month: m, weekAnchor: start });
  };

  const periodText = formatPeriodLabel(period, lang, state.settings.weekStartsOn);

  return (
    <div className="flex flex-wrap items-center gap-2 w-full">
      {/* Mode switcher */}
      <div
        className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-subtle overflow-x-auto max-w-full"
        role="tablist"
        aria-label={t.period}
      >
        {MODES.map((m) => {
          const active = period.mode === m;
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(m)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[30px] ${
                active
                  ? 'bg-[var(--brand-violet-soft)] text-[var(--brand-violet-text)] border border-[var(--brand-violet-border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              {modeLabels[m]}
            </button>
          );
        })}
      </div>

      {/* Year controls (for year / quarter / month) */}
      {(period.mode === 'year' || period.mode === 'quarter' || period.mode === 'month') && (
        <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] border border-subtle px-1 py-0.5">
          <button
            type="button"
            onClick={() => handleYearChange(period.year - 1)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="Previous year"
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
          <select
            value={availableYears.includes(period.year) ? period.year : String(period.year)}
            onChange={(e) => handleYearChange(Number(e.target.value))}
            className="bg-transparent text-xs font-semibold font-data text-[var(--text-primary)] px-1 py-0.5 focus:outline-none cursor-pointer"
            aria-label={t.periodYear}
          >
            {!availableYears.includes(period.year) && (
              <option value={period.year} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                {period.year}
              </option>
            )}
            {availableYears.map((y) => {
              const isArch = state.yearWorkspaces?.[String(y)]?.archived;
              return (
                <option key={y} value={y} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                  {y}
                  {isArch ? ` (${t.archivedLabel})` : ''}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => handleYearChange(period.year + 1)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="Next year"
          >
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => setCustomYearOpen((v) => !v)}
            className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            title={t.addYear}
            aria-label={t.addYear}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {customYearOpen && (
        <form onSubmit={handleAddYear} className="inline-flex items-center gap-1">
          <input
            type="number"
            min={1970}
            max={2200}
            value={newYearInput}
            onChange={(e) => setNewYearInput(e.target.value)}
            className="w-20 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-strong text-xs font-data text-[var(--text-primary)]"
            aria-label={t.targetYearLabel}
          />
          <button
            type="submit"
            className="px-2 py-1 rounded-lg bg-[var(--accent)] text-white text-xs font-medium cursor-pointer"
          >
            {t.add}
          </button>
        </form>
      )}

      {/* Quarter picker */}
      {period.mode === 'quarter' && (
        <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-subtle">
          {([1, 2, 3, 4] as const).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setPeriod({ ...period, quarter: q })}
              className={`px-2.5 py-1 rounded-lg text-xs font-data font-medium cursor-pointer ${
                (period.quarter || 1) === q
                  ? 'bg-[var(--brand-violet-soft)] text-[var(--brand-violet-text)] border border-[var(--brand-violet-border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              Q{q}
            </button>
          ))}
        </div>
      )}

      {/* Month picker */}
      {period.mode === 'month' && (
        <select
          value={period.month || 1}
          onChange={(e) => handleMonthSelect(Number(e.target.value))}
          className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-subtle text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
          aria-label={t.periodMonth}
        >
          {Array.from({ length: 12 }, (_, idx) => {
            const m = idx + 1;
            const key = `${period.year}-${String(m).padStart(2, '0')}`;
            return (
              <option key={m} value={m} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                {formatMonthLabel(key, lang, 'long')}
              </option>
            );
          })}
        </select>
      )}

      {/* Week anchor */}
      {period.mode === 'week' && (
        <input
          type="date"
          value={period.weekAnchor || `${period.year}-01-04`}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) return;
            const y = Number(val.slice(0, 4)) || period.year;
            setPeriod({ ...period, year: y, weekAnchor: val });
          }}
          className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-subtle text-xs font-data text-[var(--text-primary)]"
          aria-label={t.periodWeek}
        />
      )}

      {/* Custom range */}
      {period.mode === 'custom' && (
        <div className="inline-flex flex-wrap items-center gap-1.5 text-xs">
          <label className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <span>{t.fromDate}</span>
            <input
              type="date"
              value={period.startDate || ''}
              onChange={(e) => setPeriod({ ...period, startDate: e.target.value })}
              className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-subtle text-xs font-data text-[var(--text-primary)]"
            />
          </label>
          <label className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <span>{t.toDate}</span>
            <input
              type="date"
              value={period.endDate || ''}
              onChange={(e) => setPeriod({ ...period, endDate: e.target.value })}
              className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-subtle text-xs font-data text-[var(--text-primary)]"
            />
          </label>
        </div>
      )}

      {/* Active Period Summary Badge */}
      <span className="ms-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-subtle text-xs text-[var(--text-secondary)] font-data whitespace-nowrap">
        <Calendar className="w-3.5 h-3.5 text-[var(--brand-violet-text)] shrink-0" />
        <span>{periodText}</span>
      </span>
    </div>
  );
}
