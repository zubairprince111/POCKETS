import { DashboardClient } from '@/components/dashboard/DashboardClient';
import type { Expense, MonthlyInfo } from '@/lib/types';

// In a real application, this data would be fetched from Firestore
// based on the authenticated user's ID and the current month.
const getDashboardData = async (): Promise<{
  monthlyInfo: MonthlyInfo;
  expenses: Expense[];
}> => {
  const today = new Date();
  const monthStr = `${today.getFullYear()}-${(today.getMonth() + 1)
    .toString()
    .padStart(2, '0')}`;

  const monthlyInfo: MonthlyInfo = {
    userId: 'mock-user-id',
    month: monthStr,
    monthlyBudget: 15000,
    monthlyFixedCost: 7000,
    dailyLimitAmount: 200,
    dailyLimitEnabled: true,
  };

  const expenses: Expense[] = [
    { id: '1', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 4)), category: 'food', amount: 250 },
    { id: '2', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 4)), category: 'transport', amount: 60 },
    { id: '3', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 3)), category: 'entertainment', amount: 500 },
    { id: '4', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 2)), category: 'food', amount: 180 },
    { id: '5', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 2)), category: 'internet', amount: 100 },
    { id: '6', userId: 'mock-user-id', date: new Date(new Date().setDate(today.getDate() - 1)), category: 'food', amount: 220 },
    { id: '7', userId: 'mock-user-id', date: today, category: 'transport', amount: 40 },
    { id: '8', userId: 'mock-user-id', date: today, category: 'personalCare', amount: 150 },
  ];

  return { monthlyInfo, expenses };
};

export default async function DashboardPage() {
  const data = await getDashboardData();
  return <DashboardClient initialData={data} />;
}
