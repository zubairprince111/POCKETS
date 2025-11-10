'use client'

import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { useUser, useCollection, useMemoFirebase, addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase';
import { collection, query, where, Timestamp, serverTimestamp, doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import type { Expense, MonthlyInfo } from '@/lib/types';
import { useMemo, useState, useCallback } from 'react';
import { subDays, format, startOfMonth, endOfMonth } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';
import { BudgetSetup } from '@/components/dashboard/BudgetSetup';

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
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    return query(
        collection(firestore, `users/${user.uid}/dailyExpenses`),
        where('date', '>=', start),
        where('date', '<=', end)
    );
  }, [firestore, user, currentDate]);

  const { data: monthlyInfoData, isLoading: monthlyInfoLoading, error: monthlyInfoError } = useCollection<MonthlyInfo>(monthlyInfoQuery);
  const { data: rawExpensesData, isLoading: expensesLoading, error: expensesError } = useCollection<Expense>(expensesQuery);
  
  const expenses = useMemo(() => {
    if (!rawExpensesData) return [];
    return rawExpensesData.map(e => ({
        ...e,
        date: e.date && (e.date as any).toDate ? (e.date as any).toDate() : new Date(),
    }));
  }, [rawExpensesData]);

  const monthlyInfo = useMemo(() => {
    if (monthlyInfoData && monthlyInfoData.length > 0) {
      return monthlyInfoData[0];
    }
    return null;
  }, [monthlyInfoData]);

  const dailyChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(currentDate, i)).reverse();
    return last7Days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayExpenses = expenses.filter(e => e.date && format(e.date, 'yyyy-MM-dd') === dateStr);
      const total = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
      return {
        date: format(day, 'EEE'),
        fullDate: format(day, 'MMM d'),
        total: total,
      };
    });
  }, [expenses, currentDate]);
  
  const [optimisticExpenses, setOptimisticExpenses] = useState<Expense[]>([]);

  const allExpenses = useMemo(() => {
      const combined = [...expenses, ...optimisticExpenses];
      return combined.sort((a,b) => b.date.getTime() - a.date.getTime());
  }, [expenses, optimisticExpenses]);


  const handleAddExpense = useCallback((newExpenseData: Omit<Expense, 'id' | 'userId'>) => {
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
  }, [user, firestore, t, toast]);

  const handleBudgetSetup = useCallback((budgetData: { monthlyBudget: number, monthlyFixedCost: number }) => {
    if (!user || !firestore) return;

    const monthlyInfoRef = doc(collection(firestore, `users/${user.uid}/monthlyInfo`));

    const newMonthlyInfo: Omit<MonthlyInfo, 'userId'> & {userId: string} = {
        id: monthlyInfoRef.id,
        userId: user.uid,
        month: monthStr,
        monthlyBudget: budgetData.monthlyBudget,
        monthlyFixedCost: budgetData.monthlyFixedCost,
        dailyLimitAmount: 0,
        dailyLimitEnabled: false,
    }

    setDocumentNonBlocking(monthlyInfoRef, newMonthlyInfo, {merge: false});
    
    toast({
      title: t('budgetUpdated'),
      description: t('budgetUpdatedDesc'),
    });
  }, [user, firestore, monthStr, t, toast]);


  const isLoading = isUserLoading || monthlyInfoLoading || expensesLoading;

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <div>Please log in to view your dashboard.</div>
  }
  
  if (!monthlyInfo) {
    return <BudgetSetup onBudgetSetup={handleBudgetSetup} />;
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
