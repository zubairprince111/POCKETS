'use client'

import { useUser, useCollection, useMemoFirebase, addDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, serverTimestamp, Timestamp, doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import type { Loan } from '@/lib/types';
import { useMemo, useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { AddLoanDialog } from '@/components/loans/AddLoanDialog';
import { LoanCard } from '@/components/loans/LoanCard';
import { LoanPaymentDialog } from '@/components/loans/LoanPaymentDialog';

export default function LoansPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useLanguage();

  const [isAddLoanOpen, setIsAddLoanOpen] = useState(false);
  const [isPayLoanOpen, setIsPayLoanOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);

  const loansQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(
      collection(firestore, `users/${user.uid}/loans`),
      orderBy('loanDate', 'desc')
    );
  }, [firestore, user]);

  const { data: rawLoansData, isLoading: loansLoading } = useCollection<Loan>(loansQuery);

  const loans = useMemo(() => {
    if (!rawLoansData) return [];
    return rawLoansData.map(l => ({
        ...l,
        loanDate: l.loanDate instanceof Timestamp ? l.loanDate.toDate() : new Date(l.loanDate),
    }));
  }, [rawLoansData]);

  const handleAddLoan = useCallback((newLoanData: Omit<Loan, 'id' | 'userId' | 'amountPaid' | 'status'>) => {
    if (!user || !firestore) return;
    
    const loanRef = doc(collection(firestore, `users/${user.uid}/loans`));

    const loanToSave = {
      ...newLoanData,
      id: loanRef.id,
      userId: user.uid,
      amountPaid: 0,
      status: 'active' as 'active' | 'paid',
      loanDate: Timestamp.fromDate(newLoanData.loanDate),
      createdAt: serverTimestamp(),
    }
    setDocumentNonBlocking(loanRef, loanToSave);

    toast({
      title: 'Loan Added',
      description: `Loan from ${newLoanData.lenderName} has been recorded.`,
    });
    setIsAddLoanOpen(false);
  }, [user, firestore, toast]);

  const handleRecordPayment = useCallback((loan: Loan, paymentAmount: number) => {
    if (!user || !firestore) return;

    const loanRef = doc(firestore, `users/${user.uid}/loans`, loan.id);
    const newAmountPaid = loan.amountPaid + paymentAmount;
    const remaining = loan.initialAmount - newAmountPaid;

    const updatedData: Partial<Loan> = {
      amountPaid: newAmountPaid,
    }

    if (remaining <= 0) {
      updatedData.status = 'paid';
    }

    setDocumentNonBlocking(loanRef, updatedData, { merge: true });

    toast({
      title: 'Payment Recorded',
      description: `Payment of ${paymentAmount} for loan from ${loan.lenderName} recorded.`,
    });
    setIsPayLoanOpen(false);
  }, [user, firestore, toast]);

  const handleDeleteLoan = useCallback((loanId: string) => {
    if (!user || !firestore) return;
    
    const loanRef = doc(firestore, `users/${user.uid}/loans`, loanId);
    deleteDocumentNonBlocking(loanRef);

    toast({
      title: 'Loan Deleted',
      description: 'The loan has been removed from your records.',
    });
  }, [user, firestore, toast]);


  const openPaymentDialog = (loan: Loan) => {
    setSelectedLoan(loan);
    setIsPayLoanOpen(true);
  }

  const isLoading = isUserLoading || loansLoading;

  if (isLoading) {
    return <div className="flex justify-center items-center h-full"><p>Loading loans...</p></div>;
  }
  
  if (!user) {
    return <div className="flex justify-center items-center h-full"><p>Please log in to view your loans.</p></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Your Loans</h2>
        <AddLoanDialog open={isAddLoanOpen} onOpenChange={setIsAddLoanOpen} onAddLoan={handleAddLoan}>
            <Button onClick={() => setIsAddLoanOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Loan
            </Button>
        </AddLoanDialog>
      </div>
      
      {loans.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loans.map(loan => (
            <LoanCard 
              key={loan.id} 
              loan={loan}
              onRecordPayment={() => openPaymentDialog(loan)}
              onDelete={() => handleDeleteLoan(loan.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <h3 className="text-xl font-medium text-muted-foreground">No loans recorded yet.</h3>
            <p className="text-sm text-muted-foreground mt-2">Click "Add Loan" to get started.</p>
        </div>
      )}

      {selectedLoan && (
        <LoanPaymentDialog
            loan={selectedLoan}
            open={isPayLoanOpen}
            onOpenChange={setIsPayLoanOpen}
            onRecordPayment={handleRecordPayment}
        />
      )}
    </div>
  );
}
