'use client';

import { Bar, BarChart, XAxis, YAxis, Tooltip } from 'recharts';
import {
  ChartContainer,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { formatCurrency } from '@/lib/utils';
import { useMemo } from 'react';

interface DailyExpenseData {
    date: string;
    fullDate: string;
    total: number;
}

interface DailyExpensesChartProps {
  data: DailyExpenseData[];
}

export function DailyExpensesChart({ data }: DailyExpensesChartProps) {
  const { t } = useLanguage();

  const chartData = useMemo(() => data, [data]);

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
