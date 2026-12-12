import { api } from './api';
import type { ProjectCost, MonthRange } from '../types/financial-overview.types';

function toQuery(range: MonthRange): string {
  return new URLSearchParams({
    yearStart: String(range.yearStart),
    monthStart: String(range.monthStart),
    yearEnd: String(range.yearEnd),
    monthEnd: String(range.monthEnd),
  }).toString();
}

export async function listCosts(projectId: string, range: MonthRange): Promise<{ data: ProjectCost[] }> {
  return api<{ data: ProjectCost[] }>(`/projects/${projectId}/costs?${toQuery(range)}`);
}

export async function listCategories(projectId: string): Promise<{ data: string[] }> {
  return api<{ data: string[] }>(`/projects/${projectId}/costs/categories`);
}

export async function createCost(projectId: string, data: {
  description: string;
  amount: number;
  year: number;
  month: number;
  category?: string;
  notes?: string;
  isRecurring?: boolean;
}): Promise<ProjectCost> {
  return api<ProjectCost>(`/projects/${projectId}/costs`, { method: 'POST', body: JSON.stringify(data) });
}

export async function updateCost(projectId: string, costId: string, data: Partial<{
  description: string;
  amount: number;
  category: string | null;
  notes: string | null;
  isRecurring: boolean;
}>): Promise<ProjectCost> {
  return api<ProjectCost>(`/projects/${projectId}/costs/${costId}`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function removeCost(projectId: string, costId: string): Promise<void> {
  await api(`/projects/${projectId}/costs/${costId}`, { method: 'DELETE' });
}
