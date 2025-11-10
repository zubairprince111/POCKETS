export const expenseCategories = [
  'food',
  'transport',
  'internet',
  'personalCare',
  'entertainment',
  'rent',
  'others',
] as const;

export type ExpenseCategory = typeof expenseCategories[number];

export type Expense = {
  id: string;
  userId: string;
  date: Date;
  category: ExpenseCategory;
  amount: number;
  note?: string;
};

export type MonthlyInfo = {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  monthlyBudget: number;
  monthlyFixedCost: number;
  dailyLimitAmount: number;
  dailyLimitEnabled: boolean;
};

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  avatarUrl?: string;
};
