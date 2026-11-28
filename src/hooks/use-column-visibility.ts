import { useEffect, useState } from 'react';

const STORAGE_KEY_PREFIX = 'cloupone_timesheet_visible_columns_';

interface ColumnVisibilityState {
  subphase: boolean;
  ticket: boolean;
  description: boolean;
  adjustedBlock: boolean;
}

const DEFAULT_VISIBILITY: ColumnVisibilityState = {
  subphase: true,
  ticket: true,
  description: true,
  adjustedBlock: true,
};

function getInitialVisibility(userId: string): ColumnVisibilityState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_PREFIX + userId);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        subphase: typeof parsed.subphase === 'boolean' ? parsed.subphase : true,
        ticket: typeof parsed.ticket === 'boolean' ? parsed.ticket : true,
        description: typeof parsed.description === 'boolean' ? parsed.description : true,
        adjustedBlock: typeof parsed.adjustedBlock === 'boolean' ? parsed.adjustedBlock : true,
      };
    }
  } catch {
    /* ignore malformed/unavailable storage */
  }
  return DEFAULT_VISIBILITY;
}

export function useColumnVisibility(userId: string) {
  const [visibility, setVisibility] = useState<ColumnVisibilityState>(() => getInitialVisibility(userId));

  useEffect(() => {
    setVisibility(getInitialVisibility(userId));
  }, [userId]);

  function persist(next: ColumnVisibilityState) {
    setVisibility(next);
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + userId, JSON.stringify(next));
    } catch {
      /* ignore unavailable storage (e.g. private mode quota) */
    }
  }

  return {
    showSubphase: visibility.subphase,
    showTicket: visibility.ticket,
    showDescription: visibility.description,
    showAdjustedBlock: visibility.adjustedBlock,
    toggleSubphase: () => persist({ ...visibility, subphase: !visibility.subphase }),
    toggleTicket: () => persist({ ...visibility, ticket: !visibility.ticket }),
    toggleDescription: () => persist({ ...visibility, description: !visibility.description }),
    toggleAdjustedBlock: () => persist({ ...visibility, adjustedBlock: !visibility.adjustedBlock }),
    resetToDefault: () => persist(DEFAULT_VISIBILITY),
  };
}
