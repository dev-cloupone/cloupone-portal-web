import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Search } from 'lucide-react';
import { Badge } from '../ui/badge';

export interface ConsultantFilterOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface SpecialOption {
  value: string;
  label: string;
}

interface ConsultantFilterSelectProps {
  label?: string;
  options: ConsultantFilterOption[];
  value: string;
  onChange: (value: string) => void;
  /** Opções fixas que aparecem sempre no topo, mesmo durante a busca (ex: "Todos", "Meus apontamentos"). Default: uma única opção "" = common.all. */
  specialOptions?: SpecialOption[];
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function ConsultantFilterSelect({
  label, options, value, onChange, specialOptions,
}: ConsultantFilterSelectProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const specials = specialOptions ?? [{ value: '', label: t('common.all') }];

  const filteredOptions = options.filter((o) => {
    if (!o.isActive && !showInactive) return false;
    if (!query) return true;
    return normalize(o.name).includes(normalize(query));
  });

  const flatItems = [
    ...specials.map((s) => ({ value: s.value, label: s.label, isActive: undefined as boolean | undefined })),
    ...filteredOptions.map((o) => ({ value: o.id, label: o.name, isActive: o.isActive as boolean | undefined })),
  ];

  const selectedSpecial = specials.find((s) => s.value === value);
  const selectedOption = options.find((o) => o.id === value);
  const selectedLabel = selectedSpecial?.label ?? selectedOption?.name ?? specials[0].label;
  const selectedIsInactive = selectedOption ? !selectedOption.isActive : false;

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
        setHighlightedIndex(-1);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function selectValue(v: string) {
    onChange(v);
    setOpen(false);
    setQuery('');
    setHighlightedIndex(-1);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((i) => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < flatItems.length) {
        selectValue(flatItems[highlightedIndex].value);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  }

  return (
    <div className="space-y-1.5" ref={rootRef}>
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-text-tertiary">{label}</label>
      )}
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-2.5 text-left text-sm text-text-primary transition-all duration-200 focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
        >
          <span className={`truncate ${selectedIsInactive ? 'text-text-muted' : ''}`}>{selectedLabel}</span>
          <span className="flex items-center gap-1.5 shrink-0">
            {selectedIsInactive && <Badge variant="danger">{t('common.inactive')}</Badge>}
            <ChevronDown size={14} className="text-text-muted" />
          </span>
        </button>

        {open && (
          <div className="absolute z-20 mt-1 w-full min-w-[220px] rounded-lg border border-border bg-surface-1 shadow-lg">
            <div className="relative p-2">
              <Search size={14} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setHighlightedIndex(-1); }}
                onKeyDown={handleKeyDown}
                placeholder={t('common.searchConsultant')}
                className="w-full rounded-md border border-border bg-surface-2 py-1.5 pl-8 pr-2 text-sm text-text-primary outline-none focus:border-accent"
              />
            </div>
            <div className="max-h-60 overflow-y-auto">
              {flatItems.length === 0 && (
                <p className="px-3 py-2 text-xs text-text-muted">{t('common.noResults')}</p>
              )}
              {flatItems.map((item, i) => (
                <button
                  key={item.value || '__empty__'}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); selectValue(item.value); }}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-surface-2 ${
                    i === highlightedIndex ? 'bg-surface-2' : ''
                  } ${item.isActive === false ? 'text-text-muted' : 'text-text-primary'}`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.isActive === false && <Badge variant="danger">{t('common.inactive')}</Badge>}
                </button>
              ))}
            </div>
            <div className="border-t border-border p-2">
              <label className="flex items-center gap-2 px-1 py-1 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-3.5 w-3.5 text-accent focus:ring-accent"
                />
                {t('common.showInactiveConsultants')}
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
