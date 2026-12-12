export interface MonthRange {
  yearStart: number;
  monthStart: number;
  yearEnd: number;
  monthEnd: number;
}

export interface FinancialOverviewConsultantCost {
  userId: string;
  userName: string;
  hours: number;
  amount: number;
}

export interface FinancialOverviewConsultantHours {
  userId: string;
  userName: string;
  hours: number;
  hasNoTimesheet: boolean;
}

export interface FinancialOverviewOperationalCost {
  id: string;
  description: string;
  amount: number;
  category: string | null;
  notes: string | null;
  isRecurring: boolean;
  recurringId: string | null;
}

export interface FinancialOverviewWithdrawalEntry {
  id: string;
  description: string;
  amount: number;
}

export interface FinancialOverviewMonth {
  year: number;
  month: number;
  revenue: { installments: number; hourly: number; expenses: number; total: number };
  costs: {
    consultants: FinancialOverviewConsultantCost[];
    consultantsTotal: number;
    expenseReimbursements: number;
    operational: FinancialOverviewOperationalCost[];
    operationalTotal: number;
    total: number;
  };
  hours: {
    consultants: FinancialOverviewConsultantHours[];
    totalHours: number;
    budgetHours: number | null;
    utilizationPercent: number;
  };
  withdrawals: FinancialOverviewWithdrawalEntry[];
  withdrawalsTotal: number;
  margin: number;
  marginPercent: number;
  cumulativeBalance: number;
  pendingInstallments: boolean;
}

export interface FinancialOverviewResponse {
  project: {
    id: string;
    name: string;
    billingType: 'hourly' | 'fixed_price';
    fixedPriceTotal: number | null;
    budgetHours: number | null;
    budgetType: 'monthly' | 'total';
  };
  summary: {
    totalRevenue: number;
    totalCost: number;
    grossMargin: number;
    marginPercent: number;
    totalWithdrawals: number;
    balance: number;
  };
  months: FinancialOverviewMonth[];
}

export interface ProjectCost {
  id: string;
  projectId: string;
  description: string;
  amount: string;
  year: number;
  month: number;
  category: string | null;
  notes: string | null;
  isRecurring: boolean;
  recurringId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectWithdrawal {
  id: string;
  projectId: string;
  description: string;
  amount: string;
  year: number;
  month: number;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
