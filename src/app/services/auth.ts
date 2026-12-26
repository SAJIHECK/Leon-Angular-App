import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

interface AuthResponse {
  jwt?: string;
  jwtToken?: string;
  token?: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8080/authenticate';

  // Using signals for reactive state management
  currentUserRole = signal<string | null>(localStorage.getItem('user_role'));

  constructor(private http: HttpClient) { }

  login(phoneno: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(this.apiUrl, { username: phoneno, password }).pipe(
      tap(response => {
        this.setSession(response);
      })
    );
  }

  signup(userData: any): Observable<any> {
    return this.http.post('http://localhost:8080/signup', userData);
  }

  private setSession(authResult: AuthResponse) {
    const token = authResult.jwt || authResult.jwtToken || authResult.token;
    if (token) {
      localStorage.setItem('id_token', token);
    }
    localStorage.setItem('user_role', authResult.role);
    this.currentUserRole.set(authResult.role);
  }

  logout() {
    localStorage.removeItem('id_token');
    localStorage.removeItem('user_role');
    this.currentUserRole.set(null);
  }

  public isLoggedIn() {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem('id_token');
  }

  getRole(): string | null {
    return this.currentUserRole();
  }
}
