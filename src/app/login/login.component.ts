import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

interface AuthResponse {
  token: string;
  username: string;
  role: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  passwordVisible = false;
  isSubmitting = false;
  errorMessage = '';

  loginForm = this.formBuilder.nonNullable.group({
    username: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [false]
  });

  constructor(
    private formBuilder: FormBuilder,
    private apiService: ApiService,
    private router: Router
  ) {}

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    this.errorMessage = '';

    if (this.loginForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;

      const { username, password } = this.loginForm.getRawValue();
      this.apiService.post<AuthResponse>('auth/login', { username, password })
        .subscribe({
          next: (response) => {
            sessionStorage.setItem('authToken', response.token);
            sessionStorage.setItem('authUsername', response.username);
            sessionStorage.setItem('authRole', response.role);
            this.router.navigate(['/dashboard']);
            this.isSubmitting = false;
          },
          error: (error: HttpErrorResponse) => {
            this.errorMessage = error.status === 0
              ? 'Cannot reach the authentication service.'
              : 'Invalid username or password.';
            this.isSubmitting = false;
          }
        });
    }
  }
}
