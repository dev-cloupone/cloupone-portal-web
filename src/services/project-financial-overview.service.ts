import { api, apiFetch } from './api';
import type { FinancialOverviewResponse, MonthRange } from '../types/financial-overview.types';

function toQuery(range: MonthRange): string {
  return new URLSearchParams({
    yearStart: String(range.yearStart),
    monthStart: String(range.monthStart),
    yearEnd: String(range.yearEnd),
    monthEnd: String(range.monthEnd),
  }).toString();
}

export async function getOverview(projectId: string, range: MonthRange): Promise<FinancialOverviewResponse> {
  return api<FinancialOverviewResponse>(`/projects/${projectId}/financial-overview?${toQuery(range)}`);
}

export async function downloadExport(projectId: string, range: MonthRange, filenameFallback: string): Promise<void> {
  const response = await apiFetch(`/projects/${projectId}/financial-overview/export?${toQuery(range)}`);
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = /filename="?([^"]+)"?/.exec(disposition);
  const filename = match?.[1] || filenameFallback;

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
