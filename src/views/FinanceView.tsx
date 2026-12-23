import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, Download, Printer, Wallet } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useLifeOS } from '../store/LifeOSContext';
import { exportTransactionsCSV } from '../store/storage';
import { SavingsGoal, Transaction, TransactionType } from '../types';
import {
  formatCurrency,
  formatDateShort,
  formatMonthLabel,
  generateId,
  roundCurrency,
} from '../utils/dateAndStats';
import { computeFinanceAnalytics, computeIncomeExpenseButterfly } from '../utils/analytics';
import { formatPeriodLabel, getPeriodMonths, isDateInRange } from '../utils/period';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  SegmentedTabs,
  Select,
} from '../components/ui';
import {
  CATEGORY_SERIES_COLORS,
  CHART_COLORS,
  ChartCard,
  ChartEmptyState,
  DonutChartCard,
  MetricLegend,
  RadialGauge,
  tooltipStyle,
  useChartTheme,
} from '../components/charts/AnalyticsCharts';
import {
  DivergingButterflyChart,
  DualGradientBarCard,
  GradientAreaChartCard,
} from '../components/charts/AdvancedCharts';

const EXPENSE_CATEGORIES = ['Housing', 'Food', 'Transport', 'Business', 'Learning', 'Health', 'Utilities', 'Personal', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Investments', 'Gift', 'Other'];

export function FinanceView() {
  const { state, t, period, periodRange, activeYear, selectedDate, updateState, showToast } = useLifeOS();
  const lang = state.settings.language;
  const isDark = state.settings.theme === 'dark';
  const currency = state.settings.currency;
  const weekStartsOn = state.settings.weekStartsOn;
  const periodLabel = formatPeriodLabel(period, lang, weekStartsOn);

  const periodMonths = useMemo(
    () => getPeriodMonths(period, state, weekStartsOn),
    [period, state, weekStartsOn]
  );

  const [tab, setTab] = useState<'ledger' | 'savings' | 'reports'>('ledger');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [reportMonth, setReportMonth] = useState<string>(() =>
    periodMonths.includes(selectedDate.slice(0, 7)) ? selectedDate.slice(0, 7) : periodMonths[0]
  );

  const effectiveReportMonth = periodMonths.includes(reportMonth) ? reportMonth : periodMonths[0];
  const effectiveMonthFilter =
    monthFilter === 'all' || periodMonths.includes(monthFilter) ? monthFilter : 'all';

  // Transaction Modal
  const [txModal, setTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txForm, setTxForm] = useState({
    date: selectedDate,
    type: 'expense' as TransactionType,
    category: 'Food',
    amount: '',
    description: '',
    account: 'Main',
    recurring: false,
  });

  // Savings Goal Modal
  const [sgModal, setSgModal] = useState(false);
  const [sgForm, setSgForm] = useState({
    title: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: `${activeYear}-12-31`,
    notes: '',
  });
  const [depositTarget, setDepositTarget] = useState<SavingsGoal | null>(null);
  const [depositAmt, setDepositAmt] = useState('');

  const scopedTxs = useMemo(() => {
    return state.transactions
      .filter((tx) =>
        effectiveMonthFilter === 'all'
          ? isDateInRange(tx.date, periodRange)
          : tx.date.startsWith(effectiveMonthFilter)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, effectiveMonthFilter, periodRange]);

  const totalIncome = useMemo(
    () => roundCurrency(scopedTxs.filter((tx) => tx.type === 'income').reduce((a, b) => a + b.amount, 0)),
    [scopedTxs]
  );
  const totalExpenses = useMemo(
    () => roundCurrency(scopedTxs.filter((tx) => tx.type === 'expense').reduce((a, b) => a + b.amount, 0)),
    [scopedTxs]
  );
  const net = roundCurrency(totalIncome - totalExpenses);
  const savingsRate = totalIncome > 0 ? Math.round((net / totalIncome) * 100) : 0;

  const finAnalytics = useMemo(
    () => computeFinanceAnalytics(state, period, weekStartsOn, lang),
    [state, period, weekStartsOn, lang]
  );
  const chartTheme = useChartTheme(isDark);
  const monthlySeries = finAnalytics.monthly;
  const hasChartData = monthlySeries.some((d) => d.income > 0 || d.expense > 0);
  const overallSavingsPct =
    finAnalytics.totalSavingsTarget > 0
      ? Math.min(100, Math.round((finAnalytics.totalSavingsCurrent / finAnalytics.totalSavingsTarget) * 100))
      : 0;

  const reportTxs = useMemo(
    () => state.transactions.filter((tx) => tx.date.startsWith(effectiveReportMonth)),
    [state.transactions, effectiveReportMonth]
  );
  const reportInc = roundCurrency(reportTxs.filter((x) => x.type === 'income').reduce((a, b) => a + b.amount, 0));
  const reportExp = roundCurrency(reportTxs.filter((x) => x.type === 'expense').reduce((a, b) => a + b.amount, 0));

  const reportBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of reportTxs) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, roundCurrency((map.get(tx.category) || 0) + tx.amount));
    }
    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: reportExp > 0 ? Math.round((amount / reportExp) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [reportTxs, reportExp]);

  const openAddTx = () => {
    setEditingTx(null);
    setTxForm({
      date: selectedDate,
      type: 'expense',
      category: 'Food',
      amount: '',
      description: '',
      account: 'Main',
      recurring: false,
    });
    setTxModal(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxForm({
      date: tx.date,
      type: tx.type,
      category: tx.category,
      amount: String(tx.amount),
      description: tx.description,
      account: tx.account,
      recurring: tx.recurring,
    });
    setTxModal(true);
  };

  const saveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = roundCurrency(Number(txForm.amount));
    if (!Number.isFinite(amount) || amount <= 0) return;
    if (editingTx) {
      updateState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((x) =>
          x.id === editingTx.id ? { ...x, ...txForm, amount } : x
        ),
      }));
    } else {
      updateState((prev) => ({
        ...prev,
        transactions: [{ id: generateId('tx'), ...txForm, amount }, ...prev.transactions],
      }));
    }
    setTxModal(false);
    showToast(t.saved);
  };

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = roundCurrency(Number(sgForm.targetAmount));
    const currentAmount = roundCurrency(Number(sgForm.currentAmount) || 0);
    if (!sgForm.title.trim() || !Number.isFinite(targetAmount) || targetAmount <= 0) return;
    updateState((prev) => ({
      ...prev,
      savingsGoals: [
        ...prev.savingsGoals,
        {
          id: generateId('sav'),
          title: sgForm.title.trim(),
          targetAmount,
          currentAmount,
          targetDate: sgForm.targetDate,
          notes: sgForm.notes,
        },
      ],
    }));
    setSgForm({ title: '', targetAmount: '', currentAmount: '0', targetDate: `${activeYear}-12-31`, notes: '' });
    setSgModal(false);
    showToast(t.saved);
  };

  const submitDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositTarget) return;
    const amt = roundCurrency(Number(depositAmt));
    if (!Number.isFinite(amt) || amt <= 0) return;
    updateState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) =>
        g.id === depositTarget.id ? { ...g, currentAmount: roundCurrency(g.currentAmount + amt) } : g
      ),
    }));
    setDepositTarget(null);
    setDepositAmt('');
    showToast(t.saved);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.financeTitle}
        description={t.financeDesc}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                exportTransactionsCSV(state);
                showToast(t.exportStarted);
              }}
              className="no-print"
            >
              <Download className="w-4 h-4" />
              CSV
            </Button>
            <Button onClick={openAddTx} className="no-print">
              <Plus className="w-4 h-4" />
              {t.addTransaction}
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card kpi-accent-emerald rounded-2xl p-5">
          <span className="text-xs text-[var(--text-secondary)]">{t.totalIncome}</span>
          <p className="text-2xl font-semibold font-data text-emerald-500 mt-1">
            {formatCurrency(totalIncome, currency, lang)}
          </p>
        </div>
        <div className="surface-card kpi-accent-rose rounded-2xl p-5">
          <span className="text-xs text-[var(--text-secondary)]">{t.totalExpenses}</span>
          <p className="text-2xl font-semibold font-data text-rose-500 mt-1">
            {formatCurrency(totalExpenses, currency, lang)}
          </p>
        </div>
        <div className={`surface-card rounded-2xl p-5 ${net < 0 ? 'kpi-accent-rose' : 'kpi-accent-cyan'}`}>
          <span className="text-xs text-[var(--text-secondary)]">{t.netCashflow}</span>
          <p className={`text-2xl font-semibold font-data mt-1 ${net < 0 ? 'text-rose-500' : 'text-[var(--text-primary)]'}`}>
            {formatCurrency(net, currency, lang)}
          </p>
        </div>
        <div className="surface-card kpi-accent-violet rounded-2xl p-5">
          <span className="text-xs text-[var(--text-secondary)]">{t.savingsRate}</span>
          <p className="text-2xl font-semibold font-data text-[var(--text-primary)] mt-1">
            {savingsRate}%
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <SegmentedTabs
          tabs={[
            { id: 'ledger', label: t.tabLedger, count: state.transactions.length },
            { id: 'savings', label: t.tabSavings, count: state.savingsGoals.length },
            { id: 'reports', label: t.tabReports },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === 'ledger' && (
          <select
            value={effectiveMonthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] min-h-[36px]"
          >
            <option value="all">{t.allYear} ({periodLabel})</option>
            {periodMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m, lang, 'long', true)}
              </option>
            ))}
          </select>
        )}

        {tab === 'savings' && (
          <Button size="sm" onClick={() => setSgModal(true)}>
            <Plus className="w-3.5 h-3.5" />
            {t.addSavingsGoal}
          </Button>
        )}

        {tab === 'reports' && (
          <div className="flex items-center gap-2">
            <select
              value={effectiveReportMonth}
              onChange={(e) => setReportMonth(e.target.value)}
              className="rounded-lg bg-[var(--bg-surface)] border border-subtle px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] min-h-[36px]"
            >
              {periodMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m, lang, 'long', true)}
                </option>
              ))}
            </select>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" />
              {t.printReport}
            </Button>
          </div>
        )}
      </div>

      {/* Transactions Tab */}
      {tab === 'ledger' && (
        <div className="space-y-4">
          {hasChartData && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
                <DualGradientBarCard
                  title={t.incomeVsExpense}
                  subtitle={periodLabel}
                  data={monthlySeries as Array<Record<string, string | number>>}
                  xKey="month"
                  series={[
                    { key: 'income', label: t.income, color: CHART_COLORS.emerald },
                    { key: 'expense', label: t.expense, color: CHART_COLORS.rose },
                  ]}
                  isDark={isDark}
                  emptyMessage={t.noDataYet}
                  valueFormatter={(v) => formatCurrency(v, currency, lang)}
                  height={240}
                  accent="emerald"
                />

                <DivergingButterflyChart
                  title={t.cashflowBalance}
                  subtitle={periodLabel}
                  data={computeIncomeExpenseButterfly(state, period, lang, weekStartsOn)}
                  leftLabel={t.income}
                  rightLabel={t.expense}
                  leftColor={CHART_COLORS.emerald}
                  rightColor={CHART_COLORS.violet}
                  valueFormatter={(v) => formatCurrency(v, currency, lang)}
                  emptyMessage={t.noDataYet}
                  accent="violet"
                  onSelectRow={(row) => row.key && setMonthFilter(row.key)}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
                <GradientAreaChartCard
                  title={t.cumulativeCashflow}
                  subtitle={periodLabel}
                  data={monthlySeries as Array<Record<string, string | number>>}
                  xKey="month"
                  series={[{ key: 'cumulative', label: t.cumulativeCashflow, color: CHART_COLORS.emerald }]}
                  isDark={isDark}
                  emptyMessage={t.noDataYet}
                  valueFormatter={(v) => formatCurrency(v, currency, lang)}
                  height={224}
                />

                <GradientAreaChartCard
                  title={t.monthlySavingsTrend}
                  subtitle={t.netCashflow}
                  data={monthlySeries as Array<Record<string, string | number>>}
                  xKey="month"
                  series={[{ key: 'net', label: t.netCashflow, color: CHART_COLORS.cyan }]}
                  isDark={isDark}
                  emptyMessage={t.noDataYet}
                  valueFormatter={(v) => formatCurrency(v, currency, lang)}
                  height={224}
                />
              </div>
            </div>
          )}

          {(finAnalytics.expenseCategories.length > 0 || finAnalytics.totalSavingsTarget > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <DonutChartCard
                title={t.expenseBreakdown}
                subtitle={periodLabel}
                data={finAnalytics.expenseCategories}
                centerValue={formatCurrency(
                  roundCurrency(finAnalytics.expenseCategories.reduce((a, b) => a + b.value, 0)),
                  currency,
                  lang
                )}
                centerLabel={t.totalExpenses}
                isDark={isDark}
                emptyMessage={t.noDataYet}
                valueFormatter={(v) => formatCurrency(v, currency, lang)}
              />
              <DonutChartCard
                title={t.savingsProgress}
                subtitle={t.tabSavings}
                data={[
                  { name: t.savedLabel, value: finAnalytics.totalSavingsCurrent, color: CHART_COLORS.emerald },
                  { name: t.remaining, value: finAnalytics.savingsRemaining, color: isDark ? CHART_COLORS.mutedDark : CHART_COLORS.mutedLight },
                ]}
                centerValue={`${overallSavingsPct}%`}
                centerLabel={t.savedLabel}
                isDark={isDark}
                emptyMessage={t.noSavingsYet}
                valueFormatter={(v) => formatCurrency(v, currency, lang)}
              />
            </div>
          )}

          {scopedTxs.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-5 h-5" />}
              title={t.noTransactionsYet}
              description={t.noTransactionsDesc}
              action={
                <Button onClick={openAddTx}>
                  <Plus className="w-4 h-4" />
                  {t.addTransaction}
                </Button>
              }
            />
          ) : (
            <div className="surface-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-subtle bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-secondary)]">
                      <th className="text-start px-4 py-3 font-medium">{t.dateLabel}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.description}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.category}</th>
                      <th className="text-start px-4 py-3 font-medium">{t.account}</th>
                      <th className="text-end px-4 py-3 font-medium">{t.amount}</th>
                      <th className="w-20 px-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {scopedTxs.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[var(--bg-hover)]/40">
                        <td className="px-4 py-2.5 text-xs font-data text-[var(--text-secondary)]">
                          {formatDateShort(tx.date, lang)}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-primary)]">
                          {tx.description || tx.category}
                          {tx.recurring && (
                            <span className="ms-2 text-[11px] text-[var(--text-muted)]">· {t.recurring}</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)]">{tx.category}</td>
                        <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{tx.account}</td>
                        <td
                          className={`px-4 py-2.5 text-end font-data text-sm font-medium ${
                            tx.type === 'income' ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, currency, lang)}
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => openEditTx(tx)}
                              className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  transactions: prev.transactions.filter((x) => x.id !== tx.id),
                                }))
                              }
                              className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

      {/* Savings Goals Tab */}
      {tab === 'savings' && (
        state.savingsGoals.length === 0 ? (
          <EmptyState
            title={t.noSavingsYet}
            description={t.savingsEmptyHint}
            action={
              <Button onClick={() => setSgModal(true)}>
                <Plus className="w-4 h-4" />
                {t.addSavingsGoal}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.savingsGoals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
              return (
                <div key={g.id} className="surface-card rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <RadialGauge
                        value={pct}
                        size={52}
                        strokeWidth={5}
                        color={pct >= 100 ? CHART_COLORS.emerald : CHART_COLORS.blue}
                        isDark={isDark}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-data text-[var(--text-muted)]">
                          {formatDateShort(g.targetDate, lang)}
                        </p>
                        <h3 className="text-base font-semibold text-[var(--text-primary)] mt-0.5 truncate">{g.title}</h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          savingsGoals: prev.savingsGoals.filter((x) => x.id !== g.id),
                        }))
                      }
                      className="text-[var(--text-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-baseline justify-between font-data">
                    <span className="text-lg font-semibold text-[var(--text-primary)]">
                      {formatCurrency(g.currentAmount, currency, lang)}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {t.of} {formatCurrency(g.targetAmount, currency, lang)} ({pct}%)
                    </span>
                  </div>
                  <ProgressBar value={pct} height="h-2" />
                  <div className="flex justify-end pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setDepositTarget(g);
                        setDepositAmt('');
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t.contribute}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Monthly Report Tab */}
      {tab === 'reports' && (
        <div className="surface-card rounded-xl p-6 space-y-6">
          <div className="border-b border-subtle pb-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {formatMonthLabel(effectiveReportMonth, lang, 'long', true)} · {t.tabReports}
            </h2>
            <p className="text-xs font-data text-[var(--text-muted)] mt-0.5">
              {reportTxs.length} {t.tabLedger.toLowerCase()}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
              <span className="text-xs text-[var(--text-secondary)]">{t.totalIncome}</span>
              <p className="text-xl font-semibold font-data text-emerald-500 mt-1">
                {formatCurrency(reportInc, currency, lang)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
              <span className="text-xs text-[var(--text-secondary)]">{t.totalExpenses}</span>
              <p className="text-xl font-semibold font-data text-rose-500 mt-1">
                {formatCurrency(reportExp, currency, lang)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[var(--bg-canvas)] border border-subtle">
              <span className="text-xs text-[var(--text-secondary)]">{t.netCashflow}</span>
              <p className="text-xl font-semibold font-data text-[var(--text-primary)] mt-1">
                {formatCurrency(reportInc - reportExp, currency, lang)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.expenseBreakdown}</h3>
            {reportBreakdown.length === 0 ? (
              <ChartEmptyState message={t.noDataYet} />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                <DonutChartCard
                  title={t.expenseBreakdown}
                  subtitle={formatMonthLabel(effectiveReportMonth, lang, 'long', true)}
                  data={reportBreakdown.map((row, idx) => ({
                    name: row.category,
                    value: row.amount,
                    color: CATEGORY_SERIES_COLORS[idx % CATEGORY_SERIES_COLORS.length],
                  }))}
                  centerValue={formatCurrency(reportExp, currency, lang)}
                  centerLabel={t.totalExpenses}
                  isDark={isDark}
                  emptyMessage={t.noDataYet}
                  valueFormatter={(v) => formatCurrency(v, currency, lang)}
                  size={176}
                />
                <div className="space-y-3">
                  {reportBreakdown.map((row) => (
                    <div key={row.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--text-primary)]">{row.category}</span>
                        <span className="font-data text-[var(--text-secondary)]">
                          {formatCurrency(row.amount, currency, lang)} · {row.pct}%
                        </span>
                      </div>
                      <ProgressBar value={row.pct} tone="rose" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      <Modal
        open={txModal}
        onClose={() => setTxModal(false)}
        title={editingTx ? t.editTransaction : t.addTransaction}
      >
        <form onSubmit={saveTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[var(--bg-elevated)] border border-subtle">
            <button
              type="button"
              onClick={() => setTxForm({ ...txForm, type: 'income', category: INCOME_CATEGORIES[0] })}
              className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                txForm.type === 'income' ? 'bg-emerald-600 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t.income}
            </button>
            <button
              type="button"
              onClick={() => setTxForm({ ...txForm, type: 'expense', category: EXPENSE_CATEGORIES[0] })}
              className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                txForm.type === 'expense' ? 'bg-rose-600 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t.expense}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t.amount}
              type="number"
              step="0.01"
              min="0.01"
              required
              value={txForm.amount}
              onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
            />
            <Input
              label={t.dateLabel}
              type="date"
              value={txForm.date}
              onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label={t.category}
              value={txForm.category}
              onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
            >
              {(txForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Input
              label={t.account}
              value={txForm.account}
              onChange={(e) => setTxForm({ ...txForm, account: e.target.value })}
            />
          </div>
          <Input
            label={t.description}
            value={txForm.description}
            onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
          />
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={txForm.recurring}
              onChange={(e) => setTxForm({ ...txForm, recurring: e.target.checked })}
              className="accent-emerald-500"
            />
            {t.recurring}
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-subtle">
            <Button variant="secondary" onClick={() => setTxModal(false)}>{t.cancel}</Button>
            <Button type="submit">{t.save}</Button>
          </div>
        </form>
      </Modal>

      {/* Savings Goal Modal */}
      <Modal open={sgModal} onClose={() => setSgModal(false)} title={t.addSavingsGoal}>
        <form onSubmit={saveGoal} className="space-y-4">
          <Input label={t.savingsTitleLabel} required value={sgForm.title} onChange={(e) => setSgForm({ ...sgForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label={t.targetAmount} type="number" min="1" required value={sgForm.targetAmount} onChange={(e) => setSgForm({ ...sgForm, targetAmount: e.target.value })} />
            <Input label={t.savedAmount} type="number" min="0" value={sgForm.currentAmount} onChange={(e) => setSgForm({ ...sgForm, currentAmount: e.target.value })} />
          </div>
          <Input label={t.targetDate} type="date" value={sgForm.targetDate} onChange={(e) => setSgForm({ ...sgForm, targetDate: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setSgModal(false)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>

      {/* Deposit Modal */}
      <Modal open={Boolean(depositTarget)} onClose={() => setDepositTarget(null)} title={depositTarget?.title || t.contribute} maxWidth="max-w-sm">
        <form onSubmit={submitDeposit} className="space-y-4">
          <Input label={t.amount} type="number" step="0.01" min="0.01" required value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setDepositTarget(null)}>{t.cancel}</Button><Button type="submit">{t.save}</Button></div>
        </form>
      </Modal>
    </div>
  );
}
