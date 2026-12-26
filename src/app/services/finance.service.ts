import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Program } from './program.service';

export enum TransactionType {
    INCOME = 'INCOME',
    EXPENSE = 'EXPENSE'
}

export enum PaymentMode {
    CASH = 'CASH',
    UPI = 'UPI',
    BANK = 'BANK'
}

export interface FinanceTransaction {
    id?: number;
    program: Program;
    category?: any; // Category object from backend
    transactionDate: string;
    transactionType: TransactionType;
    paymentMode: PaymentMode;
    amount: number;
    collectedFrom?: string;
    paidTo?: string;
    purpose?: string;
    remarks?: string;
}

export interface FinanceSummary {
    cash: number;
    upi: number;
    bank: number;
    total: number;
}

@Injectable({
    providedIn: 'root'
})
export class FinanceService {
    private http = inject(HttpClient);
    private apiUrl = 'http://localhost:8080/finance';

    getRecentTransactions(): Observable<FinanceTransaction[]> {
        return this.http.get<FinanceTransaction[]>(`${this.apiUrl}/transactions?recent=5`);
    }

    getSummary(): Observable<FinanceSummary> {
        return this.http.get<FinanceSummary>(`${this.apiUrl}/balance`);
    }

    createTransaction(transaction: any): Observable<FinanceTransaction> {
        return this.http.post<FinanceTransaction>(`${this.apiUrl}/create`, transaction);
    }

    getCategoriesByProgram(programId: number): Observable<any[]> {
        return this.http.get<any[]>(`http://localhost:8080/category/getcategorybyprogram/${programId}`);
    }

    getTransactions(programId?: number, categoryId?: number): Observable<FinanceTransaction[]> {
        let params = [];
        if (programId) params.push(`programId=${programId}`);
        if (categoryId) params.push(`categoryId=${categoryId}`);

        const queryString = params.length ? `?${params.join('&')}` : '';
        return this.http.get<FinanceTransaction[]>(`${this.apiUrl}/transactions${queryString}`);
    }

    getBalanceByProgram(programId: number): Observable<FinanceSummary> {
        return this.http.get<FinanceSummary>(`${this.apiUrl}/balance/${programId}`);
    }

    getBalanceByCategory(programId: number, categoryId: number): Observable<FinanceSummary> {
        return this.http.get<FinanceSummary>(`${this.apiUrl}/balance/${programId}/${categoryId}`);
    }

    deleteTransaction(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    downloadReportPdf(programId?: number, categoryId?: number): Observable<Blob> {
        let params = [];
        if (programId) params.push(`programId=${programId}`);
        if (categoryId) params.push(`categoryId=${categoryId}`);

        const queryString = params.length ? `?${params.join('&')}` : '';
        return this.http.get(`${this.apiUrl}/report/pdf${queryString}`, { responseType: 'blob' });
    }
}
