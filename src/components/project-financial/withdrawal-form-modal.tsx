import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../ui/modal';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Select } from '../ui/select';
import { formatCurrency, parseCurrencyInput, getShortMonthNames } from '../../utils/formatters';

interface Props {
  isOpen: boolean;
  defaultYear: number;
  defaultMonth: number;
  onClose: () => void;
  onSave: (data: { description: string; amount: number; year: number; month: number; notes?: string }) => Promise<void>;
}

export function WithdrawalFormModal({ isOpen, defaultYear, defaultMonth, onClose, onSave }: Props) {
  const { t } = useTranslation();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState(defaultMonth);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDescription('');
    setAmount('');
    setNotes('');
    setYear(defaultYear);
    setMonth(defaultMonth);
    setError('');
  }, [isOpen, defaultYear, defaultMonth]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) { setError(t('financialOverview.descriptionRequired')); return; }
    const amountValue = parseCurrencyInput(amount);
    if (amountValue <= 0) { setError(t('financialOverview.amountRequired')); return; }

    setLoading(true);
    setError('');
    try {
      await onSave({ description: description.trim(), amount: amountValue, year, month, notes: notes.trim() || undefined });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} title={t('financialOverview.newWithdrawal')} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('common.description')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('financialOverview.withdrawalDescriptionPlaceholder')}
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
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select
            label={t('financialOverview.month')}
            options={getShortMonthNames().map((label, idx) => ({ value: String(idx + 1), label }))}
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
          />
          <Input label={t('common.year')} type="number" value={String(year)} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
        <Input label={t('financialOverview.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('financialOverview.notesOptional')} />

        {error && <p className="text-xs text-danger whitespace-pre-line">{error}</p>}

        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading} className="flex-1">
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={loading} className="flex-1">
            {loading ? t('common.saving') : t('common.create')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
