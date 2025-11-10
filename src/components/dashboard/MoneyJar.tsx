'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/hooks/useLanguage';

function JarIcon({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 140 180"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {/* Jar opening */}
            <path d="M40 2H100" />
            <path d="M30 2V12C30 17.5228 34.4772 22 40 22H100C105.523 22 110 17.5228 110 12V2" />
            
            {/* Jar body */}
            <path d="M30 22C30 22 20 32 20 80V168C20 173.523 24.4772 178 30 178H110C115.523 178 120 173.523 120 168V80C120 32 110 22 110 22" />
        </svg>
    );
}


interface MoneyJarProps {
  totalBudget: number;
  totalSpent: number;
}

export function MoneyJar({ totalBudget, totalSpent }: MoneyJarProps) {
    const { t } = useLanguage();

    const { remainingPercentage, statusColor, remainingAmount } = useMemo(() => {
        if (totalBudget <= 0) {
            return { remainingPercentage: 0, statusColor: 'bg-red-500', remainingAmount: 0 };
        }

        const spent = Math.max(0, totalSpent);
        const remaining = totalBudget - spent;
        const percentage = Math.max(0, (remaining / totalBudget) * 100);

        let color = 'bg-green-500';
        if (percentage <= 50) color = 'bg-yellow-500';
        if (percentage <= 20) color = 'bg-red-500';

        return {
            remainingPercentage: percentage,
            statusColor: color,
            remainingAmount: remaining
        };
    }, [totalBudget, totalSpent]);

    const jarHeight = 156; // Corresponds to the jar body height inside the SVG viewbox (178 - 22)
    const waterHeight = (remainingPercentage / 100) * jarHeight;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Money Jar</CardTitle>
                <CardDescription>A visual representation of your remaining budget.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-4 h-64">
                <div className="relative">
                    <JarIcon className="w-28 h-auto text-foreground/50" />
                    <div 
                        className="absolute bottom-[2px] left-[2px] right-[2px] overflow-hidden rounded-b-[10px]"
                        style={{ height: `${jarHeight}px` }}
                    >
                        <div
                            className={cn('absolute bottom-0 w-full transition-all duration-700 ease-in-out', statusColor)}
                            style={{ height: `${waterHeight}px` }}
                        >
                            {/* Optional wave animation */}
                            <div className="absolute -bottom-1 w-[200%] h-4 bg-white/20 opacity-50 rounded-[50%] animate-pulse"/>
                        </div>
                    </div>
                </div>
                <div className="text-center">
                    <p className="text-sm text-muted-foreground">{t('remainingBalance')}</p>
                    <p className="text-2xl font-bold font-headline">{formatCurrency(remainingAmount)}</p>
                </div>
            </CardContent>
        </Card>
    );
}
