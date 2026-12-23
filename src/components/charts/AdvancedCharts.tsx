import React, { useId, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  CHART_COLORS,
  ChartCard,
  ChartEmptyState,
  MetricLegend,
  tooltipStyle,
  useChartTheme,
} from './AnalyticsCharts';
import { AccentTone, StatusTag } from '../ui';

// ---------------------------------------------------------------------------
// 1. KpiSparklineCard (Image 2 Row 1)
// ---------------------------------------------------------------------------
export function KpiSparklineCard({
  title,
  value,
  unit,
  delta,
  deltaPositive,
  sublabel,
  series,
  color = CHART_COLORS.violet,
  tone = 'violet',
  variant = 'area',
  isDark = true,
  onClick,
}: {
  title: string;
  value: string | number;
  unit?: string;
  delta?: string | null;
  deltaPositive?: boolean;
  sublabel?: string;
  series: number[];
  color?: string;
  tone?: Exclude<AccentTone, 'neutral'>;
  variant?: 'area' | 'bar';
  isDark?: boolean;
  onClick?: () => void;
}) {
  const gradId = useId().replace(/:/g, '');
  const hasRealData = series.some((v) => v !== 0);
  const chartData = series.map((v, i) => ({ i, v }));

  const cardBody = (
    <div
      className={`surface-card kpi-accent-${tone} rounded-2xl overflow-hidden flex flex-col justify-between h-full min-h-[126px] ${
        onClick ? 'cursor-pointer hover:border-[var(--border-strong)] transition-colors' : ''
      }`}
    >
      <div className="px-4 pt-3.5 pb-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
            {title}
          </span>
          {delta && (
            <span
              className={`text-[11px] font-data font-medium whitespace-nowrap shrink-0 ${
                deltaPositive === false
                  ? 'text-rose-500'
                  : deltaPositive === true
                  ? 'text-emerald-500'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {delta}
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1.5 mt-1.5 min-w-0">
          <span className="text-[22px] sm:text-2xl font-semibold font-data tracking-tight text-[var(--text-primary)] leading-none truncate">
            {value}
          </span>
          {unit && <span className="text-xs text-[var(--text-muted)] shrink-0">{unit}</span>}
        </div>
        {sublabel && (
          <p className="text-[11px] text-[var(--text-muted)] mt-1 truncate">{sublabel}</p>
        )}
      </div>

      {/* Sparkline strip (only renders bars/line when real data exists) */}
      <div className="h-[42px] w-full mt-1 chart-plot-ltr px-1">
        {hasRealData ? (
          <ResponsiveContainer width="100%" height="100%">
            {variant === 'bar' ? (
              <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                <Bar dataKey="v" radius={[3, 3, 0, 0]} fill={`url(#spark_${gradId})`} maxBarSize={10}>
                  {chartData.map((d, idx) => (
                    <Cell
                      key={idx}
                      fill={color}
                      fillOpacity={d.v > 0 ? 0.38 + (d.v / Math.max(1, ...series)) * 0.58 : 0.08}
                    />
                  ))}
                </Bar>
                <defs>
                  <linearGradient id={`spark_${gradId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.95} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.25} />
                  </linearGradient>
                </defs>
              </BarChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark_${gradId}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={isDark ? 0.32 : 0.22} />
                    <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={color}
                  strokeWidth={2}
                  fill={`url(#spark_${gradId})`}
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={500}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-end px-3 pb-2">
            <div className="w-full border-b border-dashed border-[var(--border-subtle)]" />
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full h-full text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 rounded-2xl">
        {cardBody}
      </button>
    );
  }
  return cardBody;
}

// ---------------------------------------------------------------------------
// 2. ConcentricRadialRings (Images 1 "Money structure" & 4 ORION Hero Dial)
// ---------------------------------------------------------------------------
export interface RadialRingItem {
  key: string;
  label: string;
  value: number; // 0-100
  color: string;
  detail?: string;
}

export function ConcentricRadialRings({
  title,
  subtitle,
  items,
  centerValue,
  centerLabel,
  mode = 'full',
  isDark = true,
  emptyMessage,
  emptyHint,
  activeKey,
  onSelectRing,
  action,
  accent,
}: {
  title: string;
  subtitle?: string;
  items: RadialRingItem[];
  centerValue: string;
  centerLabel?: string;
  mode?: 'full' | 'open';
  isDark?: boolean;
  emptyMessage: string;
  emptyHint?: string;
  activeKey?: string | null;
  onSelectRing?: (item: RadialRingItem | null) => void;
  action?: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
}) {
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const size = 248;
  const cx = size / 2;
  const cy = size / 2;
  const visibleItems = items.slice(0, 6);
  const strokeWidth = visibleItems.length >= 5 ? 9 : 11;
  const gap = visibleItems.length >= 5 ? 6 : 8;
  const outerR = 104;
  const sweepRatio = mode === 'open' ? 0.75 : 1; // 270deg open arc or full 360deg
  const trackColor = isDark ? 'rgba(248,250,252,0.075)' : 'rgba(15,23,42,0.08)';
  const tickColor = isDark ? 'rgba(248,250,252,0.12)' : 'rgba(15,23,42,0.12)';

  const focusKey = hoverKey ?? activeKey ?? null;
  const focusItem = focusKey ? visibleItems.find((i) => i.key === focusKey) : null;

  const handleToggle = (item: RadialRingItem) => {
    if (!onSelectRing) return;
    onSelectRing(activeKey === item.key ? null : item);
  };

  return (
    <ChartCard title={title} subtitle={subtitle} action={action} accent={accent}>
      {visibleItems.length === 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5 flex-1">
          <div className="relative shrink-0 chart-plot-ltr" style={{ width: size, height: size }}>
            <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full">
              {/* Subtle outer radial tick marks (Image 4 command dial feel) */}
              {Array.from({ length: 36 }).map((_, idx) => {
                const angle = (idx * 10 * Math.PI) / 180;
                const r1 = outerR + 12;
                const r2 = idx % 3 === 0 ? outerR + 18 : outerR + 15;
                return (
                  <line
                    key={idx}
                    x1={cx + Math.cos(angle) * r1}
                    y1={cy + Math.sin(angle) * r1}
                    x2={cx + Math.cos(angle) * r2}
                    y2={cy + Math.sin(angle) * r2}
                    stroke={tickColor}
                    strokeWidth={idx % 3 === 0 ? 1.5 : 1}
                    strokeLinecap="round"
                  />
                );
              })}

              <g transform={mode === 'open' ? `rotate(135 ${cx} ${cy})` : `rotate(-90 ${cx} ${cy})`}>
                {visibleItems.map((item, idx) => {
                  const r = outerR - idx * (strokeWidth + gap);
                  if (r < 34) return null;
                  const circ = 2 * Math.PI * r;
                  const arcLen = circ * sweepRatio;
                  const pct = Math.max(0, Math.min(100, item.value));
                  const valLen = (pct / 100) * arcLen;
                  const isDimmed = Boolean(focusKey && focusKey !== item.key);
                  return (
                    <g
                      key={item.key}
                      onMouseEnter={() => setHoverKey(item.key)}
                      onMouseLeave={() => setHoverKey(null)}
                      onClick={() => handleToggle(item)}
                      className={onSelectRing ? 'cursor-pointer' : undefined}
                      style={{ opacity: isDimmed ? 0.28 : 1, transition: 'opacity 180ms ease' }}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill="none"
                        stroke={trackColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${arcLen} ${circ}`}
                        strokeLinecap="round"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill="none"
                        stroke={item.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${Math.max(valLen, pct > 0 ? 2 : 0)} ${circ}`}
                        strokeLinecap="round"
                        style={{
                          transition: 'stroke-dasharray 500ms cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                      />
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Center Metric Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
              <span className="text-2xl font-semibold font-data text-[var(--text-primary)] leading-none">
                {focusItem ? `${Math.round(focusItem.value)}%` : centerValue}
              </span>
              {(focusItem?.label || centerLabel) && (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 max-w-[90px] truncate">
                  {focusItem ? focusItem.label : centerLabel}
                </span>
              )}
            </div>
          </div>

          <ul className="w-full sm:w-auto sm:min-w-[155px] flex-1 space-y-1.5">
            {visibleItems.map((item) => {
              const isSelected = activeKey === item.key;
              const isDimmed = Boolean(focusKey && focusKey !== item.key);
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoverKey(item.key)}
                    onMouseLeave={() => setHoverKey(null)}
                    onClick={() => handleToggle(item)}
                    className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      onSelectRing ? 'cursor-pointer hover:bg-[var(--bg-hover)]' : 'cursor-default'
                    } ${isSelected ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--brand-violet-border)]' : ''} ${
                      isDimmed ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[var(--text-secondary)] truncate">{item.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0 font-data">
                      {item.detail && (
                        <span className="text-[11px] text-[var(--text-muted)]">{item.detail}</span>
                      )}
                      <span className="text-[var(--text-primary)] font-semibold">
                        {Math.round(item.value)}%
                      </span>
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

// ---------------------------------------------------------------------------
// 3. ActivityHeatmapPanel (Image 3 Amber/Ember Annual Matrix)
// ---------------------------------------------------------------------------
export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function ActivityHeatmapPanel({
  title,
  subtitle,
  days,
  year,
  lang,
  selectedDate,
  onSelectDate,
  lessLabel = 'Less',
  moreLabel = 'More',
  action,
}: {
  title: string;
  subtitle?: string;
  days: HeatmapDay[];
  year: number;
  lang: 'en' | 'ar';
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
  lessLabel?: string;
  moreLabel?: string;
  action?: React.ReactNode;
}) {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);

  const { weeks, monthLabels } = useMemo(() => {
    if (days.length === 0) return { weeks: [] as Array<Array<HeatmapDay | null>>, monthLabels: [] as Array<{ label: string; col: number }> };
    const firstDt = new Date(`${days[0].date}T00:00:00Z`);
    const padStart = firstDt.getUTCDay(); // 0=Sun
    const padded: Array<HeatmapDay | null> = [
      ...Array.from({ length: padStart }, () => null),
      ...days,
    ];
    const w: Array<Array<HeatmapDay | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      w.push(padded.slice(i, i + 7));
    }
    const labels: Array<{ label: string; col: number }> = [];
    let lastMonth = -1;
    const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', timeZone: 'UTC' });
    w.forEach((col, colIdx) => {
      const firstReal = col.find(Boolean);
      if (!firstReal) return;
      const m = Number(firstReal.date.slice(5, 7));
      if (m !== lastMonth) {
        lastMonth = m;
        labels.push({ label: fmt.format(new Date(`${firstReal.date}T00:00:00Z`)), col: colIdx });
      }
    });
    return { weeks: w, monthLabels: labels };
  }, [days, lang]);

  const cellColor = (level: 0 | 1 | 2 | 3 | 4) => `var(--heat-${level})`;

  return (
    <ChartCard title={title} subtitle={subtitle} action={action} accent="amber">
      <div className="w-full overflow-x-auto pb-1">
        <div className="min-w-[660px] chart-plot-ltr">
          {/* Month labels */}
          <div className="flex relative h-5 mb-1">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}_${m.col}`}
                className="text-[11px] text-[var(--text-muted)] absolute whitespace-nowrap"
                style={{ left: `${(m.col / Math.max(1, weeks.length)) * 100}%` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* 7 × ~53 Matrix */}
          <div className="flex gap-[3px]" role="grid" aria-label={`${title} ${year}`}>
            {weeks.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-[3px] flex-1">
                {Array.from({ length: 7 }).map((_, rowIdx) => {
                  const cell = col[rowIdx];
                  if (!cell) {
                    return <div key={rowIdx} className="aspect-square rounded-[3px] opacity-0" />;
                  }
                  const isSel = selectedDate === cell.date;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onMouseEnter={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(cell)}
                      onClick={() => onSelectDate?.(cell.date)}
                      title={`${cell.date}: ${cell.count}`}
                      aria-label={`${cell.date}: ${cell.count}`}
                      className={`aspect-square w-full rounded-[3px] transition-transform duration-150 ${
                        onSelectDate ? 'cursor-pointer hover:scale-125 hover:z-10' : 'cursor-default'
                      } ${isSel ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[var(--bg-surface)] z-10' : ''}`}
                      style={{ backgroundColor: cellColor(cell.level) }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer status + Ember scale legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-subtle text-xs">
        <div className="min-h-[20px] flex items-center gap-2 font-data text-[var(--text-secondary)]">
          {hovered ? (
            <>
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                style={{ backgroundColor: cellColor(hovered.level) }}
              />
              <span className="text-[var(--text-primary)]">{hovered.date}</span>
              <span>— {hovered.count}</span>
            </>
          ) : selectedDate ? (
            <span className="text-[var(--text-muted)]">{selectedDate}</span>
          ) : (
            <span className="text-[var(--text-muted)]">{year}</span>
          )}
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <span>{lessLabel}</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="w-3 h-3 rounded-[3px]"
              style={{ backgroundColor: cellColor(lvl) }}
            />
          ))}
          <span>{moreLabel}</span>
        </div>
      </div>
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 4. WeekdayFrequencyChart (Image 3 bottom-right)
// ---------------------------------------------------------------------------
export interface WeekdayDatum {
  dayIndex: number;
  label: string;
  count: number;
}

export function WeekdayFrequencyChart({
  title,
  subtitle,
  data,
  isDark = true,
  color = CHART_COLORS.ember,
  emptyMessage,
  emptyHint,
  onSelectDay,
  activeDayIndex,
}: {
  title: string;
  subtitle?: string;
  data: WeekdayDatum[];
  isDark?: boolean;
  color?: string;
  emptyMessage: string;
  emptyHint?: string;
  onSelectDay?: (dayIndex: number | null) => void;
  activeDayIndex?: number | null;
}) {
  const ch = useChartTheme(isDark);
  const max = Math.max(0, ...data.map((d) => d.count));
  const peakDay = max > 0 ? data.find((d) => d.count === max) : null;

  return (
    <ChartCard
      title={peakDay ? peakDay.label : title}
      subtitle={peakDay ? subtitle || title : undefined}
      accent="amber"
    >
      {max === 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="h-[196px] w-full chart-plot-ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
              <CartesianGrid vertical={false} stroke={ch.grid} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tick={{ fill: ch.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: ch.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: ch.cursorFill }}
                contentStyle={tooltipStyle(isDark)}
              />
              <Bar
                dataKey="count"
                radius={[6, 6, 0, 0]}
                maxBarSize={38}
                onClick={(entry) => {
                  if (!onSelectDay) return;
                  const idx = (entry as unknown as { dayIndex?: number })?.dayIndex;
                  if (typeof idx === 'number') {
                    onSelectDay(activeDayIndex === idx ? null : idx);
                  }
                }}
              >
                {data.map((d) => {
                  const isPeak = d.count === max;
                  const isSelected = activeDayIndex === d.dayIndex;
                  return (
                    <Cell
                      key={d.dayIndex}
                      fill={color}
                      fillOpacity={
                        activeDayIndex !== null && activeDayIndex !== undefined && !isSelected
                          ? 0.22
                          : isPeak
                          ? 0.92
                          : 0.28
                      }
                      stroke={color}
                      strokeOpacity={isPeak || isSelected ? 1 : 0.7}
                      strokeWidth={1.5}
                      className={onSelectDay ? 'cursor-pointer' : undefined}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 5. GradientAreaChartCard (Images 1, 2 & 3 smooth spline area)
// ---------------------------------------------------------------------------
export interface SeriesConfig {
  key: string;
  label: string;
  color: string;
}

export function GradientAreaChartCard({
  title,
  subtitle,
  data,
  xKey,
  series,
  isDark = true,
  emptyMessage,
  emptyHint,
  valueFormatter,
  height = 248,
  action,
  accent,
  onPointClick,
}: {
  title: string;
  subtitle?: string;
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesConfig[];
  isDark?: boolean;
  emptyMessage: string;
  emptyHint?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
  action?: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
  onPointClick?: (datum: Record<string, string | number>) => void;
}) {
  const ch = useChartTheme(isDark);
  const uid = useId().replace(/:/g, '');
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const toggleSeries = (key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (next.size < series.length - 1) next.add(key);
      return next;
    });
  };

  const hasData = data.some((row) => series.some((s) => Number(row[s.key] ?? 0) !== 0));
  const fmt = valueFormatter || ((v: number) => String(v));

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      accent={accent}
      action={action}
    >
      {!hasData ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="flex flex-col gap-3 flex-1">
          {series.length > 1 && (
            <MetricLegend
              items={series.map((s) => ({ key: s.key, label: s.label, color: s.color }))}
              hiddenKeys={hidden}
              onToggle={toggleSeries}
            />
          )}
          <div className="w-full chart-plot-ltr" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 12, bottom: 0, left: -12 }}
                onClick={(ev) => {
                  if (!onPointClick || !ev || ev.activeTooltipIndex === undefined) return;
                  const idx = Number(ev.activeTooltipIndex);
                  if (Number.isFinite(idx) && data[idx]) {
                    onPointClick(data[idx]);
                  }
                }}
              >
                <defs>
                  {series.map((s) => (
                    <linearGradient key={s.key} id={`area_${uid}_${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={s.color} stopOpacity={isDark ? 0.34 : 0.24} />
                      <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke={ch.grid} strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  tick={{ fill: ch.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: ch.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: ch.cursorStroke, strokeWidth: 1.5, strokeDasharray: '4 4' }}
                  formatter={(v, name) => [fmt(Number(v ?? 0)), String(name ?? '')]}
                  contentStyle={tooltipStyle(isDark)}
                />
                {series
                  .filter((s) => !hidden.has(s.key))
                  .map((s) => (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2.25}
                      fill={`url(#area_${uid}_${s.key})`}
                      activeDot={{
                        r: 5,
                        stroke: isDark ? '#0b0e16' : '#ffffff',
                        strokeWidth: 2,
                        fill: s.color,
                      }}
                      animationDuration={550}
                    />
                  ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 6. DualGradientBarCard (Images 1 & 2 rounded stacked or grouped bars)
// ---------------------------------------------------------------------------
export function DualGradientBarCard({
  title,
  subtitle,
  data,
  xKey,
  series,
  stacked = false,
  isDark = true,
  emptyMessage,
  emptyHint,
  valueFormatter,
  height = 240,
  action,
  accent,
  onBarClick,
}: {
  title: string;
  subtitle?: string;
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesConfig[];
  stacked?: boolean;
  isDark?: boolean;
  emptyMessage: string;
  emptyHint?: string;
  valueFormatter?: (v: number) => string;
  height?: number;
  action?: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
  onBarClick?: (datum: Record<string, string | number>) => void;
}) {
  const ch = useChartTheme(isDark);
  const uid = useId().replace(/:/g, '');
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const toggleSeries = (key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (next.size < series.length - 1) next.add(key);
      return next;
    });
  };

  const hasData = data.some((row) => series.some((s) => Number(row[s.key] ?? 0) !== 0));
  const fmt = valueFormatter || ((v: number) => String(v));
  const visibleSeries = series.filter((s) => !hidden.has(s.key));

  return (
    <ChartCard title={title} subtitle={subtitle} action={action} accent={accent}>
      {!hasData ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="flex flex-col gap-3 flex-1">
          {series.length > 1 && (
            <MetricLegend
              items={series.map((s) => ({ key: s.key, label: s.label, color: s.color }))}
              hiddenKeys={hidden}
              onToggle={toggleSeries}
            />
          )}
          <div className="w-full chart-plot-ltr" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 8, bottom: 0, left: -14 }}
                onClick={(ev) => {
                  if (!onBarClick || !ev || ev.activeTooltipIndex === undefined) return;
                  const idx = Number(ev.activeTooltipIndex);
                  if (Number.isFinite(idx) && data[idx]) {
                    onBarClick(data[idx]);
                  }
                }}
              >
                <defs>
                  {series.map((s) => (
                    <linearGradient key={s.key} id={`bar_${uid}_${s.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={s.color} stopOpacity={0.98} />
                      <stop offset="100%" stopColor={s.color} stopOpacity={0.48} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke={ch.grid} strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey={xKey}
                  tick={{ fill: ch.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: ch.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: ch.cursorFill }}
                  formatter={(v, name) => [fmt(Number(v ?? 0)), String(name ?? '')]}
                  contentStyle={tooltipStyle(isDark)}
                />
                {visibleSeries.map((s, idx) => {
                  const isTop = !stacked || idx === visibleSeries.length - 1;
                  return (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.label}
                      stackId={stacked ? 'a' : undefined}
                      fill={`url(#bar_${uid}_${s.key})`}
                      radius={isTop ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                      maxBarSize={stacked ? 26 : 18}
                      className={onBarClick ? 'cursor-pointer' : undefined}
                      animationDuration={480}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 7. DivergingButterflyChart (Image 1 "Investment structure" / Image 4 flank)
// ---------------------------------------------------------------------------
export interface ButterflyDatum {
  key?: string;
  label: string;
  left: number;
  right: number;
}

export function DivergingButterflyChart({
  title,
  subtitle,
  data,
  leftLabel,
  rightLabel,
  leftColor = CHART_COLORS.emerald,
  rightColor = CHART_COLORS.violet,
  valueFormatter,
  emptyMessage,
  emptyHint,
  onSelectRow,
  accent,
}: {
  title: string;
  subtitle?: string;
  data: ButterflyDatum[];
  leftLabel: string;
  rightLabel: string;
  leftColor?: string;
  rightColor?: string;
  valueFormatter?: (v: number) => string;
  emptyMessage: string;
  emptyHint?: string;
  onSelectRow?: (row: ButterflyDatum) => void;
  accent?: 'violet' | 'emerald' | 'cyan' | 'blue' | 'amber' | 'rose';
}) {
  const maxVal = Math.max(
    0,
    ...data.flatMap((d) => [Math.abs(d.left), Math.abs(d.right)])
  );
  const fmt = valueFormatter || ((v: number) => String(v));

  return (
    <ChartCard title={title} subtitle={subtitle} accent={accent}>
      {maxVal === 0 || data.length === 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="space-y-3 flex-1">
          <div className="flex items-center justify-center gap-6 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: leftColor }} />
              {leftLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: rightColor }} />
              {rightLabel}
            </span>
          </div>

          <div className="space-y-2.5 chart-plot-ltr">
            {data.map((row) => {
              const lPct = Math.min(100, (Math.abs(row.left) / maxVal) * 100);
              const rPct = Math.min(100, (Math.abs(row.right) / maxVal) * 100);
              return (
                <button
                  key={row.key ?? row.label}
                  type="button"
                  onClick={() => onSelectRow?.(row)}
                  className={`w-full grid grid-cols-[1fr_76px_1fr] sm:grid-cols-[1fr_92px_1fr] items-center gap-2 rounded-lg px-1 py-1 text-xs transition-colors ${
                    onSelectRow ? 'cursor-pointer hover:bg-[var(--bg-hover)]' : 'cursor-default'
                  }`}
                >
                  {/* Left bar growing toward left from center */}
                  <div className="flex items-center justify-end gap-2 min-w-0">
                    <span className="hidden sm:inline font-data text-[11px] text-[var(--text-muted)] shrink-0">
                      {fmt(row.left)}
                    </span>
                    <div className="w-full max-w-[180px] h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex justify-end">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${lPct}%`, backgroundColor: leftColor }}
                      />
                    </div>
                  </div>

                  {/* Center label */}
                  <span className="text-center font-medium text-[var(--text-primary)] truncate text-[11px]">
                    {row.label}
                  </span>

                  {/* Right bar growing toward right from center */}
                  <div className="flex items-center justify-start gap-2 min-w-0">
                    <div className="w-full max-w-[180px] h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex justify-start">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${rPct}%`, backgroundColor: rightColor }}
                      />
                    </div>
                    <span className="hidden sm:inline font-data text-[11px] text-[var(--text-muted)] shrink-0">
                      {fmt(row.right)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 8. MilestoneTimeline (Image 1 bottom-center alternating vertical timeline)
// ---------------------------------------------------------------------------
export interface TimelineNodeItem {
  id: string;
  periodLabel: string;
  title: string;
  description?: string;
  color: string;
  progress?: number;
}

export function MilestoneTimeline({
  title,
  subtitle,
  items,
  emptyMessage,
  emptyHint,
  onSelectItem,
  action,
}: {
  title: string;
  subtitle?: string;
  items: TimelineNodeItem[];
  emptyMessage: string;
  emptyHint?: string;
  onSelectItem?: (item: TimelineNodeItem) => void;
  action?: React.ReactNode;
}) {
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      {items.length === 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="relative py-2">
          {/* Central spine on md+, start spine on mobile */}
          <div className="absolute top-0 bottom-0 start-[11px] md:start-1/2 md:-translate-x-1/2 w-px bg-[var(--border-strong)]" />
          <div className="space-y-4">
            {items.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              return (
                <div
                  key={item.id}
                  className="relative grid grid-cols-1 md:grid-cols-2 items-center gap-2 md:gap-8"
                >
                  {/* Concentric target dot */}
                  <span
                    className="absolute start-[11px] md:start-1/2 top-3 -translate-x-1/2 rtl:translate-x-1/2 md:-translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center bg-[var(--bg-surface)] border"
                    style={{ borderColor: item.color }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  </span>

                  {/* Card content alternating on md+ */}
                  <div
                    className={`ps-8 md:ps-0 ${
                      isLeft ? 'md:col-start-1 md:pe-7 md:text-end' : 'md:col-start-2 md:ps-7 md:text-start'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectItem?.(item)}
                      className={`w-full rounded-xl surface-elevated px-3.5 py-2.5 text-start ${
                        isLeft ? 'md:text-end' : 'md:text-start'
                      } ${onSelectItem ? 'cursor-pointer hover:border-[var(--border-strong)] transition-colors' : 'cursor-default'}`}
                    >
                      <span
                        className="text-[11px] font-data font-semibold"
                        style={{ color: item.color }}
                      >
                        {item.periodLabel}
                      </span>
                      <p className="text-sm font-medium text-[var(--text-primary)] mt-0.5 truncate">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      {typeof item.progress === 'number' && (
                        <div className="mt-2 h-1 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(0, Math.min(100, item.progress))}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 9. RankedMetricTable (Image 2 bottom-right "Top Performers")
// ---------------------------------------------------------------------------
export interface RankedMetricRow {
  id: string;
  label: string;
  subtitle?: string;
  metric: string;
  delta?: string;
  deltaTone?: AccentTone;
  status?: string;
  statusTone?: AccentTone;
  color: string;
  icon?: React.ReactNode;
}

export function RankedMetricTable({
  title,
  subtitle,
  rows,
  emptyMessage,
  emptyHint,
  onSelectRow,
  action,
}: {
  title: string;
  subtitle?: string;
  rows: RankedMetricRow[];
  emptyMessage: string;
  emptyHint?: string;
  onSelectRow?: (row: RankedMetricRow) => void;
  action?: React.ReactNode;
}) {
  return (
    <ChartCard title={title} subtitle={subtitle} action={action}>
      {rows.length === 0 ? (
        <ChartEmptyState message={emptyMessage} hint={emptyHint} />
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <div className="divide-y divide-[var(--border-subtle)] min-w-[280px]">
            {rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => onSelectRow?.(row)}
                className={`w-full flex items-center justify-between gap-3 py-2.5 px-2 rounded-lg text-start transition-colors ${
                  onSelectRow ? 'cursor-pointer hover:bg-[var(--bg-hover)]' : 'cursor-default'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-semibold"
                    style={{
                      backgroundColor: `${row.color}22`,
                      color: row.color,
                      border: `1px solid ${row.color}44`,
                    }}
                  >
                    {row.icon ?? row.label.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {row.label}
                    </p>
                    {row.subtitle && (
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {row.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-end">
                    <span className="block text-sm font-data font-semibold text-[var(--text-primary)]">
                      {row.metric}
                    </span>
                    {row.delta && (
                      <span
                        className={`block text-[11px] font-data ${
                          row.deltaTone === 'rose'
                            ? 'text-rose-500'
                            : row.deltaTone === 'emerald'
                            ? 'text-emerald-500'
                            : row.deltaTone === 'amber'
                            ? 'text-amber-500'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {row.delta}
                      </span>
                    )}
                  </div>
                  {row.status && (
                    <StatusTag tone={row.statusTone ?? 'neutral'} className="hidden sm:inline-flex">
                      {row.status}
                    </StatusTag>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
