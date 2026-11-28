import { useState, type FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Table, TableHead, TableBody, TableRow, TableHeader, TableCell } from '../ui/table';
import { useToastStore } from '../../stores/toast.store';
import { formatApiError } from '../../services/api';
import * as timeEntryService from '../../services/time-entry.service';
import type { TimeEntryListItem } from '../../types/time-entry.types';
import { resolveAdjustedTime } from '../../utils/adjusted-time';

interface ListTableProps {
  entries: TimeEntryListItem[];
  totalHours: string;
  loading: boolean;
  filtering: boolean;
  showConsultantColumn: boolean;
  isSuperAdmin: boolean;
  showSubphase: boolean;
  showTicket: boolean;
  showDescription: boolean;
  showAdjustedBlock: boolean;
  onAdjustedTimeSaved: (entryId: string, adjusted: { adjustedStartTime: string; adjustedEndTime: string; adjustedHours: string }) => void;
}

interface AdjustedTimeDraft {
  adjustedStartTime: string;
  adjustedEndTime: string;
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function AdjustedHeaders() {
  const { t } = useTranslation();
  return (
    <>
      <TableHeader className="text-center">{t('timesheet.adjustedStartColumn')}</TableHeader>
      <TableHeader className="text-center">{t('timesheet.adjustedEndColumn')}</TableHeader>
      <TableHeader className="text-right">{t('timesheet.adjustedHoursColumn')}</TableHeader>
    </>
  );
}

function AdjustedTotalSpacer() {
  return (
    <>
      <td className="px-4 py-3.5" />
      <td className="px-4 py-3.5" />
    </>
  );
}

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <TableRow>
      {Array.from({ length: cols }).map((_, i) => (
        <TableCell key={i}>
          <div className="h-4 w-full max-w-[120px] animate-pulse rounded bg-surface-3" />
        </TableCell>
      ))}
    </TableRow>
  );
}

export function ListTable({ entries, totalHours, loading, filtering, showConsultantColumn, isSuperAdmin, showSubphase, showTicket, showDescription, showAdjustedBlock, onAdjustedTimeSaved }: ListTableProps) {
  const { t } = useTranslation();
  const addToast = useToastStore((s) => s.addToast);
  const [adjustedTimeDraft, setAdjustedTimeDraft] = useState<Record<string, AdjustedTimeDraft>>({});
  const colCount =
    (showConsultantColumn ? 6 : 5)
    + (showSubphase ? 1 : 0)
    + (showTicket ? 1 : 0)
    + (showDescription ? 1 : 0)
    + (isSuperAdmin && showAdjustedBlock ? 3 : 0);
  const totalLabelColSpan =
    4 // Data, Projeto, Início, Fim (fixas, antes da coluna Horas)
    + (showConsultantColumn ? 1 : 0)
    + (showSubphase ? 1 : 0)
    + (showTicket ? 1 : 0);

  function defaultDraft(entry: TimeEntryListItem): AdjustedTimeDraft {
    const { start, end } = resolveAdjustedTime(entry);
    return {
      adjustedStartTime: start.slice(0, 5),
      adjustedEndTime: end.slice(0, 5),
    };
  }

  function draftOf(entry: TimeEntryListItem): AdjustedTimeDraft {
    return adjustedTimeDraft[entry.id] ?? defaultDraft(entry);
  }

  function setDraftField(entry: TimeEntryListItem, field: keyof AdjustedTimeDraft, value: string) {
    setAdjustedTimeDraft((prev) => ({
      ...prev,
      [entry.id]: { ...(prev[entry.id] ?? defaultDraft(entry)), [field]: value },
    }));
  }

  async function handleAdjustedTimeBlur(entry: TimeEntryListItem, e: FocusEvent<HTMLInputElement>) {
    const movingToSiblingInRow = e.relatedTarget instanceof HTMLElement && e.relatedTarget.dataset.rowId === entry.id;
    if (movingToSiblingInRow) return;

    const draft = draftOf(entry);
    const current = defaultDraft(entry);
    if (draft.adjustedStartTime === current.adjustedStartTime && draft.adjustedEndTime === current.adjustedEndTime) return;
    if (draft.adjustedStartTime >= draft.adjustedEndTime) {
      addToast(t('timesheet.adjustedStartBeforeEnd'), 'error');
      return;
    }
    try {
      const updated = await timeEntryService.updateAdjustedTime(entry.id, draft.adjustedStartTime, draft.adjustedEndTime);
      onAdjustedTimeSaved(entry.id, {
        adjustedStartTime: updated.adjustedStartTime ?? draft.adjustedStartTime,
        adjustedEndTime: updated.adjustedEndTime ?? draft.adjustedEndTime,
        adjustedHours: updated.adjustedHours ?? '0.00',
      });
      setAdjustedTimeDraft((prev) => {
        const { [entry.id]: _removed, ...rest } = prev;
        return rest;
      });
      addToast(t('timesheet.adjustedHoursUpdated'), 'success');
    } catch (err) {
      addToast(formatApiError(err), 'error');
    }
  }

  const totalAdjustedHours = entries.reduce((sum, e) => sum + Number(e.adjustedHours ?? 0), 0).toFixed(2);

  if (loading) {
    return (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>{t('timesheet.dateColumn')}</TableHeader>
            {showConsultantColumn && <TableHeader>{t('timesheet.consultantColumn')}</TableHeader>}
            <TableHeader>{t('timesheet.projectColumn')}</TableHeader>
            {showSubphase && <TableHeader>{t('timesheet.subphaseColumn')}</TableHeader>}
            {showTicket && <TableHeader>{t('timesheet.ticketColumn')}</TableHeader>}
            <TableHeader>{t('timesheet.startColumn')}</TableHeader>
            <TableHeader>{t('timesheet.endColumn')}</TableHeader>
            <TableHeader>{t('timesheet.hoursColumn')}</TableHeader>
            {isSuperAdmin && showAdjustedBlock && <AdjustedHeaders />}
            {showDescription && <TableHeader>{t('timesheet.descriptionColumn')}</TableHeader>}
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonRow key={i} cols={colCount} />
          ))}
        </TableBody>
      </Table>
    );
  }

  if (entries.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-16 text-text-muted transition-opacity duration-150 ${filtering ? 'opacity-50 pointer-events-none' : ''}`}>
        <p className="text-sm">{t('timesheet.noEntriesFound')}</p>
      </div>
    );
  }

  return (
    <Table className={`transition-opacity duration-150 ${filtering ? 'opacity-50 pointer-events-none' : ''}`}>
      <TableHead>
        <TableRow>
          <TableHeader>{t('timesheet.dateColumn')}</TableHeader>
          {showConsultantColumn && <TableHeader>{t('timesheet.consultantColumn')}</TableHeader>}
          <TableHeader>{t('timesheet.projectColumn')}</TableHeader>
          {showSubphase && <TableHeader>{t('timesheet.subphaseColumn')}</TableHeader>}
          {showTicket && <TableHeader>{t('timesheet.ticketColumn')}</TableHeader>}
          <TableHeader>{t('timesheet.startColumn')}</TableHeader>
          <TableHeader>{t('timesheet.endColumn')}</TableHeader>
          <TableHeader className="text-right">{t('timesheet.hoursColumn')}</TableHeader>
          {isSuperAdmin && showAdjustedBlock && <AdjustedHeaders />}
          {showDescription && <TableHeader>{t('timesheet.descriptionColumn')}</TableHeader>}
        </TableRow>
      </TableHead>
      <TableBody>
        {entries.map(entry => {
          const draft = draftOf(entry);
          return (
          <TableRow key={entry.id}>
            <TableCell className="whitespace-nowrap">{formatDate(entry.date)}</TableCell>
            {showConsultantColumn && <TableCell>{entry.consultantName}</TableCell>}
            <TableCell>{entry.projectName}</TableCell>
            {showSubphase && <TableCell>{entry.subphaseName || '-'}</TableCell>}
            {showTicket && <TableCell className="max-w-[200px] truncate">{entry.ticketCode || '-'}</TableCell>}
            <TableCell className="whitespace-nowrap">{entry.startTime.slice(0, 5)}</TableCell>
            <TableCell className="whitespace-nowrap">{entry.endTime.slice(0, 5)}</TableCell>
            <TableCell className="text-right font-medium whitespace-nowrap">{Number(entry.hours).toFixed(2)}</TableCell>
            {isSuperAdmin && showAdjustedBlock && (
              <TableCell className="text-center">
                <input
                  type="time"
                  data-row-id={entry.id}
                  value={draft.adjustedStartTime}
                  onChange={(e) => setDraftField(entry, 'adjustedStartTime', e.target.value)}
                  onBlur={(e) => handleAdjustedTimeBlur(entry, e)}
                  className="w-24 rounded-md border border-border bg-surface-2 px-2 py-1 text-center text-sm font-mono text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                />
              </TableCell>
            )}
            {isSuperAdmin && showAdjustedBlock && (
              <TableCell className="text-center">
                <input
                  type="time"
                  data-row-id={entry.id}
                  value={draft.adjustedEndTime}
                  onChange={(e) => setDraftField(entry, 'adjustedEndTime', e.target.value)}
                  onBlur={(e) => handleAdjustedTimeBlur(entry, e)}
                  className="w-24 rounded-md border border-border bg-surface-2 px-2 py-1 text-center text-sm font-mono text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
                />
              </TableCell>
            )}
            {isSuperAdmin && showAdjustedBlock && (
              <TableCell className="text-right font-medium whitespace-nowrap">{Number(entry.adjustedHours ?? 0).toFixed(2)}</TableCell>
            )}
            {showDescription && <TableCell className="max-w-[250px] truncate">{entry.description || '-'}</TableCell>}
          </TableRow>
          );
        })}
        {/* Total row */}
        <tr className="bg-surface-2 font-semibold">
          <td colSpan={totalLabelColSpan} className="px-4 py-3.5 text-sm text-text-secondary text-right">
            {t('timesheet.totalLabel')}
          </td>
          <td className="px-4 py-3.5 text-sm text-text-secondary text-right font-bold">
            {totalHours}h
          </td>
          {isSuperAdmin && showAdjustedBlock && <AdjustedTotalSpacer />}
          {isSuperAdmin && showAdjustedBlock && (
            <td className="px-4 py-3.5 text-sm text-text-secondary text-right font-bold">
              {totalAdjustedHours}h
            </td>
          )}
          {showDescription && <td className="px-4 py-3.5" />}
        </tr>
      </TableBody>
    </Table>
  );
}
