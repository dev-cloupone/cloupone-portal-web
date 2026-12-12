import { api } from './api';
import type { ProjectWithdrawal, MonthRange } from '../types/financial-overview.types';

function toQuery(range: MonthRange): string {
  return new URLSearchParams({
    yearStart: String(range.yearStart),
    monthStart: String(range.monthStart),
    yearEnd: String(range.yearEnd),
    monthEnd: String(range.monthEnd),
  }).toString();
}

export async function listWithdrawals(projectId: string, range: MonthRange): Promise<{ data: ProjectWithdrawal[] }> {
  return api<{ data: ProjectWithdrawal[] }>(`/projects/${projectId}/withdrawals?${toQuery(range)}`);
}

export async function createWithdrawal(projectId: string, data: {
  description: string;
  amount: number;
  year: number;
  month: number;
  notes?: string;
}): Promise<ProjectWithdrawal> {
  return api<ProjectWithdrawal>(`/projects/${projectId}/withdrawals`, { method: 'POST', body: JSON.stringify(data) });
}

export async function updateWithdrawal(projectId: string, withdrawalId: string, data: Partial<{
  description: string;
  amount: number;
  notes: string | null;
}>): Promise<ProjectWithdrawal> {
  return api<ProjectWithdrawal>(`/projects/${projectId}/withdrawals/${withdrawalId}`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function removeWithdrawal(projectId: string, withdrawalId: string): Promise<void> {
  await api(`/projects/${projectId}/withdrawals/${withdrawalId}`, { method: 'DELETE' });
}
