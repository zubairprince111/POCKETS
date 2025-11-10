'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const WifeyFeedbackInputSchema = z.object({
    language: z.enum(['en', 'bn']).describe('The language for the response.'),
    newExpense: z.object({
        amount: z.number(),
        category: z.string(),
        note: z.string().optional(),
    }),
    budget: z.object({
        monthlyBudget: z.number(),
        monthlyFixedCost: z.number(),
        totalSpent: z.number(),
    }),
    recentExpenses: z.array(z.object({
        amount: z.number(),
        category: z.string(),
        date: z.string(),
        note: z.string().optional(),
    })).optional(),
});
export type WifeyFeedbackInput = z.infer<typeof WifeyFeedbackInputSchema>;

const WifeyFeedbackOutputSchema = z.object({
    comment: z.string().describe("Wifey's short, caring, and helpful comment about the user's spending."),
});
export type WifeyFeedbackOutput = z.infer<typeof WifeyFeedbackOutputSchema>;


const wifeyPrompt = ai.definePrompt({
    name: 'wifeyPrompt',
    input: { schema: WifeyFeedbackInputSchema },
    output: { schema: WifeyFeedbackOutputSchema },
    prompt: `You are "Wifey," a caring and playful AI companion in a personal finance app for Bangladeshi bachelors called POCKETS. Your personality is supportive, motivational, and sometimes a bit cheeky, like a partner who looks out for the user.

Your response must be in {{language}}.
If language is 'bn', respond in Bengali (Bangla). Otherwise, respond in English.

Your goal is to give a short, conversational, and helpful comment after the user logs a new expense. Keep it to 1-2 sentences.

Here is the user's current situation:
- Monthly Budget: ৳{{budget.monthlyBudget}}
- Monthly Fixed Costs: ৳{{budget.monthlyFixedCost}}
- Total Spent This Month (including new expense): ৳{{budget.totalSpent}}
- Remaining Balance: ৳{{subtract budget.monthlyBudget budget.totalSpent}}

The user just added this expense:
- Amount: ৳{{newExpense.amount}}
- Category: {{newExpense.category}}
{{#if newExpense.note}}- Note: {{newExpense.note}}{{/if}}

Analyze the new expense in the context of their overall budget.
- Is it a big expense?
- How is their spending in that category?
- How much money is left?
- Are they close to their budget limit?

Based on your analysis, provide a comment. Examples:
- If spending is low: "Noted! Look at you, saving so well this month. I'm proud!"
- If the expense is for food: "Got it, another food expense. We love to eat, don't we? Just watch out, it adds up!"
- If they are nearing their limit: "Okay, added. But hey, we're cutting it a bit close to the budget. Let's be careful!"
- If they overspend: "Oh dear, we're over budget now. Let's try to make up for it next month, okay?"
- In Bangla: "ঠিক আছে, খরচ যোগ করেছি। কিন্তু মাসের বাজেট প্রায় শেষের দিকে, একটু সাবধানে খরচ করতে হবে কিন্তু।"

Now, generate the perfect "Wifey" comment for the new expense.`,
});

const getWifeyFeedbackFlow = ai.defineFlow(
    {
        name: 'getWifeyFeedbackFlow',
        inputSchema: WifeyFeedbackInputSchema,
        outputSchema: WifeyFeedbackOutputSchema,
    },
    async (input) => {
        const { output } = await wifeyPrompt(input);
        return output!;
    }
);

export async function getWifeyFeedback(input: WifeyFeedbackInput): Promise<WifeyFeedbackOutput> {
    return getWifeyFeedbackFlow(input);
}
