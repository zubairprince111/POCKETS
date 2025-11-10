'use client'

import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import type { Expense, MonthlyInfo, UserProfile } from '@/lib/types';
import { useEffect, useMemo, useState } from 'react';
import { subDays, format } from 'date-fns';

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [initialData, setInitialData] = useState<{
    monthlyInfo: MonthlyInfo | null;
    expenses: Expense[];
    userProfile: UserProfile | null;
  }>({
    monthlyInfo: null,
    expenses: [],
    userProfile: null,
  });

  const today = new Date();
  const monthStr = `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}`;

  const monthlyInfoQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `users/${user.uid}/monthlyInfo`),
      where('month', '==', monthStr)
    );
  }, [firestore, user, monthStr]);

  const expensesQuery = useMemoFirebase(() => {
    if (!user) return null;
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
    return query(
      collection(firestore, `users/${user.uid}/dailyExpenses`),
      where('date', '>=', startOfMonth),
      where('date', '<=', endOfMonth)
    );
  }, [firestore, user, today]);

  const { data: monthlyInfoData, isLoading: monthlyInfoLoading } = useCollection<MonthlyInfo>(monthlyInfoQuery);
  const { data: expensesData, isLoading: expensesLoading } = useCollection<Expense>(expensesQuery);
  
  useEffect(() => {
    const expensesWithDates = expensesData?.map(e => ({...e, date: (e.date as any).toDate()})) || [];

    let currentMonthlyInfo = monthlyInfoData?.[0] || null;
    
    if (!currentMonthlyInfo && user) {
        currentMonthlyInfo = {
            userId: user.uid,
            month: monthStr,
            monthlyBudget: 15000,
            monthlyFixedCost: 7000,
            dailyLimitAmount: 200,
            dailyLimitEnabled: true,
        };
    }


    setInitialData({
      monthlyInfo: currentMonthlyInfo,
      expenses: expensesWithDates,
      userProfile: user ? { uid: user.uid, email: user.email!, name: user.displayName! } : null,
    });
  }, [monthlyInfoData, expensesData, user, monthStr]);

  const dailyChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    
    return last7Days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayExpenses = initialData.expenses.filter(e => {
        // Handle both Date and Firestore Timestamp objects
        const expenseDate = e.date instanceof Timestamp ? e.date.toDate() : e.date;
        if (expenseDate && typeof expenseDate.getMonth === 'function') {
          return format(expenseDate, 'yyyy-MM-dd') === dateStr;
        }
        return false;
      });
      const total = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
      return {
        date: format(day, 'EEE'),
        fullDate: format(day, 'MMM d'),
        total: total,
      };
    });
  }, [initialData.expenses]);

  if (isUserLoading || monthlyInfoLoading || expensesLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <div>Please log in to view your dashboard.</div>
  }

  return <DashboardClient initialData={initialData as any} dailyChartData={dailyChartData} />;
}
