import type { FinancialOverviewOperationalCost } from '../types/financial-overview.types';

export function normalizeDescription(description: string): string {
  return description.trim().toLowerCase();
}

type SeriesKeyInput = Pick<FinancialOverviewOperationalCost, 'id' | 'description' | 'isRecurring' | 'recurringId'>;

export function operationalSeriesKey(cost: SeriesKeyInput): string {
  if (cost.recurringId) return cost.recurringId;
  if (cost.isRecurring) return cost.id;
  return normalizeDescription(cost.description);
}

export interface OperationalSeriesRow {
  key: string;
  label: string;
  isRecurring: boolean;
  valuesByMonthIndex: Map<number, FinancialOverviewOperationalCost>;
}

/** Groups operational cost occurrences across months into one visual row per series (recurring template or repeated one-off description). */
export function buildOperationalSeries(monthsOperational: FinancialOverviewOperationalCost[][]): OperationalSeriesRow[] {
  const seriesByKey = new Map<string, OperationalSeriesRow>();

  monthsOperational.forEach((monthCosts, monthIndex) => {
    for (const cost of monthCosts) {
      const key = operationalSeriesKey(cost);
      let series = seriesByKey.get(key);
      if (!series) {
        series = { key, label: cost.description, isRecurring: cost.isRecurring, valuesByMonthIndex: new Map() };
        seriesByKey.set(key, series);
      }
      series.valuesByMonthIndex.set(monthIndex, cost);
    }
  });

  return [...seriesByKey.values()];
}
