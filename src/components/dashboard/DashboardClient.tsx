'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Expense, MonthlyInfo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { StatCard } from './StatCard';
import { DailyExpensesChart } from './DailyExpensesChart';
import { CategorySpendPieChart } from './CategorySpendPieChart';
import { AddExpenseDialog } from './AddExpenseDialog';
import { useLanguage } from '@/hooks/useLanguage';
import { formatCurrency } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import { CATEGORIES } from '@/lib/constants';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { subDays, format } from 'date-fns';

interface DashboardClientProps {
  initialData: {
    monthlyInfo: MonthlyInfo;
    expenses: Expense[];
  };
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const [monthlyInfo, setMonthlyInfo] = useState(initialData.monthlyInfo);
  const [expenses, setExpenses] = useState(initialData.expenses);
  const { t } = useLanguage();
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    setMonthlyInfo(initialData.monthlyInfo);
    setExpenses(initialData.expenses);
  }, [initialData]);

  const totalDailyExpenses = useMemo(() => 
    expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [expenses]
  );
  
  const totalSpent = totalDailyExpenses + (monthlyInfo?.monthlyFixedCost || 0);
  const remainingBalance = (monthlyInfo?.monthlyBudget || 0) - totalSpent;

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
      id: (Math.random() * 1000).toString(), // temporary id
      userId: user.uid,
    };
    setExpenses(prev => [...prev, newExpense]);

    toast({
      title: t('expenseAdded'),
      description: t('expenseAddedDesc'),
    });
  };
  
  const generateReport = () => {
    if (!monthlyInfo) return;
    const doc = new jsPDF();
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Monthly Expense Report', 105, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Month: ${monthlyInfo.month}`, 14, 30);
    
    doc.setFont('helvetica', 'bold');
    doc.text(`Monthly Budget: ${formatCurrency(monthlyInfo.monthlyBudget)}`, 14, 40);
    doc.text(`Total Spent: ${formatCurrency(totalSpent)}`, 14, 47);
    doc.setTextColor(34, 139, 34); // green
    doc.text(`Remaining Balance: ${formatCurrency(remainingBalance)}`, 14, 54);
    doc.setTextColor(0, 0, 0);

    doc.setFont('helvetica', 'bold');
    doc.text('Expense Breakdown:', 14, 70);
    let y = 77;
    doc.setFont('helvetica', 'normal');
    doc.text(`- Monthly Fixed Costs: ${formatCurrency(monthlyInfo.monthlyFixedCost)}`, 18, y);
    y += 7;
    doc.text(`- Total Daily Expenses: ${formatCurrency(totalDailyExpenses)}`, 18, y);
    y += 10;
    
    doc.setFont('helvetica', 'bold');
    doc.text('Category-wise Spending:', 14, y);
    y += 7;

    const categoryTotals = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    doc.setFont('helvetica', 'normal');
    Object.entries(categoryTotals).forEach(([cat, amount]) => {
      const categoryLabel = t(CATEGORIES.find(c => c.value === cat)?.labelKey || cat);
      doc.text(`- ${categoryLabel}: ${formatCurrency(amount)}`, 18, y);
      y += 7;
    });

    doc.save(`Pockets-Report-${monthlyInfo.month}.pdf`);

    toast({
        title: t('reportGenerated'),
        description: t('reportGeneratedDesc'),
    });
  }

  const dailyChartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    
    return last7Days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayExpenses = expenses.filter(e => {
        // Ensure date is a valid Date object before formatting
        if (e.date && typeof e.date.getMonth === 'function') {
          return format(e.date, 'yyyy-MM-dd') === dateStr;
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
  }, [expenses]);
  
  if (!monthlyInfo) {
      return <p>Loading dashboard...</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
            <AddExpenseDialog onAddExpense={handleAddExpense} />
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={generateReport}>
                <Download className="mr-2 h-4 w-4" />
                {t('downloadReport')}
            </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard title={t('monthlyBudget')} value={formatCurrency(monthlyInfo.monthlyBudget)} />
        <StatCard title={t('spentThisMonth')} value={formatCurrency(totalSpent)} />
        <StatCard title={t('remainingBalance')} value={formatCurrency(remainingBalance)} variant={remainingBalance < 0 ? 'destructive' : 'default'} />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <DailyExpensesChart data={dailyChartData} />
        </div>
        <div className="lg:col-span-2">
          <CategorySpendPieChart expenses={expenses} />
        </div>
      </div>
    </div>
  );
}
