export type SpendingCategory = {
  name: string;
  count: number;
  amount: number;
  share: number;
};

export type DiningRow = {
  type: string;
  count: number;
  amount: number;
  share: number;
};

export type NamedAmount = {
  name: string;
  amount: number;
};

export type SpendingMonth = {
  id: string;
  label: string;
  period: { start: string; end: string; days: number };
  currency: string;
  income?: {
    salary?: number;
    housing_fund_withdrawal?: number;
    reimbursement?: number;
    note?: string;
  };
  totals: {
    account_outflow: number;
    personal_burden_after_helens_aa?: number;
    deposit_view_approx?: number;
    helens_aa?: number;
    ticket_12306?: number;
    wechat_friend_inflows?: number;
  };
  context?: {
    housing?: string;
    education?: string;
    travel_note?: string;
    baseline_food_per_day?: number;
    baseline_food_month_approx?: number;
  };
  categories: SpendingCategory[];
  dining_split: DiningRow[];
  unnecessary_named?: NamedAmount[];
  unnecessary_total?: number;
  extra_beyond_baseline_food?: number;
  redundant_approx?: number;
  keep?: NamedAmount[];
  notes: string[];
  derived: {
    foodAmount: number;
    foodCategories: string[];
    entryCount: number;
    daily: number | null;
    salaryShare: number | null;
    partialPeriod: boolean;
  };
};
