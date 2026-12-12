import { useState } from 'react';

const STORAGE_KEY_PREFIX = 'cloupone_financial_overview_sections_';

export type FinancialGridSection = 'revenue' | 'consultants' | 'reimbursements' | 'operational' | 'hours' | 'result';

const ALL_SECTIONS: FinancialGridSection[] = ['revenue', 'consultants', 'reimbursements', 'operational', 'hours', 'result'];

function storageKey(userId: string, projectId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}_${projectId}`;
}

function getInitialCollapsed(userId: string, projectId: string): Set<FinancialGridSection> {
  try {
    const saved = localStorage.getItem(storageKey(userId, projectId));
    if (saved) {
      const parsed = JSON.parse(saved) as string[];
      return new Set(parsed.filter((s): s is FinancialGridSection => (ALL_SECTIONS as string[]).includes(s)));
    }
  } catch {
    /* ignore malformed/unavailable storage */
  }
  return new Set();
}

export function useFinancialGridSections(userId: string, projectId: string) {
  const [collapsed, setCollapsed] = useState<Set<FinancialGridSection>>(() => getInitialCollapsed(userId, projectId));

  function toggleSection(section: FinancialGridSection) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      try {
        localStorage.setItem(storageKey(userId, projectId), JSON.stringify([...next]));
      } catch {
        /* ignore unavailable storage (e.g. private mode quota) */
      }
      return next;
    });
  }

  return {
    isCollapsed: (section: FinancialGridSection) => collapsed.has(section),
    toggleSection,
  };
}
