import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

export const CHART_COLORS = {
  violet: '#8b5cf6',
  emerald: '#10b981',
  cyan: '#22d3ee',
  blue: '#3b82f6',
  rose: '#f43f5e',
  coral: '#fb7185',
  amber: '#f59e0b',
  ember: '#f97316',
  indigo: '#6366f1',
  slate: '#64748b',
  mutedDark: '#232836',
  mutedLight: '#cbd5e1',
};

export const CATEGORY_SERIES_COLORS = [
  CHART_COLORS.violet,
  CHART_COLORS.emerald,
  CHART_COLORS.cyan,
  CHART_COLORS.blue,
  CHART_COLORS.amber,
  CHART_COLORS.rose,
  CHART_COLORS.ember,
  CHART_COLORS.slate,
];

export function useChartTheme(isDark: boolean) {
  return {
    grid: isDark ? 'rgba(248,250,252,0.06)' : 'rgba(15,23,42,0.07)',
    gridStrong: isDark ? 'rgba(248,250,252,0.11)' : 'rgba(15,23,42,0.12)',
    axis: isDark ? '#94a3b8' : '#64748b',
    track: isDark ? 'rgba(248,250,252,0.08)' : 'rgba(15,23,42,0.09)',
    tooltipBg: isDark ? 'rgba(16,19,28,0.96)' : 'rgba(255,255,255,0.98)',
    tooltipBorder: isDark ? 'rgba(139,92,246,0.28)' : 'rgba(15,23,42,0.12)',
    tooltipText: isDark ? '#f8fafc' : '#0f172a',
    tooltipMuted: isDark ? '#94a3b8' : '#64748b',
    cursorFill: isDark ? 'rgba(139,92,246,0.08)' : 'rgba(124,58,237,0.06)',
    cursorStroke: isDark ? 'rgba(34,211,238,0.45)' : 'rgba(124,58,237,0.35)',
  };
}

export function tooltipStyle(isDark: boolean): React.CSSProperties {
  const th = useChartTheme(isDark);
  return {
    backgroundColor: th.tooltipBg,
    border: `1px solid ${th.tooltipBorder}`,
    borderRadius: 12,
    fontSize: 12,
    color: th.tooltipText,
    backdropFilter: 'blur(8px)',
    boxShadow: isDark ? '0 14px 34px rgba(0,0,0,0.55)' : '0 12px 28px rgba(15,23,42,0.12)',
    padding: '8px 12px',
  };
}

export function ChartCard({
  title,
  subtitle,
  action,
  accent,
  className = '',
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
  className?: string;
  children: React.ReactNode;
}) {
  const accentCls = accent ? `kpi-accent-${accent}` : '';
  return (
    <div className={`surface-card rounded-2xl p-4 sm:p-5 flex flex-col min-w-0 ${accentCls} ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
      </div>
      <div className="flex-1 flex flex-col min-w-0">{children}</div>
    </div>
  );
}

export function ChartEmptyState({
  message,
  hint,
  action,
}: {
  message: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center px-4 py-6">
      <div className="relative w-14 h-14 flex items-center justify-center mb-3">
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-[var(--border-strong)] opacity-60" />
        <div className="w-7 h-7 rounded-full border border-[var(--brand-violet-border)] bg-[var(--brand-violet-soft)]" />
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{message}</p>
      {hint && <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs leading-relaxed">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export interface DonutDatum {
  key?: string;
  name: string;
  value: number;
  color: string;
}

export function DonutChartCard({
  title,
  subtitle,
  data,
  centerValue,
  centerLabel,
  isDark,
  emptyMessage,
  emptyHint,
  valueFormatter,
  size = 192,
  layout = 'row',
  activeKey,
  onSelectSegment,
  action,
  accent,
}: {
  title: string;
  subtitle?: string;
  data: DonutDatum[];
  centerValue: string;
  centerLabel?: string;
  isDark: boolean;
  emptyMessage: string;
  emptyHint?: string;
  valueFormatter?: (v: number) => string;
  size?: number;
  layout?: 'row' | 'stacked';
  activeKey?: string | null;
  onSelectSegment?: (item: DonutDatum | null) => void;
  action?: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
}) {
  const activeData = data.filter((d) => d.value > 0);
  const total = activeData.reduce((a, b) => a + b.value, 0);
  const inner = Math.round(size * 0.34);
  const outer = Math.round(size * 0.46);
  const fmt = valueFormatter || ((v: number) => String(v));

  const getItemId = (item: DonutDatum) => item.key ?? item.name;
  const selectedItem = activeKey ? data.find((d) => getItemId(d) === activeKey) : null;
  const displayValue = selectedItem ? fmt(selectedItem.value) : centerValue;
  const displayLabel = selectedItem ? selectedItem.name : centerLabel;

  const handleSegmentClick = (item: DonutDatum) => {
    if (!onSelectSegment) return;
    const id = getItemId(item);
    onSelectSegment(activeKey === id ? null : item);
  };

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      accent={accent}
      action={
        <div className="flex items-center gap-2">
          {activeKey && onSelectSegment && (
            <button
              type="button"
              onClick={() => onSelectSegment(null)}
              className="text-[11px] font-medium text-[var(--brand-violet-text)] hover:underline cursor-pointer"
            >
              × {selectedItem?.name}
            </button>
          )}
          {action}
        </div>
      }
    >
      {total <= 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div
          className={
            layout === 'stacked'
              ? 'flex flex-col items-center gap-4 flex-1 justify-center'
              : 'flex flex-col sm:flex-row items-center gap-5 flex-1 justify-center'
          }
        >
          <div className="relative shrink-0 chart-plot-ltr" style={{ width: size, height: size }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={inner}
                  outerRadius={outer}
                  paddingAngle={activeData.length > 1 ? 3 : 0}
                  cornerRadius={4}
                  stroke="none"
                  animationDuration={520}
                  animationEasing="ease-out"
                  onClick={(_, index) => {
                    const entry = activeData[index];
                    if (entry) handleSegmentClick(entry);
                  }}
                >
                  {activeData.map((entry, idx) => {
                    const id = getItemId(entry);
                    const dimmed = activeKey && activeKey !== id;
                    return (
                      <Cell
                        key={`${id}_${idx}`}
                        fill={entry.color}
                        fillOpacity={dimmed ? 0.28 : 1}
                        className={onSelectSegment ? 'cursor-pointer outline-none transition-opacity' : 'outline-none'}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  formatter={(v, name) => {
                    const num = Number(v ?? 0);
                    const pct = total > 0 ? Math.round((num / total) * 100) : 0;
                    return [`${fmt(num)} (${pct}%)`, String(name ?? '')];
                  }}
                  contentStyle={tooltipStyle(isDark)}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-3 text-center">
              <span className="text-xl font-semibold font-data text-[var(--text-primary)] leading-tight">
                {displayValue}
              </span>
              {displayLabel && (
                <span className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate max-w-[100px]">
                  {displayLabel}
                </span>
              )}
            </div>
          </div>

          <ul
            className={
              layout === 'stacked'
                ? 'w-full grid grid-cols-2 gap-x-4 gap-y-2'
                : 'w-full sm:w-auto sm:min-w-[150px] flex-1 space-y-1.5'
            }
          >
            {data.map((item) => {
              const id = getItemId(item);
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
              const isSelected = activeKey === id;
              const dimmed = Boolean(activeKey && !isSelected);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleSegmentClick(item)}
                    disabled={!onSelectSegment || item.value <= 0}
                    className={`w-full flex items-center justify-between gap-2.5 px-2 py-1 rounded-lg text-xs transition-colors ${
                      onSelectSegment && item.value > 0 ? 'cursor-pointer hover:bg-[var(--bg-hover)]' : 'cursor-default'
                    } ${isSelected ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--brand-violet-border)]' : ''} ${
                      dimmed ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[var(--text-secondary)] truncate">{item.name}</span>
                    </span>
                    <span className="font-data text-[var(--text-primary)] whitespace-nowrap shrink-0">
                      {fmt(item.value)}{' '}
                      <span className="text-[var(--text-muted)]">({pct}%)</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}

export function RadialGauge({
  value,
  size = 56,
  strokeWidth = 5,
  color = CHART_COLORS.emerald,
  isDark = true,
  label,
  showValue = true,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  isDark?: boolean;
  label?: string;
  showValue?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped / 100);
  const track = isDark ? 'rgba(248,250,252,0.08)' : 'rgba(15,23,42,0.09)';
  const fontSize = size >= 120 ? 'text-2xl' : size >= 84 ? 'text-lg' : size >= 52 ? 'text-xs' : 'text-[10px]';

  return (
    <div className="inline-flex flex-col items-center gap-1 shrink-0">
      <div className="relative chart-plot-ltr" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={track}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        {showValue && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`${fontSize} font-semibold font-data text-[var(--text-primary)]`}>
              {clamped}%
            </span>
          </div>
        )}
      </div>
      {label && <span className="text-[11px] text-[var(--text-muted)] text-center">{label}</span>}
    </div>
  );
}

export function MetricLegend({
  items,
  hiddenKeys,
  onToggle,
}: {
  items: Array<{ key?: string; label: string; color: string; value?: string | number }>;
  hiddenKeys?: Set<string>;
  onToggle?: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
      {items.map((item) => {
        const key = item.key ?? item.label;
        const isHidden = hiddenKeys?.has(key) ?? false;
        if (onToggle) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(key)}
              aria-pressed={!isHidden}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-opacity cursor-pointer hover:bg-[var(--bg-hover)] whitespace-nowrap ${
                isHidden ? 'opacity-40 line-through' : 'opacity-100'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              <span>{item.label}</span>
              {item.value !== undefined && (
                <span className="font-data text-[var(--text-primary)]">{item.value}</span>
              )}
            </button>
          );
        }
        return (
          <span key={key} className="inline-flex items-center gap-1.5 px-1 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
            {item.value !== undefined && (
              <span className="font-data text-[var(--text-primary)]">{item.value}</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
