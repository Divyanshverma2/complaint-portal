import { isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

interface Account {
  id: number;
  username: string;
  email: string;
  password: string;
  role: string;
  active: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './accounts.component.html',
  styleUrl: './accounts.component.css'
})
export class AccountsComponent implements OnInit {
  private apiService = inject(ApiService);
  private formBuilder = inject(FormBuilder);
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);

  accounts: Account[] = [];
  roles = ['GramPradhan', 'SHO', 'ASP', 'DSP', 'CMJansunwai'];
  editingId: number | null = null;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  username = isPlatformBrowser(this.platformId)
    ? sessionStorage.getItem('authUsername') || 'User'
    : 'User';

  accountForm = this.formBuilder.nonNullable.group({
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['GramPradhan', Validators.required]
  });

  ngOnInit(): void {
    this.loadAccounts();
  }

  loadAccounts(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.apiService.get<Account[]>('users').subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load accounts.';
        this.isLoading = false;
      }
    });
  }

  submitAccount(): void {
    this.accountForm.markAllAsTouched();
    this.errorMessage = '';
    this.successMessage = '';

    if (this.accountForm.invalid) {
      return;
    }

    const request = this.accountForm.getRawValue();

    if (this.editingId !== null) {
      this.apiService.put<Account>(`users/${this.editingId}`, request).subscribe({
        next: () => {
          this.successMessage = 'Account updated successfully.';
          this.resetForm();
          this.loadAccounts();
        },
        error: () => {
          this.errorMessage = 'Unable to update the account.';
        }
      });
      return;
    }

    this.apiService.post<Account>('users', request).subscribe({
      next: () => {
        this.successMessage = 'Account created successfully.';
        this.resetForm();
        this.loadAccounts();
      },
      error: () => {
        this.errorMessage = 'Unable to create the account.';
      }
    });
  }

  editAccount(account: Account): void {
    this.editingId = account.id;
    this.accountForm.reset({
      username: account.username,
      email: account.email,
      password: account.password || '',
      role: account.role
    });
  }

  deleteAccount(account: Account): void {
    if (!window.confirm(`Delete account "${account.username}"?`)) {
      return;
    }

    this.apiService.delete<void>(`users/${account.id}`).subscribe({
      next: () => {
        this.successMessage = 'Account deleted successfully.';
        if (this.editingId === account.id) {
          this.resetForm();
        }
        this.loadAccounts();
      },
      error: () => {
        this.errorMessage = 'Unable to delete the account.';
      }
    });
  }

  resetForm(): void {
    this.editingId = null;
    this.accountForm.reset({
      username: '',
      email: '',
      password: '',
      role: 'GramPradhan'
    });
  }

  signOut(): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.clear();
    }
    this.router.navigate(['/login']);
  }
}
