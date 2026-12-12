import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/modal';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Select } from '../ui/select';
import { formatCurrency, parseCurrencyInput, getShortMonthNames } from '../../utils/formatters';

export interface CostFormModalCost {
  id: string;
  description: string;
  amount: string | number;
  category: string | null;
  notes: string | null;
  isRecurring: boolean;
  recurringId: string | null;
  year: number;
  month: number;
  /** Internal flag: this object is a prefill template for creating a new cost, not an existing record to edit. */
  __isNewPrefilled?: boolean;
}

interface Props {
  isOpen: boolean;
  cost: CostFormModalCost | null;
  categories: string[];
  onClose: () => void;
  onSave: (data: { description: string; amount: number; year: number; month: number; category?: string; notes?: string; isRecurring: boolean }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function CostFormModal({ isOpen, cost, categories, onClose, onSave, onDelete }: Props) {
  const { t } = useTranslation();
  const isEditing = !!cost && !cost.__isNewPrefilled;

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDescription(cost?.description ?? '');
    setAmount(cost?.amount ? formatCurrency(cost.amount) : '');
    setCategory(cost?.category ?? '');
    setNotes(cost?.notes ?? '');
    setIsRecurring(cost?.isRecurring ?? false);
    setYear(cost?.year ?? new Date().getFullYear());
    setMonth(cost?.month ?? new Date().getMonth() + 1);
    setError('');
  }, [isOpen, cost]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) { setError(t('financialOverview.descriptionRequired')); return; }
    const amountValue = parseCurrencyInput(amount);
    if (amountValue <= 0) { setError(t('financialOverview.amountRequired')); return; }

    setLoading(true);
    setError('');
    try {
      await onSave({
        description: description.trim(),
        amount: amountValue,
        year,
        month,
        category: category.trim() || undefined,
        notes: notes.trim() || undefined,
        isRecurring,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    if (!confirm(t('financialOverview.confirmDeleteCost'))) return;
    setDeleting(true);
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} title={isEditing ? t('financialOverview.editCost') : t('financialOverview.newCost')} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('common.description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('financialOverview.costDescriptionPlaceholder')}
          required
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('common.value')}
            type="text"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onBlur={() => {
              const num = parseCurrencyInput(amount);
              setAmount(num > 0 ? formatCurrency(num) : '');
            }}
            required
          />
          <Input
            label={t('financialOverview.category')}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="financial-cost-categories"
            placeholder={t('financialOverview.categoryPlaceholder')}
          />
          <datalist id="financial-cost-categories">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select
            label={t('financialOverview.month')}
            options={getShortMonthNames().map((label, idx) => ({ value: String(idx + 1), label }))}
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
            disabled={isEditing}
          />
          <Input
            label={t('common.year')}
            type="number"
            value={String(year)}
            onChange={(e) => setYear(Number(e.target.value))}
            disabled={isEditing}
          />
        </div>
        <Input label={t('financialOverview.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('financialOverview.notesOptional')} />
        <div className="flex items-center gap-2">
          <input
            id="cost-recurring"
            type="checkbox"
            checked={isRecurring}
            onChange={(e) => setIsRecurring(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <label htmlFor="cost-recurring" className="text-sm text-text-secondary cursor-pointer">{t('financialOverview.recurringCheckbox')}</label>
        </div>

        {error && <p className="text-xs text-danger whitespace-pre-line">{error}</p>}

        <div className="flex gap-2">
          {isEditing && onDelete && (
            <Button type="button" variant="danger" onClick={handleDelete} disabled={deleting || loading}>
              {deleting ? t('common.deleting') : t('common.delete')}
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={loading} className="flex-1">
            {loading ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
