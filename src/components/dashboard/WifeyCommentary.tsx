'use client';

import { Bot } from "lucide-react";
import { Skeleton } from "../ui/skeleton";

interface WifeyCommentaryProps {
    comment: string | null;
    isLoading: boolean;
}

export function WifeyCommentary({ comment, isLoading }: WifeyCommentaryProps) {
    if (isLoading) {
        return (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-primary/10 border border-primary/20">
                <Bot className="h-6 w-6 text-primary flex-shrink-0" />
                <Skeleton className="h-4 w-3/4" />
            </div>
        )
    }

    if (!comment) {
        return null;
    }

    return (
        <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/10 border border-primary/20 transition-all duration-300 ease-in-out animate-in fade-in">
            <Bot className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
            <p className="text-primary-foreground leading-relaxed font-medium">
                {comment}
            </p>
        </div>
    );
}
