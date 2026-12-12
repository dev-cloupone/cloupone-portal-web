import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, Plus, Circle } from 'lucide-react';
import { useFinancialGridSections, type FinancialGridSection } from '../../hooks/use-financial-grid-sections';
import { buildOperationalSeries } from '../../utils/financial-overview-grid';
import { formatCurrency, getShortMonthNames } from '../../utils/formatters';
import { Badge } from '../ui/badge';
import type { FinancialOverviewOperationalCost, FinancialOverviewResponse } from '../../types/financial-overview.types';

interface Props {
  overview: FinancialOverviewResponse;
  userId: string;
  projectId: string;
  onOperationalCellClick: (series: { key: string; label: string; isRecurring: boolean }, monthIndex: number, existing: FinancialOverviewOperationalCost | null) => void;
  onAddOperationalCost: () => void;
  onWithdrawalCellClick: (monthIndex: number) => void;
  onAddWithdrawal: () => void;
}

const FIRST_COL = 'sticky left-0 z-10 bg-surface-1 text-left min-w-[200px] max-w-[200px]';
const LAST_COL = 'sticky right-0 z-10 bg-surface-1 border-l border-border min-w-[110px]';
const CELL = 'px-2.5 py-2 text-right whitespace-nowrap border-b border-border-subtle';
const HEADER_CELL = 'px-2.5 py-2 text-right text-[10px] font-semibold uppercase tracking-wider text-text-muted bg-surface-2 sticky top-0 z-20';

function hoursLabel(value: number): string {
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}h`;
}

function MoneyCell({ value, className = '', editable = false, onClick }: { value: number; className?: string; editable?: boolean; onClick?: () => void }) {
  return (
    <td
      className={`${CELL} font-mono text-[11px] text-text-secondary ${editable ? 'cursor-pointer hover:bg-accent/10 hover:rounded' : ''} ${className}`}
      onClick={onClick}
    >
      {value === 0 ? <span className="text-text-muted">-</span> : formatCurrency(value)}
    </td>
  );
}

export function FinancialOverviewGrid({
  overview, userId, projectId, onOperationalCellClick, onAddOperationalCost, onWithdrawalCellClick, onAddWithdrawal,
}: Props) {
  const { t } = useTranslation();
  const { isCollapsed, toggleSection } = useFinancialGridSections(userId, projectId);
  const monthNames = getShortMonthNames();
  const months = overview.months;

  const monthLabel = (year: number, month: number) => `${monthNames[month - 1]}/${String(year).slice(-2)}`;

  const operationalSeries = buildOperationalSeries(months.map((m) => m.costs.operational));
  const consultantCostNames = months[0]?.costs.consultants.map((c) => c.userName) ?? [];
  const consultantHoursRows = months[0]?.hours.consultants ?? [];

  function sectionHeaderRow(section: FinancialGridSection, label: string, addButton?: () => void) {
    const collapsed = isCollapsed(section);
    return (
      <tr className="bg-surface-2 cursor-pointer" onClick={() => toggleSection(section)}>
        <td colSpan={months.length + 2} className={`px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-text-tertiary border-b border-border`}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              {collapsed ? <ChevronRight size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
              {label}
            </span>
            {addButton && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); addButton(); }}
                className="inline-flex items-center gap-1 rounded bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent hover:bg-accent/20"
              >
                <Plus size={11} /> {t('common.add')}
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  }

  function isRowsVisible(section: FinancialGridSection) {
    return !isCollapsed(section);
  }

  return (
    <div className="rounded-xl border border-border bg-surface-1 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-[13px] border-collapse">
          <thead>
            <tr>
              <th className={`${HEADER_CELL} ${FIRST_COL} z-30`}>{t('financialOverview.category')}</th>
              {months.map((m) => (
                <th key={`${m.year}-${m.month}`} className={HEADER_CELL}>{monthLabel(m.year, m.month)}</th>
              ))}
              <th className={`${HEADER_CELL} ${LAST_COL} z-30`}>{t('common.total')}</th>
            </tr>
          </thead>
          <tbody>
            {/* REVENUE */}
            {sectionHeaderRow('revenue', t('financialOverview.sectionRevenue'))}
            {isRowsVisible('revenue') && (
              <>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{t('financialOverview.rowInstallments')}</td>
                  {months.map((m, i) => (
                    <td key={i} className={`${CELL} font-mono text-[11px] text-text-secondary`}>
                      {m.revenue.installments === 0 ? <span className="text-text-muted">-</span> : formatCurrency(m.revenue.installments)}
                      {m.pendingInstallments && <Badge variant="warning" className="ml-1 scale-90">{t('financialOverview.pendingBadge')}</Badge>}
                    </td>
                  ))}
                  <MoneyCell value={months.reduce((a, m) => a + m.revenue.installments, 0)} className={LAST_COL} />
                </tr>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{t('financialOverview.rowHourly')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.revenue.hourly} />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.revenue.hourly, 0)} className={LAST_COL} />
                </tr>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{t('financialOverview.rowExpenseBilling')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.revenue.expenses} />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.revenue.expenses, 0)} className={LAST_COL} />
                </tr>
                <tr className="font-bold text-success">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.subtotalRevenue')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.revenue.total} className="font-bold text-success" />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.revenue.total, 0)} className={`${LAST_COL} font-bold text-success`} />
                </tr>
              </>
            )}

            {/* CONSULTANTS */}
            {sectionHeaderRow('consultants', t('financialOverview.sectionConsultants'))}
            {isRowsVisible('consultants') && (
              <>
                {consultantCostNames.map((name, idx) => (
                  <tr key={idx}>
                    <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{name}</td>
                    {months.map((m, i) => <MoneyCell key={i} value={m.costs.consultants[idx]?.amount ?? 0} />)}
                    <MoneyCell value={months.reduce((a, m) => a + (m.costs.consultants[idx]?.amount ?? 0), 0)} className={LAST_COL} />
                  </tr>
                ))}
                <tr className="font-bold text-text-primary">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.subtotalConsultants')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.costs.consultantsTotal} className="font-bold text-text-primary" />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.costs.consultantsTotal, 0)} className={`${LAST_COL} font-bold text-text-primary`} />
                </tr>
              </>
            )}

            {/* REIMBURSEMENTS */}
            {sectionHeaderRow('reimbursements', t('financialOverview.sectionReimbursements'))}
            {isRowsVisible('reimbursements') && (
              <tr>
                <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{t('financialOverview.rowExpenseReimbursement')}</td>
                {months.map((m, i) => <MoneyCell key={i} value={m.costs.expenseReimbursements} />)}
                <MoneyCell value={months.reduce((a, m) => a + m.costs.expenseReimbursements, 0)} className={LAST_COL} />
              </tr>
            )}

            {/* OPERATIONAL */}
            {sectionHeaderRow('operational', t('financialOverview.sectionOperational'), onAddOperationalCost)}
            {isRowsVisible('operational') && (
              <>
                {operationalSeries.map((series) => {
                  const total = [...series.valuesByMonthIndex.values()].reduce((a, c) => a + c.amount, 0);
                  return (
                    <tr key={series.key}>
                      <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>
                        {series.label}
                        {series.isRecurring && <Badge variant="accent" className="ml-1.5 scale-90">{t('financialOverview.recurringTag')}</Badge>}
                      </td>
                      {months.map((_, i) => {
                        const existing = series.valuesByMonthIndex.get(i) ?? null;
                        return (
                          <MoneyCell
                            key={i}
                            value={existing?.amount ?? 0}
                            editable
                            onClick={() => onOperationalCellClick(series, i, existing)}
                          />
                        );
                      })}
                      <MoneyCell value={total} className={LAST_COL} />
                    </tr>
                  );
                })}
                <tr className="font-bold text-text-primary">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.subtotalOperational')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.costs.operationalTotal} className="font-bold text-text-primary" />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.costs.operationalTotal, 0)} className={`${LAST_COL} font-bold text-text-primary`} />
                </tr>
              </>
            )}

            {/* TOTAL COSTS */}
            <tr className="font-bold text-danger border-t-2 border-border">
              <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.subtotalCosts')}</td>
              {months.map((m, i) => <MoneyCell key={i} value={m.costs.total} className="font-bold text-danger" />)}
              <MoneyCell value={months.reduce((a, m) => a + m.costs.total, 0)} className={`${LAST_COL} font-bold text-danger`} />
            </tr>

            {/* HOURS */}
            {sectionHeaderRow('hours', t('financialOverview.sectionHours'))}
            {isRowsVisible('hours') && (
              <>
                {consultantHoursRows.map((_, idx) => (
                  <tr key={idx}>
                    <td className={`${CELL} ${FIRST_COL} font-sans text-[12px]`}>{months[0]?.hours.consultants[idx]?.userName}</td>
                    {months.map((m, i) => {
                      const c = m.hours.consultants[idx];
                      return (
                        <td key={i} className={`${CELL} font-mono text-[11px] text-text-secondary`}>
                          <span className="inline-flex items-center gap-1">
                            {c?.hours === 0 ? <span className="text-text-muted">-</span> : hoursLabel(c?.hours ?? 0)}
                            {c?.hasNoTimesheet && <Circle size={6} className="fill-current text-text-muted" aria-label={t('financialOverview.noTimesheet')} />}
                          </span>
                        </td>
                      );
                    })}
                    <td className={`${CELL} ${LAST_COL} font-mono text-[11px] font-semibold`}>
                      {hoursLabel(months.reduce((a, m) => a + (m.hours.consultants[idx]?.hours ?? 0), 0))}
                    </td>
                  </tr>
                ))}
                <tr className="font-bold text-text-primary">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.totalHours')}</td>
                  {months.map((m, i) => <td key={i} className={`${CELL} font-mono text-[11px] font-bold`}>{hoursLabel(m.hours.totalHours)}</td>)}
                  <td className={`${CELL} ${LAST_COL} font-mono text-[11px] font-bold`}>{hoursLabel(months.reduce((a, m) => a + m.hours.totalHours, 0))}</td>
                </tr>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] text-text-muted`}>{t('financialOverview.budget')}</td>
                  {months.map((m, i) => <td key={i} className={`${CELL} font-mono text-[11px] text-text-muted`}>{m.hours.budgetHours != null ? hoursLabel(m.hours.budgetHours) : '-'}</td>)}
                  <td className={`${CELL} ${LAST_COL} font-mono text-[11px] text-text-muted`}>
                    {months[months.length - 1]?.hours.budgetHours != null
                      ? (overview.project.budgetType === 'total' ? hoursLabel(months[months.length - 1].hours.budgetHours!) : hoursLabel(months.reduce((a, m) => a + (m.hours.budgetHours ?? 0), 0)))
                      : '-'}
                  </td>
                </tr>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] text-text-tertiary`}>{t('financialOverview.utilizationPercent')}</td>
                  {months.map((m, i) => (
                    <td key={i} className={`${CELL} font-mono text-[11px] ${m.hours.utilizationPercent >= 100 ? 'text-warning' : 'text-text-tertiary'}`}>
                      {m.hours.budgetHours != null ? `${m.hours.utilizationPercent.toFixed(0)}%` : '-'}
                    </td>
                  ))}
                  <td className={`${CELL} ${LAST_COL} font-mono text-[11px]`}>
                    {months[months.length - 1]?.hours.budgetHours != null ? `${months[months.length - 1].hours.utilizationPercent.toFixed(0)}%` : '-'}
                  </td>
                </tr>
              </>
            )}

            {/* RESULT */}
            {sectionHeaderRow('result', t('financialOverview.sectionResult'))}
            {isRowsVisible('result') && (
              <>
                <tr className="font-bold text-accent">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.rowGrossMargin')}</td>
                  {months.map((m, i) => <MoneyCell key={i} value={m.margin} className={`font-bold ${m.margin < 0 ? 'text-danger bg-danger/10' : 'text-accent'}`} />)}
                  <MoneyCell value={months.reduce((a, m) => a + m.margin, 0)} className={`${LAST_COL} font-bold text-accent`} />
                </tr>
                <tr>
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] text-text-tertiary`}>{t('financialOverview.rowMarginPercent')}</td>
                  {months.map((m, i) => <td key={i} className={`${CELL} font-mono text-[11px] ${m.marginPercent < 0 ? 'text-danger' : 'text-accent'}`}>{m.marginPercent.toFixed(1)}%</td>)}
                  <td className={`${CELL} ${LAST_COL} font-mono text-[11px] text-accent`}>{overview.summary.marginPercent.toFixed(1)}%</td>
                </tr>
                <tr>
                  <td className={`px-2.5 py-2 text-left border-b border-border-subtle ${FIRST_COL} font-sans text-[12px]`}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span>{t('financialOverview.rowWithdrawals')}</span>
                      <button
                        type="button"
                        onClick={onAddWithdrawal}
                        className="inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent hover:bg-accent/20 shrink-0"
                      >
                        <Plus size={10} /> {t('common.add')}
                      </button>
                    </div>
                  </td>
                  {months.map((m, i) => (
                    <MoneyCell key={i} value={m.withdrawalsTotal} editable className="text-warning" onClick={() => onWithdrawalCellClick(i)} />
                  ))}
                  <MoneyCell value={overview.summary.totalWithdrawals} className={`${LAST_COL} font-bold text-warning`} />
                </tr>
                <tr className="font-bold">
                  <td className={`${CELL} ${FIRST_COL} font-sans text-[12px] font-bold`}>{t('financialOverview.rowCumulativeBalance')}</td>
                  {months.map((m, i) => (
                    <MoneyCell key={i} value={m.cumulativeBalance} className={`font-bold ${m.cumulativeBalance < 0 ? 'text-danger' : 'text-success'}`} />
                  ))}
                  <MoneyCell
                    value={months[months.length - 1]?.cumulativeBalance ?? 0}
                    className={`${LAST_COL} font-bold ${(months[months.length - 1]?.cumulativeBalance ?? 0) < 0 ? 'text-danger' : 'text-success'}`}
                  />
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
