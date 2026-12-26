import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FinanceService, FinanceTransaction, FinanceSummary, TransactionType, PaymentMode } from '../../services/finance.service';
import { ProgramService, Program } from '../../services/program.service';
import { AuthService } from '../../services/auth';

@Component({
    selector: 'app-finance',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './finance.component.html',
    styleUrl: './finance.component.css'
})
export class FinanceComponent implements OnInit {
    private fb = inject(FormBuilder);
    private financeService = inject(FinanceService);
    private programService = inject(ProgramService);
    private authService = inject(AuthService);
    private router = inject(Router);

    transactions: FinanceTransaction[] = [];
    activePrograms: Program[] = [];
    categories: any[] = []; // Categories for selected program
    summary: FinanceSummary = { cash: 0, upi: 0, bank: 0, total: 0 };

    isAddMode = false;
    loading = false;
    errorMessage = '';
    successMessage = '';

    transactionTypes = Object.values(TransactionType);
    paymentModes = Object.values(PaymentMode);

    financeForm = this.fb.group({
        programId: ['', [Validators.required]],
        categoryId: ['', [Validators.required]], // New category field
        transactionDate: [new Date().toISOString().split('T')[0], [Validators.required]],
        transactionType: [TransactionType.INCOME, [Validators.required]],
        paymentMode: [PaymentMode.CASH, [Validators.required]],
        amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
        collectedFrom: [''],
        paidTo: [''],
        purpose: [''],
        remarks: ['']
    });

    ngOnInit() {
        this.refreshData();
        this.loadActivePrograms();
        this.setupDynamicValidators();
        this.setupProgramChangeListener();
    }

    setupDynamicValidators() {
        this.financeForm.get('transactionType')?.valueChanges.subscribe(type => {
            const collectedFrom = this.financeForm.get('collectedFrom');
            const paidTo = this.financeForm.get('paidTo');

            if (type === TransactionType.INCOME) {
                collectedFrom?.setValidators([Validators.required]);
                paidTo?.clearValidators();
                paidTo?.setValue('');
            } else {
                paidTo?.setValidators([Validators.required]);
                collectedFrom?.clearValidators();
                collectedFrom?.setValue('');
            }
            collectedFrom?.updateValueAndValidity();
            paidTo?.updateValueAndValidity();
        });

        // Trigger once for initial state (INCOME)
        this.financeForm.get('transactionType')?.updateValueAndValidity({ emitEvent: true });
    }

    setupProgramChangeListener() {
        this.financeForm.get('programId')?.valueChanges.subscribe(programId => {
            // Clear category when program changes
            this.financeForm.get('categoryId')?.setValue('');
            this.categories = [];

            if (programId) {
                this.loadCategories(Number(programId));
            }
        });
    }

    loadCategories(programId: number) {
        this.financeService.getCategoriesByProgram(programId).subscribe({
            next: (data) => {
                this.categories = data.filter(cat => cat.active); // Only show active categories
            },
            error: () => {
                this.errorMessage = 'Failed to load categories';
                this.categories = [];
            }
        });
    }

    refreshData() {
        this.loadTransactions();
        this.loadSummary();
    }

    loadTransactions() {
        this.financeService.getRecentTransactions().subscribe({
            next: (data) => this.transactions = data,
            error: () => this.errorMessage = 'Failed to load transactions'
        });
    }

    loadSummary() {
        this.financeService.getSummary().subscribe({
            next: (data) => this.summary = data,
            error: () => console.error('Failed to load summary')
        });
    }

    loadActivePrograms() {
        this.programService.getActivePrograms().subscribe({
            next: (data) => this.activePrograms = data,
            error: () => console.error('Failed to load active programs')
        });
    }

    toggleAddMode() {
        this.isAddMode = !this.isAddMode;
        if (!this.isAddMode) {
            this.financeForm.reset({
                transactionDate: new Date().toISOString().split('T')[0],
                transactionType: TransactionType.INCOME,
                paymentMode: PaymentMode.CASH,
                collectedFrom: '',
                paidTo: ''
            });
            // Re-trigger the INCOME validator state after reset
            this.financeForm.get('transactionType')?.patchValue(TransactionType.INCOME);
            // Clear categories
            this.categories = [];
        }
        this.errorMessage = '';
        this.successMessage = '';
    }

    onSubmit() {
        if (this.financeForm.invalid) {
            this.financeForm.markAllAsTouched();
            this.errorMessage = 'Please fill all mandatory fields';
            return;
        }

        this.loading = true;
        const formValue = this.financeForm.getRawValue();

        const payload = {
            transactionDate: formValue.transactionDate,
            transactionType: formValue.transactionType,
            paymentMode: formValue.paymentMode,
            amount: formValue.amount,
            collectedFrom: formValue.collectedFrom,
            paidTo: formValue.paidTo,
            purpose: formValue.purpose,
            remarks: formValue.remarks,
            program: { id: formValue.programId },
            category: { id: formValue.categoryId } // Add category object
        };

        this.financeService.createTransaction(payload).subscribe({
            next: () => {
                this.successMessage = 'Transaction recorded successfully';
                this.loading = false;
                this.refreshData();
                setTimeout(() => this.toggleAddMode(), 1500);
            },
            error: () => {
                this.errorMessage = 'Failed to record transaction';
                this.loading = false;
            }
        });
    }

    logout() {
        this.authService.logout();
        this.router.navigate(['/login']);
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.financeForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }
}
