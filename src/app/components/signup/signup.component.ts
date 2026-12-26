import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
    selector: 'app-signup',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './signup.component.html',
    styleUrl: './signup.component.css'
})
export class SignupComponent {
    signupForm: FormGroup;
    showPassword = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    roles = ['MEMBER', 'PRESIDENT', 'SECRETARY', 'JOINSECRETARY'];

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private router: Router
    ) {
        this.signupForm = this.fb.group({
            name: ['', [Validators.required]],
            age: ['', [Validators.required, Validators.min(1)]],
            place: ['', [Validators.required]],
            phoneno: ['', [Validators.required]],
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required, Validators.minLength(6)]],
            role: ['MEMBER', [Validators.required]],
            isActive: [true]
        });
    }

    togglePasswordVisibility() {
        this.showPassword.update(v => !v);
    }

    onSubmit() {
        if (this.signupForm.valid) {
            this.authService.signup(this.signupForm.value).subscribe({
                next: () => {
                    this.successMessage.set('Signup successful! Redirecting to login...');
                    setTimeout(() => this.router.navigate(['/login']), 2000);
                },
                error: (err) => {
                    this.errorMessage.set('Signup failed. Please try again.');
                    console.error(err);
                }
            });
        }
    }
}
