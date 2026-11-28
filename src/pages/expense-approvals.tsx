import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, CheckCheck, User, Receipt, Paperclip, MessageSquare } from 'lucide-react';
import { SidebarLayout } from '../components/ui/sidebar-layout';
import { MonthNavigator } from '../components/ui/month-navigator';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Modal } from '../components/ui/modal';
import { Skeleton } from '../components/ui/skeleton';
import { Table, TableHead, TableBody, TableRow, TableHeader, TableCell } from '../components/ui/table';
import { ConsultantFilterSelect } from '../components/shared/consultant-filter-select';
import * as expenseService from '../services/expense.service';
import { BASE_URL } from '../services/api';
import * as consultantService from '../services/consultant.service';
import { formatApiError } from '../services/api';
import { useToastStore } from '../stores/toast.store';
import { formatCurrency } from '../utils/formatters';
import { useNavItems } from '../hooks/use-nav-items';
import { toMonthString } from '../utils/formatters';
import { useLocaleStore } from '../stores/locale.store';
import type { PendingExpense } from '../types/expense.types';
import type { ConsultantOption } from '../types/time-entry.types';

interface PendingExpenseGroup {
  key: string;
  userId: string;
  userName: string;
  userEmail: string;
  weekStart: string;
  weekEnd: string;
  expenses: PendingExpense[];
  totalAmount: number;
}

function getSunday(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d.toISOString().split('T')[0];
}

function formatWeekRange(start: string, end: string): string {
  const locale = useLocaleStore.getState().locale;
  const s = new Date(start + 'T12:00:00');
  const e = new Date(end + 'T12:00:00');
  return `${s.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })} — ${e.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString(useLocaleStore.getState().locale, { day: '2-digit', month: '2-digit' });
}

function groupByWeek(entries: PendingExpense[]): PendingExpenseGroup[] {
  const groups = new Map<string, PendingExpenseGroup>();

  for (const entry of entries) {
    const sunday = getSunday(entry.date);
    const userId = entry.consultantUserId || entry.createdByUserId;
    const key = `${userId}-${sunday}`;

    if (!groups.has(key)) {
      const sundayDate = new Date(sunday + 'T12:00:00');
      const saturdayDate = new Date(sundayDate);
      saturdayDate.setDate(sundayDate.getDate() + 6);

      groups.set(key, {
        key,
        userId,
        userName: entry.consultantName || entry.createdByName || 'Consultor',
        userEmail: entry.createdByEmail || '',
        weekStart: sunday,
        weekEnd: saturdayDate.toISOString().split('T')[0],
        expenses: [],
        totalAmount: 0,
      });
    }

    const group = groups.get(key)!;
    group.expenses.push(entry);
    group.totalAmount += Number(entry.amount);
  }

  return Array.from(groups.values()).sort((a, b) => {
    const weekComp = a.weekStart.localeCompare(b.weekStart);
    if (weekComp !== 0) return weekComp;
    return a.userName.localeCompare(b.userName);
  });
}

export default function ExpenseApprovalsPage() {
  const { t } = useTranslation();
  const navItems = useNavItems();
  const addToast = useToastStore((s) => s.addToast);
  const [groups, setGroups] = useState<PendingExpenseGroup[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterConsultant, setFilterConsultant] = useState('');
  const [consultantOptions, setConsultantOptions] = useState<ConsultantOption[]>([]);

  const [currentMonth, setCurrentMonth] = useState(() => toMonthString(new Date()));

  function goToPreviousMonth() {
    setCurrentMonth((prev) => {
      const [y, m] = prev.split('-').map(Number);
      return toMonthString(new Date(y, m - 2, 1));
    });
  }

  function goToNextMonth() {
    setCurrentMonth((prev) => {
      const [y, m] = prev.split('-').map(Number);
      return toMonthString(new Date(y, m, 1));
    });
  }

  function goToToday() {
    setCurrentMonth(toMonthString(new Date()));
  }

  // Reject modal
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [yearStr, monthStr] = currentMonth.split('-');
      const result = await expenseService.listPending({
        page: 1,
        limit: 100,
        consultantId: filterConsultant || undefined,
        year: parseInt(yearStr),
        month: parseInt(monthStr),
      });
      const grouped = groupByWeek(result.data);
      setGroups(grouped);
      const validKeys = new Set(grouped.map((g) => g.key));
      setExpanded((prev) => new Set([...prev].filter((k) => validKeys.has(k))));
      setSelected((prev) => new Set([...prev].filter((k) => validKeys.has(k))));
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [filterConsultant, currentMonth]);

  async function loadConsultants() {
    try {
      const result = await consultantService.listConsultants({ page: 1, limit: 100 });
      setConsultantOptions(result.data.map((c) => ({ id: c.userId, name: c.userName, isActive: c.isActive })));
    } catch {
      /* silent */
    }
  }

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadConsultants();
  }, []);

  function toggleExpanded(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSelected(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === groups.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(groups.map((g) => g.key)));
    }
  }

  async function handleBatchApprove() {
    const ids = groups
      .filter((g) => selected.has(g.key))
      .flatMap((g) => g.expenses.map((e) => e.id));
    if (ids.length === 0) return;
    try {
      await expenseService.approveExpenses(ids);
      addToast(t('expenses.expensesApproved', { count: ids.length }), 'success');
      setSelected(new Set());
      await loadData();
    } catch (err) {
      addToast(formatApiError(err), 'error');
    }
  }

  async function handleApproveGroup(ids: string[], updates?: Record<string, { approvedAmount: string }>) {
    setActionLoading(true);
    try {
      await expenseService.approveExpenses(ids, updates);
      addToast(t('expenses.expensesApprovedSingle', { count: ids.length }), 'success');
      await loadData();
    } catch (err) {
      addToast(formatApiError(err), 'error');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleApproveOne(id: string, updates?: Record<string, { approvedAmount: string }>) {
    setActionLoading(true);
    try {
      await expenseService.approveExpenses([id], updates);
      addToast(t('expenses.expenseApproved'), 'success');
      await loadData();
    } catch (err) {
      addToast(formatApiError(err), 'error');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    if (!rejectingId || !rejectComment.trim()) return;
    setActionLoading(true);
    try {
      await expenseService.rejectExpense(rejectingId, rejectComment);
      addToast(t('expenses.expenseRejected'), 'warning');
      setRejectingId(null);
      setRejectComment('');
      await loadData();
    } catch (err) {
      addToast(formatApiError(err), 'error');
    } finally {
      setActionLoading(false);
    }
  }

  const totalPending = groups.reduce((sum, g) => sum + g.expenses.length, 0);
  const totalAmount = groups.reduce((sum, g) => sum + g.totalAmount, 0);

  return (
    <SidebarLayout navItems={navItems} title={t('expenses.approvals')}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <MonthNavigator
            currentMonth={currentMonth}
            onPreviousMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            onToday={goToToday}
          />
          <p className="text-sm text-text-muted">
            {t('expenses.pendingExpenses', { count: totalPending })}
            {totalPending > 0 && ` — ${t('common.total')}: ${formatCurrency(totalAmount)}`}
          </p>
        </div>
        <div className="flex gap-3 items-end">
          <div className="w-56">
            <ConsultantFilterSelect
              label={t('expenses.filterConsultant')}
              options={consultantOptions}
              value={filterConsultant}
              onChange={setFilterConsultant}
              specialOptions={[{ value: '', label: t('common.allConsultants') }]}
            />
          </div>
          {selected.size > 0 && (
            <Button onClick={handleBatchApprove} size="sm">
              <CheckCheck size={15} className="mr-1.5" />
              {t('expenses.approveWeeks', { count: selected.size })}
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-danger-muted border border-danger/20 px-3 py-2">
          <p className="text-xs text-danger">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface-1 py-16">
          <CheckCheck size={40} className="text-accent mb-3" />
          <p className="text-text-secondary font-medium">{t('expenses.noPendingExpenses')}</p>
          <p className="text-text-muted text-sm mt-1">
            {t('expenses.allProcessed')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.length > 1 && (
            <div className="flex items-center gap-2 px-1">
              <input
                type="checkbox"
                checked={selected.size === groups.length}
                onChange={toggleSelectAll}
                className="h-4 w-4 rounded border-border text-accent focus:ring-accent bg-surface-2"
              />
              <span className="text-xs text-text-muted">{t('expenses.selectAll')}</span>
            </div>
          )}

          {groups.map((group) => (
            <div
              key={group.key}
              className="rounded-xl border border-border bg-surface-1 overflow-hidden"
            >
              {/* Group header */}
              <div
                className="flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-surface-2/50 transition-colors"
                onClick={() => toggleExpanded(group.key)}
              >
                <input
                  type="checkbox"
                  checked={selected.has(group.key)}
                  onChange={() => toggleSelected(group.key)}
                  onClick={(e) => e.stopPropagation()}
                  className="h-4 w-4 rounded border-border text-accent focus:ring-accent bg-surface-2"
                />
                <button className="text-text-muted" type="button">
                  {expanded.has(group.key) ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-text-muted shrink-0" />
                    <span className="font-semibold text-sm text-text-primary truncate">
                      {group.userName}
                    </span>
                    <span className="text-xs text-text-muted hidden sm:inline">
                      {group.userEmail}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Receipt size={12} className="text-text-muted shrink-0" />
                    <span className="text-xs text-text-secondary">
                      {formatWeekRange(group.weekStart, group.weekEnd)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Badge variant="warning">{formatCurrency(group.totalAmount)}</Badge>
                  <span className="text-xs text-text-muted">
                    {t('expenses.itemCount', { count: group.expenses.length })}
                  </span>
                </div>
              </div>

              {/* Expanded detail */}
              {expanded.has(group.key) && (
                <div className="border-t border-border px-4 py-3 bg-surface-0/50">
                  <ExpenseGroupDetail
                    expenses={group.expenses}
                    onApproveAll={(ids, updates) => handleApproveGroup(ids, updates)}
                    onApproveOne={handleApproveOne}
                    onReject={(id) => {
                      setRejectingId(id);
                      setRejectComment('');
                    }}
                    loading={actionLoading}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={!!rejectingId}
        onClose={() => setRejectingId(null)}
        title={t('expenses.rejectExpense')}
      >
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            {t('expenses.rejectReason')}
          </p>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              {t('expenses.reason')}
            </label>
            <textarea
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder={t('expenses.rejectPlaceholder')}
              className="block w-full rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
            />
          </div>
          <div className="modal-actions">
            <Button variant="secondary" type="button" onClick={() => setRejectingId(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={handleReject}
              disabled={actionLoading || !rejectComment.trim()}
            >
              <MessageSquare size={15} className="mr-1.5" /> {t('expenses.reject')}
            </Button>
          </div>
        </div>
      </Modal>
    </SidebarLayout>
  );
}

// --- Group detail sub-component ---

interface ExpenseGroupDetailProps {
  expenses: PendingExpense[];
  onApproveAll: (ids: string[], updates?: Record<string, { approvedAmount: string }>) => void;
  onApproveOne: (id: string, updates?: Record<string, { approvedAmount: string }>) => void;
  onReject: (id: string) => void;
  loading: boolean;
}

function ExpenseGroupDetail({ expenses, onApproveAll, onApproveOne, onReject, loading }: ExpenseGroupDetailProps) {
  const { t } = useTranslation();
  const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
  const total = sorted.reduce((sum, e) => sum + Number(e.amount), 0);

  const [chargeOverrides, setChargeOverrides] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const e of expenses) {
      initial[e.id] = e.approvedAmount || e.amount;
    }
    return initial;
  });

  useEffect(() => {
    setChargeOverrides((prev) => {
      const next: Record<string, string> = {};
      for (const e of expenses) {
        next[e.id] = prev[e.id] ?? e.approvedAmount ?? e.amount;
      }
      return next;
    });
  }, [expenses]);

  function handleChargeChange(expenseId: string, value: string) {
    setChargeOverrides((prev) => ({ ...prev, [expenseId]: value }));
  }

  function handleApproveOneWithOverride(expense: PendingExpense) {
    const overrideValue = chargeOverrides[expense.id];
    const originalValue = expense.approvedAmount || expense.amount;
    if (overrideValue && overrideValue !== originalValue) {
      onApproveOne(expense.id, { [expense.id]: { approvedAmount: overrideValue } });
    } else {
      onApproveOne(expense.id);
    }
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>{t('expenses.tableDate')}</TableHeader>
              <TableHeader>{t('expenses.tableProject')}</TableHeader>
              <TableHeader>{t('expenses.tableCategory')}</TableHeader>
              <TableHeader className="text-right">{t('expenses.tableValue')}</TableHeader>
              <TableHeader className="text-right">{t('expenses.tableApprovedAmount')}</TableHeader>
              <TableHeader>{t('expenses.tableDescription')}</TableHeader>
              <TableHeader>{t('expenses.tableReceipt')}</TableHeader>
              <TableHeader className="w-24">{t('expenses.tableActions')}</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="whitespace-nowrap font-medium">
                  {formatDate(expense.date)}
                </TableCell>
                <TableCell>
                  <div>{expense.projectName || '—'}</div>
                  {expense.clientName && (
                    <div className="text-xs text-text-muted">{expense.clientName}</div>
                  )}
                </TableCell>
                <TableCell>
                  <div>{expense.categoryName || '—'}</div>
                  {expense.categoryMaxAmount != null && Number(expense.categoryMaxAmount) > 0 && (
                    <div className={`text-xs ${Number(expense.amount) > Number(expense.categoryMaxAmount) ? 'text-danger font-medium' : 'text-text-muted'}`}>
                      {t('expenses.limit')}: {formatCurrency(expense.categoryMaxAmount)}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono whitespace-nowrap">
                  <div>{formatCurrency(expense.amount)}</div>
                  {expense.kmQuantity && (
                    <div className="text-xs text-accent">{Number(expense.kmQuantity).toFixed(1)} km</div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={chargeOverrides[expense.id] ?? expense.approvedAmount ?? expense.amount}
                    onChange={(e) => handleChargeChange(expense.id, e.target.value)}
                    className="w-28 rounded-md border border-border bg-surface-2 px-2 py-1 text-right text-sm font-mono text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                  />
                </TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {expense.description || '—'}
                </TableCell>
                <TableCell>
                  {expense.receiptFileId ? (
                    <a href={`${BASE_URL}/uploads/download/${expense.receiptFileId}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      <Paperclip size={14} />
                    </a>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleApproveOneWithOverride(expense)}
                      disabled={loading}
                      className="rounded-md p-1.5 text-accent hover:bg-success-muted transition-colors disabled:opacity-50"
                      title={t('expenses.approve')}
                    >
                      <CheckCheck size={15} />
                    </button>
                    <button
                      onClick={() => onReject(expense.id)}
                      disabled={loading}
                      className="rounded-md p-1.5 text-danger hover:bg-danger-muted transition-colors disabled:opacity-50"
                      title={t('expenses.reject')}
                    >
                      <MessageSquare size={15} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-sm text-text-secondary">
          {t('expenses.totalLabel')}{' '}
          <span className="font-semibold text-text-primary">{formatCurrency(total)}</span>
          {' \u00b7 '}
          {t('expenses.expenseCount', { count: sorted.length })}
        </span>
        <Button onClick={() => {
          const updates: Record<string, { approvedAmount: string }> = {};
          for (const e of sorted) {
            const overrideValue = chargeOverrides[e.id];
            const originalValue = e.approvedAmount || e.amount;
            if (overrideValue && overrideValue !== originalValue) {
              updates[e.id] = { approvedAmount: overrideValue };
            }
          }
          onApproveAll(sorted.map(e => e.id), Object.keys(updates).length > 0 ? updates : undefined);
        }} disabled={loading} size="sm">
          <CheckCheck size={15} className="mr-1.5" /> {t('expenses.approveAll')}
        </Button>
      </div>
    </div>
  );
}
