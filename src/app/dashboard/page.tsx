'use client'

import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, query, where, Timestamp, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import type { Expense, MonthlyInfo } from '@/lib/types';
import { useMemo, useState, useEffect } from 'react';
import { subDays, format, startOfMonth, endOfMonth } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [currentDate] = useState(new Date());
  const monthStr = format(currentDate, 'yyyy-MM');

  const monthlyInfoQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `users/${user.uid}/monthlyInfo`),
      where('month', '==', monthStr)
    );
  }, [firestore, user, monthStr]);

  const expensesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `users/${user.uid}/dailyExpenses`),
      where('date', '>=', startOfMonth(currentDate)),
      where('date', '<=', endOfMonth(currentDate))
    );
  }, [firestore, user, currentDate]);

  const { data: monthlyInfoData, isLoading: monthlyInfoLoading } = useCollection<MonthlyInfo>(monthlyInfoQuery);
  const { data: rawExpensesData, isLoading: expensesLoading } = useCollection<Expense>(expensesQuery);
  
  const expenses = useMemo(() => {
    if (!rawExpensesData) return [];
    // Convert Firestore Timestamps to JS Date objects
    return rawExpensesData.map(e => ({
        ...e,
        date: (e.date as any).toDate ? (e.date as any).toDate() : e.date,
    }));
  }, [rawExpensesData]);

  const monthlyInfo = useMemo(() => {
    if (monthlyInfoData && monthlyInfoData.length > 0) {
      return monthlyInfoData[0];
    }
    if (user && !monthlyInfoLoading) {
      // Create a default object if none exists, only after loading is complete.
      return {
          userId: user.uid,
          month: monthStr,
          monthlyBudget: 15000,
          monthlyFixedCost: 7000,
          dailyLimitAmount: 200,
          dailyLimitEnabled: true,
      };
    }
    return null;
  }, [monthlyInfoData, user, monthStr, monthlyInfoLoading]);


  const dailyChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(currentDate, i)).reverse();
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
  }, [expenses, currentDate]);
  
  const [optimisticExpenses, setOptimisticExpenses] = useState<Expense[]>([]);

  const allExpenses = useMemo(() => [...expenses, ...optimisticExpenses], [expenses, optimisticExpenses]);

  const handleAddExpense = (newExpenseData: Omit<Expense, 'id' | 'userId'>) => {
    if (!user || !firestore) return;
    
    const expenseToSave = {
      ...newExpenseData,
      userId: user.uid,
      date: Timestamp.fromDate(newExpenseData.date),
      createdAt: serverTimestamp(),
    }
    const expensesColRef = collection(firestore, `users/${user.uid}/dailyExpenses`);
    addDocumentNonBlocking(expensesColRef, expenseToSave);
    
    const optimisticExpense: Expense = {
      ...newExpenseData,
      id: `optimistic-${Date.now()}`,
      userId: user.uid,
    };
    setOptimisticExpenses(prev => [...prev, optimisticExpense]);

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
      expenses={allExpenses}
      dailyChartData={dailyChartData}
      onAddExpense={handleAddExpense}
    />
  );
}
