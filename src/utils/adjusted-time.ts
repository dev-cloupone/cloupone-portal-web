import type { TimeEntryListItem } from '../types/time-entry.types';

export function resolveAdjustedTime(entry: Pick<TimeEntryListItem, 'startTime' | 'endTime' | 'adjustedStartTime' | 'adjustedEndTime'>) {
  return {
    start: entry.adjustedStartTime ?? entry.startTime,
    end: entry.adjustedEndTime ?? entry.endTime,
  };
}
