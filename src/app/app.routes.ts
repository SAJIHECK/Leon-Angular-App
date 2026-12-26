import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { SignupComponent } from './components/signup/signup.component';
import { HomeComponent } from './components/home/home.component';
import { FinanceReportsComponent } from './components/finance-reports/finance-reports.component';

export const routes: Routes = [
    { path: 'home', component: HomeComponent },
    { path: 'finance', loadComponent: () => import('./components/finance/finance.component').then(m => m.FinanceComponent) },
    { path: 'finance/reports', loadComponent: () => import('./components/finance-reports/finance-reports.component').then(m => m.FinanceReportsComponent) },
    { path: 'program', loadComponent: () => import('./components/program/program.component').then(m => m.ProgramComponent) },
    { path: 'login', component: LoginComponent },
    { path: 'signup', component: SignupComponent },
    { path: 'dashboard', component: DashboardComponent },
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: '**', redirectTo: '/home' }
];
