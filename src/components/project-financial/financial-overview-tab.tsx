import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, TrendingUp, TrendingDown, Scale, Wallet, PiggyBank } from 'lucide-react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Card, CardHeader, CardTitle } from '../ui/card';
import { Select } from '../ui/select';
import { Button } from '../ui/button';
import { useToastStore } from '../../stores/toast.store';
import { useAuthStore } from '../../stores/auth.store';
import { formatApiError } from '../../services/api';
import * as financialOverviewService from '../../services/project-financial-overview.service';
import * as projectCostService from '../../services/project-cost.service';
import * as projectWithdrawalService from '../../services/project-withdrawal.service';
import type { Project } from '../../types/project.types';
import type { FinancialOverviewResponse, MonthRange } from '../../types/financial-overview.types';
import { formatCurrency, getShortMonthNames } from '../../utils/formatters';
import { FinancialOverviewGrid } from './financial-overview-grid';
import { CostFormModal, type CostFormModalCost } from './cost-form-modal';
import { WithdrawalFormModal } from './withdrawal-form-modal';
import { WithdrawalsMonthModal } from './withdrawals-month-modal';

interface Props {
  projectId: string;
  project: Project;
}

const CHART_COLORS = {
  success: '#10b981',
  danger: '#f43f5e',
  accent: '#3B82F6',
  border: '#1E2036',
  surface3: '#1C1D2E',
  textMuted: '#6B6F8A',
};

function currentYear(): number {
  return new Date().getFullYear();
}

function yearOptions(): { value: string; label: string }[] {
  const year = currentYear();
  const years: number[] = [];
  for (let y = year - 3; y <= year + 2; y++) years.push(y);
  return years.map((y) => ({ value: String(y), label: String(y) }));
}

export function ProjectFinancialOverviewTab({ projectId, project }: Props) {
  const { t } = useTranslation();
  const addToast = useToastStore((s) => s.addToast);
  const userId = useAuthStore((s) => s.user?.id) ?? '';
  const monthNames = getShortMonthNames();

  const [range, setRange] = useState<MonthRange>({
    yearStart: currentYear(), monthStart: 1, yearEnd: currentYear(), monthEnd: 12,
  });
  const [overview, setOverview] = useState<FinancialOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  const [costModalState, setCostModalState] = useState<{ isOpen: boolean; cost: CostFormModalCost | null; defaultMonth?: { year: number; month: number } }>({ isOpen: false, cost: null });
  const [withdrawalModalState, setWithdrawalModalState] = useState<{ isOpen: boolean; year: number; month: number }>({ isOpen: false, year: range.yearStart, month: range.monthStart });
  const [withdrawalsMonthModalState, setWithdrawalsMonthModalState] = useState<{ isOpen: boolean; year: number; month: number }>({ isOpen: false, year: range.yearStart, month: range.monthStart });

  const monthOptions = useMemo(
    () => monthNames.map((label, idx) => ({ value: String(idx + 1), label })),
    [monthNames],
  );

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const result = await financialOverviewService.getOverview(projectId, range);
      setOverview(result);
    } catch (err) {
      addToast(formatApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, range, addToast]);

  const loadCategories = useCallback(async () => {
    try {
      const result = await projectCostService.listCategories(projectId);
      setCategories(result.data);
    } catch {
      /* autocomplete is a non-critical enhancement */
    }
  }, [projectId]);

  useEffect(() => { void loadOverview(); }, [loadOverview]);
  useEffect(() => { void loadCategories(); }, [loadCategories]);

  async function handleExport() {
    setExporting(true);
    try {
      await financialOverviewService.downloadExport(projectId, range, `visao-financeira-${project.name}.xlsx`);
    } catch (err) {
      addToast(formatApiError(err), 'error');
    } finally {
      setExporting(false);
    }
  }

  function openCreateCost(defaultMonth?: { year: number; month: number }, prefill?: { description: string; category: string | null; isRecurring: boolean }) {
    setCostModalState({
      isOpen: true,
      cost: prefill ? { id: '', description: prefill.description, amount: '', category: prefill.category, notes: null, isRecurring: prefill.isRecurring, recurringId: null, year: defaultMonth?.year ?? range.yearStart, month: defaultMonth?.month ?? range.monthStart, __isNewPrefilled: true } as CostFormModalCost : null,
      defaultMonth,
    });
  }

  function openEditCost(cost: CostFormModalCost) {
    setCostModalState({ isOpen: true, cost });
  }

  async function handleSaveCost(data: { description: string; amount: number; year: number; month: number; category?: string; notes?: string; isRecurring: boolean }) {
    const editing = costModalState.cost && !costModalState.cost.__isNewPrefilled ? costModalState.cost : null;
    if (editing) {
      await projectCostService.updateCost(projectId, editing.id, {
        description: data.description, amount: data.amount, category: data.category ?? null, notes: data.notes ?? null, isRecurring: data.isRecurring,
      });
      addToast(t('financialOverview.costUpdated'), 'success');
    } else {
      await projectCostService.createCost(projectId, data);
      addToast(t('financialOverview.costCreated'), 'success');
    }
    await loadOverview();
    await loadCategories();
  }

  async function handleDeleteCost(costId: string) {
    await projectCostService.removeCost(projectId, costId);
    addToast(t('financialOverview.costDeleted'), 'success');
    await loadOverview();
  }

  function openWithdrawalCell(year: number, month: number, hasWithdrawals: boolean) {
    if (hasWithdrawals) {
      setWithdrawalsMonthModalState({ isOpen: true, year, month });
    } else {
      setWithdrawalModalState({ isOpen: true, year, month });
    }
  }

  async function handleSaveWithdrawal(data: { description: string; amount: number; year: number; month: number; notes?: string }) {
    await projectWithdrawalService.createWithdrawal(projectId, data);
    addToast(t('financialOverview.withdrawalCreated'), 'success');
    await loadOverview();
  }

  async function handleUpdateWithdrawal(withdrawalId: string, data: { description: string; amount: number; notes?: string }) {
    await projectWithdrawalService.updateWithdrawal(projectId, withdrawalId, { description: data.description, amount: data.amount, notes: data.notes ?? null });
    addToast(t('financialOverview.withdrawalUpdated'), 'success');
    await loadOverview();
  }

  async function handleDeleteWithdrawal(withdrawalId: string) {
    await projectWithdrawalService.removeWithdrawal(projectId, withdrawalId);
    addToast(t('financialOverview.withdrawalDeleted'), 'success');
    await loadOverview();
  }

  const chartData = useMemo(() => {
    if (!overview) return [];
    return overview.months.map((m) => ({
      label: `${monthNames[m.month - 1]}/${String(m.year).slice(-2)}`,
      revenue: m.revenue.total,
      cost: m.costs.total,
      marginPercent: Math.round(m.marginPercent * 10) / 10,
    }));
  }, [overview, monthNames]);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-tertiary mb-2.5">{t('financialOverview.period')}</span>
          <Select options={monthOptions} value={String(range.monthStart)} onChange={(v) => setRange((r) => ({ ...r, monthStart: Number(v) }))} className="w-28" />
          <Select options={yearOptions()} value={String(range.yearStart)} onChange={(v) => setRange((r) => ({ ...r, yearStart: Number(v) }))} className="w-24" />
          <span className="text-sm text-text-tertiary mb-2.5">{t('financialOverview.periodTo')}</span>
          <Select options={monthOptions} value={String(range.monthEnd)} onChange={(v) => setRange((r) => ({ ...r, monthEnd: Number(v) }))} className="w-28" />
          <Select options={yearOptions()} value={String(range.yearEnd)} onChange={(v) => setRange((r) => ({ ...r, yearEnd: Number(v) }))} className="w-24" />
        </div>
        <Button variant="secondary" onClick={handleExport} disabled={exporting || loading}>
          <Download size={16} className="mr-2" />
          {exporting ? t('financialOverview.exporting') : t('financialOverview.exportXlsx')}
        </Button>
      </div>

      {loading || !overview ? (
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-24 rounded-xl bg-surface-2" />)}
          </div>
          <div className="h-64 rounded-xl bg-surface-2" />
          <div className="h-96 rounded-xl bg-surface-2" />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
            <Card>
              <CardHeader><CardTitle className="text-sm">{t('financialOverview.totalRevenue')}</CardTitle><TrendingUp size={18} className="text-success" /></CardHeader>
              <p className="text-2xl font-bold text-success">{formatCurrency(overview.summary.totalRevenue)}</p>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t('financialOverview.totalCost')}</CardTitle><TrendingDown size={18} className="text-danger" /></CardHeader>
              <p className="text-2xl font-bold text-danger">{formatCurrency(overview.summary.totalCost)}</p>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t('financialOverview.grossMargin')}</CardTitle><Scale size={18} className={overview.summary.grossMargin >= 0 ? 'text-accent' : 'text-danger'} /></CardHeader>
              <p className={`text-2xl font-bold ${overview.summary.grossMargin >= 0 ? 'text-accent' : 'text-danger'}`}>{formatCurrency(overview.summary.grossMargin)}</p>
              <p className="mt-1 text-xs text-text-tertiary">{overview.summary.marginPercent.toFixed(1)}%</p>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t('financialOverview.withdrawals')}</CardTitle><Wallet size={18} className="text-warning" /></CardHeader>
              <p className="text-2xl font-bold text-warning">{formatCurrency(overview.summary.totalWithdrawals)}</p>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t('financialOverview.balance')}</CardTitle><PiggyBank size={18} className={overview.summary.balance >= 0 ? 'text-success' : 'text-danger'} /></CardHeader>
              <p className={`text-2xl font-bold ${overview.summary.balance >= 0 ? 'text-success' : 'text-danger'}`}>{formatCurrency(overview.summary.balance)}</p>
            </Card>
          </div>

          {/* Chart */}
          <Card className="mb-6">
            <CardHeader><CardTitle>{t('financialOverview.chartTitle')}</CardTitle></CardHeader>
            {chartData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ left: 10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.border} />
                    <XAxis dataKey="label" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fill: CHART_COLORS.textMuted, fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: CHART_COLORS.surface3, border: `1px solid ${CHART_COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: '#fafafa' }}
                      formatter={(value, name) => (name === t('financialOverview.marginPercent') ? [`${Number(value).toFixed(1)}%`, name] : [formatCurrency(Number(value)), name])}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="revenue" name={t('financialOverview.revenue')} fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="left" dataKey="cost" name={t('financialOverview.cost')} fill={CHART_COLORS.danger} radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="marginPercent" name={t('financialOverview.marginPercent')} stroke={CHART_COLORS.accent} strokeWidth={2} dot={{ fill: CHART_COLORS.accent, r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-text-muted">{t('financialOverview.noDataToShow')}</p>
            )}
          </Card>

          {/* Grid */}
          <FinancialOverviewGrid
            overview={overview}
            userId={userId}
            projectId={projectId}
            onOperationalCellClick={(series, monthIndex, existing) => {
              const month = overview.months[monthIndex];
              if (existing) {
                openEditCost({ ...existing, amount: String(existing.amount), year: month.year, month: month.month });
              } else {
                openCreateCost({ year: month.year, month: month.month }, { description: series.label, category: null, isRecurring: series.isRecurring });
              }
            }}
            onAddOperationalCost={() => openCreateCost()}
            onWithdrawalCellClick={(monthIndex) => {
              const month = overview.months[monthIndex];
              openWithdrawalCell(month.year, month.month, month.withdrawals.length > 0);
            }}
            onAddWithdrawal={() => setWithdrawalModalState({ isOpen: true, year: range.yearStart, month: range.monthStart })}
          />
        </>
      )}

      <CostFormModal
        isOpen={costModalState.isOpen}
        cost={costModalState.cost}
        categories={categories}
        onClose={() => setCostModalState({ isOpen: false, cost: null })}
        onSave={handleSaveCost}
        onDelete={costModalState.cost && !costModalState.cost.__isNewPrefilled ? () => handleDeleteCost(costModalState.cost!.id) : undefined}
      />

      <WithdrawalFormModal
        isOpen={withdrawalModalState.isOpen}
        defaultYear={withdrawalModalState.year}
        defaultMonth={withdrawalModalState.month}
        onClose={() => setWithdrawalModalState((s) => ({ ...s, isOpen: false }))}
        onSave={handleSaveWithdrawal}
      />

      <WithdrawalsMonthModal
        isOpen={withdrawalsMonthModalState.isOpen}
        withdrawals={overview?.months.find((m) => m.year === withdrawalsMonthModalState.year && m.month === withdrawalsMonthModalState.month)?.withdrawals ?? []}
        year={withdrawalsMonthModalState.year}
        month={withdrawalsMonthModalState.month}
        onClose={() => setWithdrawalsMonthModalState((s) => ({ ...s, isOpen: false }))}
        onAddMore={() => {
          setWithdrawalsMonthModalState((s) => ({ ...s, isOpen: false }));
          setWithdrawalModalState({ isOpen: true, year: withdrawalsMonthModalState.year, month: withdrawalsMonthModalState.month });
        }}
        onUpdate={handleUpdateWithdrawal}
        onDelete={handleDeleteWithdrawal}
      />
    </div>
  );
}
