import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Category {
    id?: number;
    categoryName: string;
    programId?: number; // Required for backend @ManyToOne relationship
    active: boolean;
}

export interface Program {
    id?: number;
    programName: string;
    active: boolean;
    categories?: Category[]; // Using plural since user requested multiple
}

@Injectable({
    providedIn: 'root'
})
export class ProgramService {
    private http = inject(HttpClient);
    private apiUrl = 'http://localhost:8080/programs';
    private categoryApiUrl = 'http://localhost:8080/category';

    getActivePrograms(): Observable<Program[]> {
        return this.http.get<Program[]>(`${this.apiUrl}/active`);
    }

    createProgram(program: Program): Observable<Program> {
        return this.http.post<Program>(`${this.apiUrl}/create`, program);
    }

    updateProgram(id: number, program: Program): Observable<Program> {
        return this.http.put<Program>(`${this.apiUrl}/${id}`, program);
    }

    deleteProgram(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    createCategory(category: Category): Observable<Category> {
        return this.http.post<Category>(`${this.categoryApiUrl}/create`, category);
    }

    deleteCategory(id: number): Observable<void> {
        return this.http.delete<void>(`${this.categoryApiUrl}/${id}`);
    }
}
