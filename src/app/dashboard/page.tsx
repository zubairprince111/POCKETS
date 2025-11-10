'use client'

import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, query, where, Timestamp, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import type { Expense, MonthlyInfo } from '@/lib/types';
import { useMemo, useState, useEffect } from 'react';
import { subDays, format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthlyInfo, setMonthlyInfo] = useState<MonthlyInfo | null>(null);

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
    if (expensesData) {
      const expensesWithDates = expensesData.map(e => ({...e, date: (e.date as any).toDate()}));
      setExpenses(expensesWithDates);
    }
  }, [expensesData]);

  useEffect(() => {
    if (monthlyInfoData) {
      if (monthlyInfoData.length > 0) {
        setMonthlyInfo(monthlyInfoData[0]);
      } else if (user) {
        setMonthlyInfo({
            userId: user.uid,
            month: monthStr,
            monthlyBudget: 15000,
            monthlyFixedCost: 7000,
            dailyLimitAmount: 200,
            dailyLimitEnabled: true,
        });
      }
    }
  }, [monthlyInfoData, user, monthStr]);


  const dailyChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    return last7Days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayExpenses = expenses.filter(e => format(e.date, 'yyyy-MM-dd') === dateStr);
      const total = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
      return {
        date: format(day, 'EEE'),
        fullDate: format(day, 'MMM d'),
        total: total,
      };
    });
  }, [expenses]);
  
  const handleAddExpense = (newExpenseData: Omit<Expense, 'id' | 'userId'>) => {
    if (!user) return;
    const expenseWithTimestamp = {
      ...newExpenseData,
      userId: user.uid,
      date: Timestamp.fromDate(newExpenseData.date),
      createdAt: serverTimestamp(),
    }
    const expensesColRef = collection(firestore, `users/${user.uid}/dailyExpenses`);
    addDocumentNonBlocking(expensesColRef, expenseWithTimestamp);
    
    // Optimistic update
    const newExpense: Expense = {
      ...newExpenseData,
      id: `optimistic-${Date.now()}`,
      userId: user.uid,
    };
    setExpenses(prev => [...prev, newExpense]);

    toast({
      title: t('expenseAdded'),
      description: t('expenseAddedDesc'),
    });
  };

  const isLoading = isUserLoading || monthlyInfoLoading || expensesLoading;

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <div>Please log in to view your dashboard.</div>
  }
  
  if (!monthlyInfo) {
    return <div>Loading dashboard...</div>
  }

  return (
    <DashboardClient 
      monthlyInfo={monthlyInfo}
      expenses={expenses}
      dailyChartData={dailyChartData}
      onAddExpense={handleAddExpense}
    />
  );
}
