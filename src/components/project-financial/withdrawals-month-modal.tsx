import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { Modal } from '../ui/modal';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { IconButton } from '../ui/icon-button';
import { formatCurrency, parseCurrencyInput, getShortMonthName } from '../../utils/formatters';
import type { FinancialOverviewWithdrawalEntry } from '../../types/financial-overview.types';

interface Props {
  isOpen: boolean;
  withdrawals: FinancialOverviewWithdrawalEntry[];
  year: number;
  month: number;
  onClose: () => void;
  onAddMore: () => void;
  onUpdate: (withdrawalId: string, data: { description: string; amount: number; notes?: string }) => Promise<void>;
  onDelete: (withdrawalId: string) => Promise<void>;
}

export function WithdrawalsMonthModal({ isOpen, withdrawals, year, month, onClose, onAddMore, onUpdate, onDelete }: Props) {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDescription, setEditDescription] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setEditingId(null);
      setError('');
    }
  }, [isOpen]);

  function startEdit(w: FinancialOverviewWithdrawalEntry) {
    setEditingId(w.id);
    setEditDescription(w.description);
    setEditAmount(formatCurrency(w.amount));
  }

  async function handleSaveEdit(id: string) {
    setError('');
    const amountValue = parseCurrencyInput(editAmount);
    if (!editDescription.trim() || amountValue <= 0) { setError(t('financialOverview.amountRequired')); return; }
    setBusyId(id);
    try {
      await onUpdate(id, { description: editDescription.trim(), amount: amountValue });
      setEditingId(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(t('financialOverview.confirmDeleteWithdrawal'))) return;
    setBusyId(id);
    try {
      await onDelete(id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal isOpen={isOpen} title={`${t('financialOverview.withdrawalsOf')} ${getShortMonthName(month - 1)}/${year}`} onClose={onClose}>
      <div className="space-y-3">
        {withdrawals.length === 0 ? (
          <p className="text-sm text-text-tertiary">{t('financialOverview.noWithdrawalsThisMonth')}</p>
        ) : (
          withdrawals.map((w) => (
            <div key={w.id} className="rounded-lg border border-border px-3 py-2.5">
              {editingId === w.id ? (
                <div className="space-y-2">
                  <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                  <Input
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    onBlur={() => {
                      const num = parseCurrencyInput(editAmount);
                      setEditAmount(num > 0 ? formatCurrency(num) : '');
                    }}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>{t('common.cancel')}</Button>
                    <Button size="sm" onClick={() => handleSaveEdit(w.id)} disabled={busyId === w.id}>{t('common.save')}</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{w.description}</p>
                    <p className="text-sm text-warning font-semibold">{formatCurrency(w.amount)}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <IconButton onClick={() => startEdit(w)} aria-label={t('common.edit')}>
                      <Pencil size={14} />
                    </IconButton>
                    <IconButton onClick={() => handleDelete(w.id)} aria-label={t('common.delete')} disabled={busyId === w.id}>
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {error && <p className="text-xs text-danger whitespace-pre-line">{error}</p>}

        <div className="modal-actions">
          <Button variant="secondary" onClick={onAddMore}>
            <Plus size={16} className="mr-2" /> {t('financialOverview.newWithdrawal')}
          </Button>
          <Button onClick={onClose}>{t('common.close')}</Button>
        </div>
      </div>
    </Modal>
  );
}
