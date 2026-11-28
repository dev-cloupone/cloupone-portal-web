import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Columns3, ChevronDown } from 'lucide-react';
import { Button } from '../ui/button';

interface ColumnsMenuProps {
  isSuperAdmin: boolean;
  showSubphase: boolean;
  showTicket: boolean;
  showDescription: boolean;
  showAdjustedBlock: boolean;
  onToggleSubphase: () => void;
  onToggleTicket: () => void;
  onToggleDescription: () => void;
  onToggleAdjustedBlock: () => void;
  onReset: () => void;
}

export function ColumnsMenu({
  isSuperAdmin, showSubphase, showTicket, showDescription, showAdjustedBlock,
  onToggleSubphase, onToggleTicket, onToggleDescription, onToggleAdjustedBlock, onReset,
}: ColumnsMenuProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <Button variant="ghost" size="sm" onClick={() => setOpen((o) => !o)}>
        <Columns3 className="w-4 h-4 mr-1" /> {t('timesheet.columnsButtonLabel')}
        <ChevronDown className="w-3.5 h-3.5 ml-1" />
      </Button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 min-w-[220px] rounded-lg border border-border bg-surface-1 p-2 shadow-lg">
          <label className="flex items-center gap-2 px-2 py-1.5 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" checked={showSubphase} onChange={onToggleSubphase}
              className="h-4 w-4 text-accent focus:ring-accent" />
            {t('timesheet.subphaseColumn')}
          </label>
          <label className="flex items-center gap-2 px-2 py-1.5 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" checked={showTicket} onChange={onToggleTicket}
              className="h-4 w-4 text-accent focus:ring-accent" />
            {t('timesheet.ticketColumn')}
          </label>
          <label className="flex items-center gap-2 px-2 py-1.5 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" checked={showDescription} onChange={onToggleDescription}
              className="h-4 w-4 text-accent focus:ring-accent" />
            {t('timesheet.descriptionColumn')}
          </label>
          {isSuperAdmin && (
            <label className="flex items-center gap-2 px-2 py-1.5 text-sm text-text-secondary cursor-pointer">
              <input type="checkbox" checked={showAdjustedBlock} onChange={onToggleAdjustedBlock}
                className="h-4 w-4 text-accent focus:ring-accent" />
              {t('timesheet.adjustedHoursColumn')}
            </label>
          )}
          <div className="mt-1 border-t border-border pt-1">
            <button type="button" onClick={onReset}
              className="w-full px-2 py-1.5 text-left text-sm text-text-muted hover:text-text-primary">
              {t('timesheet.resetColumnsLabel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
