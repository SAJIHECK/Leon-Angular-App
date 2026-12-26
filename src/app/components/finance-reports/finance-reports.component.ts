import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FinanceService, FinanceTransaction, FinanceSummary } from '../../services/finance.service';
import { ProgramService, Program } from '../../services/program.service';
import html2canvas from 'html2canvas';

@Component({
    selector: 'app-finance-reports',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './finance-reports.component.html',
    styleUrl: './finance-reports.component.css'
})
export class FinanceReportsComponent implements OnInit {
    private fb = inject(FormBuilder);
    private financeService = inject(FinanceService);
    private programService = inject(ProgramService);

    activePrograms: Program[] = [];
    categories: any[] = [];
    transactions: FinanceTransaction[] = [];
    summary: FinanceSummary = { cash: 0, upi: 0, bank: 0, total: 0 };

    loading = false;
    showResults = false;

    filterForm = this.fb.group({
        programId: [''],
        categoryId: ['']
    });

    ngOnInit() {
        this.loadActivePrograms();
        this.setupProgramChangeListener();
        // Load all transactions initially? Or wait for search? 
        // User request implies "view report" button triggers it.
        // Initially maybe show all? Or just empty? 
        // "Dashboard (recent 5)" is in Finance Home.
        // "GET /finance/transactions" (all) is for no params.

        // Let's load all initially to show something useful
        this.loadAllData();
    }

    loadActivePrograms() {
        this.programService.getActivePrograms().subscribe({
            next: (data) => this.activePrograms = data
        });
    }

    setupProgramChangeListener() {
        this.filterForm.get('programId')?.valueChanges.subscribe(programId => {
            this.filterForm.get('categoryId')?.setValue('');
            this.categories = [];

            if (programId) {
                this.loadCategories(Number(programId));
            }
        });
    }

    loadCategories(programId: number) {
        this.financeService.getCategoriesByProgram(programId).subscribe({
            next: (data) => {
                this.categories = data.filter(cat => cat.active);
            }
        });
    }

    viewReport() {
        this.loadFilteredData();
    }

    loadAllData() {
        this.loading = true;
        this.showResults = true;

        // Get global summary
        this.financeService.getSummary().subscribe({
            next: (data) => this.summary = data
        });

        // Get all transactions
        this.financeService.getTransactions().subscribe({
            next: (data) => {
                this.transactions = data;
                this.calculateTotals();
                this.loading = false;
            },
            error: () => this.loading = false
        });
    }

    loadFilteredData() {
        const programId = this.filterForm.get('programId')?.value;
        const categoryId = this.filterForm.get('categoryId')?.value;

        this.loading = true;
        this.showResults = true;

        const pId = programId ? Number(programId) : undefined;
        const cId = categoryId ? Number(categoryId) : undefined;

        // 1. Fetch Summary Balance
        let balanceObs;
        if (pId && cId) {
            balanceObs = this.financeService.getBalanceByCategory(pId, cId);
        } else if (pId) {
            balanceObs = this.financeService.getBalanceByProgram(pId);
        } else {
            balanceObs = this.financeService.getSummary(); // Fallback to global if no filters
        }

        balanceObs.subscribe({
            next: (data) => this.summary = data,
            error: () => console.error('Failed to load balance')
        });

        // 2. Fetch Transactions
        this.financeService.getTransactions(pId, cId).subscribe({
            next: (data) => {
                this.transactions = data;
                this.calculateTotals();
                this.loading = false;
            },
            error: () => {
                console.error('Failed to load transactions');
                this.loading = false;
                this.transactions = [];
                this.calculateTotals();
            }
        });
    }

    deleteTransaction(id: number) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.financeService.deleteTransaction(id).subscribe({
                next: () => {
                    // Remove from list immediately or reload
                    this.transactions = this.transactions.filter(t => t.id !== id);
                    this.calculateTotals();
                    // Also refresh summary to reflect balance change
                    this.viewReport();
                },
                error: () => alert('Failed to delete transaction')
            });
        }
    }

    downloadPdf() {
        const programId = this.filterForm.get('programId')?.value;
        const categoryId = this.filterForm.get('categoryId')?.value;

        const pId = programId ? Number(programId) : undefined;
        const cId = categoryId ? Number(categoryId) : undefined;

        this.loading = true;
        this.financeService.downloadReportPdf(pId, cId).subscribe({
            next: (blob) => {
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `Finance_Report_${new Date().getTime()}.pdf`;
                link.click();
                window.URL.revokeObjectURL(url);
                this.loading = false;
            },
            error: () => {
                alert('Failed to download PDF report');
                this.loading = false;
            }
        });
    }

    totalIncome = 0;
    totalExpense = 0;

    calculateTotals() {
        this.totalIncome = this.transactions
            .filter(t => t.transactionType === 'INCOME')
            .reduce((sum, t) => sum + t.amount, 0);

        this.totalExpense = this.transactions
            .filter(t => t.transactionType === 'EXPENSE')
            .reduce((sum, t) => sum + t.amount, 0);
    }

    // ─── RECEIPT DOWNLOAD (PNG IMAGE) ─────────────────────
    downloadReceipt(tx: FinanceTransaction) {
        const setVal = (id: string, val: string) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setVal('lr-receipt-id', String(tx.id ?? ''));
        setVal('lr-name', tx.collectedFrom ?? '');
        setVal('lr-date', tx.transactionDate ?? '');
        setVal('lr-amount-digits', `₹ ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(tx.amount)}`);
        setVal('lr-amount-words', this.amountToWords(tx.amount));
        setVal('lr-purpose', tx.category?.categoryName ?? '');
        setVal('lr-payment', tx.paymentMode ?? '');

        const receiptEl = document.getElementById('leon-receipt-print');
        if (!receiptEl) return;

        // html2canvas REQUIRES the element to be fully visible in the viewport.
        // Show as a full-screen overlay, capture, then immediately hide.
        receiptEl.style.display = 'flex';
        receiptEl.style.position = 'fixed';
        receiptEl.style.inset = '0';
        receiptEl.style.zIndex = '99999';
        receiptEl.style.justifyContent = 'center';
        receiptEl.style.alignItems = 'center';
        receiptEl.style.backgroundColor = 'rgba(0,0,0,0.75)';
        receiptEl.style.visibility = 'visible';
        receiptEl.style.opacity = '1';

        const card = receiptEl.querySelector('.lr-card') as HTMLElement;

        // 300ms — give the browser time to fully paint the receipt before capture
        setTimeout(() => {
            html2canvas(card, {
                scale: 3,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#fffdf5',
                logging: false,
                width: card.offsetWidth,
                height: card.offsetHeight
            }).then(canvas => {
                // Download as PNG
                const link = document.createElement('a');
                link.download = `Receipt_${tx.collectedFrom?.replace(/\s+/g, '_') ?? 'LEON'}_${tx.transactionDate ?? ''}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();

                // Hide the overlay after download
                receiptEl.removeAttribute('style');
                receiptEl.style.display = 'none';
            });
        }, 300);
    }

    // ─── NUMBER TO WORDS (Indian system) ────────────────
    private amountToWords(amount: number): string {
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
                      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
                      'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        const toWords = (n: number): string => {
            if (n === 0) return '';
            if (n < 20) return ones[n] + ' ';
            if (n < 100) return tens[Math.floor(n / 10)] + ' ' + ones[n % 10] + ' ';
            if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred ' + toWords(n % 100);
            if (n < 100000) return toWords(Math.floor(n / 1000)) + 'Thousand ' + toWords(n % 1000);
            if (n < 10000000) return toWords(Math.floor(n / 100000)) + 'Lakh ' + toWords(n % 100000);
            return toWords(Math.floor(n / 10000000)) + 'Crore ' + toWords(n % 10000000);
        };

        const wholePart = Math.floor(amount);
        const decimalPart = Math.round((amount - wholePart) * 100);

        let result = toWords(wholePart).trim() + ' Rupees';
        if (decimalPart > 0) {
            result += ' and ' + toWords(decimalPart).trim() + ' Paise';
        }
        return result + ' Only';
    }
}
