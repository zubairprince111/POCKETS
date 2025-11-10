'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/hooks/useLanguage';
import { QUICK_ADD_EXPENSES, CATEGORIES } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import type { Expense, ExpenseCategory } from '@/lib/types';
import { Plus } from 'lucide-react';

interface QuickAddExpenseProps {
  onAddExpense: (expense: Omit<Expense, 'id' | 'userId'>) => void;
}

export function QuickAddExpense({ onAddExpense }: QuickAddExpenseProps) {
  const { t } = useLanguage();

  const handleQuickAdd = (category: ExpenseCategory, amount: number) => {
    onAddExpense({
      amount,
      category,
      date: new Date(),
      note: 'Quick Add',
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Add Expense</CardTitle>
        <CardDescription>
          Tap to quickly add a common expense for today.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {QUICK_ADD_EXPENSES.map((item, index) => {
          const categoryInfo = CATEGORIES.find(c => c.value === item.category);
          const Icon = categoryInfo?.icon;
          const label = t(categoryInfo?.labelKey || item.category);

          return (
            <Button
              key={index}
              variant="outline"
              className="flex-grow"
              onClick={() => handleQuickAdd(item.category, item.amount)}
            >
              {Icon && <Icon className="mr-2 h-4 w-4" />}
              <span className="mr-1">{label}:</span>
              <span className="font-semibold">{formatCurrency(item.amount)}</span>
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}
