'use client';

import { Bar, BarChart, XAxis, YAxis, Tooltip } from 'recharts';
import {
  ChartContainer,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { Expense } from '@/lib/types';
import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { formatCurrency } from '@/lib/utils';

interface DailyExpensesChartProps {
  expenses: Expense[];
}

export function DailyExpensesChart({ expenses }: DailyExpensesChartProps) {
  const { t } = useLanguage();

  const chartData = useMemo(() => {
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dailyExpenses')}</CardTitle>
        <CardDescription>Spending over the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={{}} className="h-64 w-full">
          <BarChart data={chartData} accessibilityLayer>
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => formatCurrency(value as number).replace('৳', '')}
              />
            <Tooltip
              cursor={false}
              content={<ChartTooltipContent
                formatter={(value, name, item) => (
                    <div>
                        <p className="font-bold">{item.payload.fullDate}</p>
                        <p>{t('dailyExpenses')}: {formatCurrency(value as number)}</p>
                    </div>
                )}
                indicator="dot" 
              />}
            />
            <Bar dataKey="total" fill="var(--color-primary)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
