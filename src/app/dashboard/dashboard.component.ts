import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

interface Complaint {
  id: number;
  trackingId: string;
  subject: string;
  description: string;
  complainantName: string;
  complainantPhone: string;
  complainantEmail?: string;
  district: string;
  tehsilOrBlock?: string;
  locationAddress?: string;
  status: string;
  priority: string;
  categoryId?: number;
  categoryName?: string;
  createdAt: string;
}

interface ComplaintCategory {
  id: number;
  name: string;
  departmentName: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private api = inject(ApiService);

  username = isPlatformBrowser(this.platformId) ? sessionStorage.getItem('authUsername') || 'User' : 'User';
  role = isPlatformBrowser(this.platformId) ? sessionStorage.getItem('authRole') || 'User' : 'User';
  activeAction = 'Recent complaints';
  showAllComplaints = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showComplaintForm = false;
  editingId: number | null = null;
  complaints: Complaint[] = [];
  categories: ComplaintCategory[] = [];
  statusOptions = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'CLOSED'];

  roleContent: Record<string, { title: string; action: string }> = {
    GramPradhan: { title: 'Village complaint overview', action: 'Review complaints' },
    SHO: { title: 'Police station complaint overview', action: 'Review assigned cases' },
    ASP: { title: 'ASP jurisdiction overview', action: 'Monitor jurisdiction' },
    DSP: { title: 'District complaint overview', action: 'District review' },
    CMJansunwai: { title: 'Chief Minister grievance overview', action: 'Review escalations' }
  };

  content = this.roleContent[this.role] || { title: 'Complaint dashboard', action: 'View complaints' };
  complaintForm = this.emptyComplaint();

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadComplaints();
      this.loadCategories();
    }
  }

  private emptyComplaint() {
    return {
      subject: '',
      description: '',
      complainantName: '',
      complainantPhone: '',
      complainantEmail: '',
      district: '',
      tehsilOrBlock: '',
      locationAddress: '',
      priority: 'MEDIUM',
      categoryId: null as number | null
    };
  }

  get visibleComplaints(): Complaint[] {
    return this.showAllComplaints ? this.complaints : this.complaints.slice(0, 5);
  }

  get stats() {
    const open = this.complaints.filter(c => !['RESOLVED', 'CLOSED', 'REJECTED'].includes(c.status)).length;
    const resolved = this.complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length;
    return [
      { label: 'Total complaints', value: this.complaints.length, detail: 'Database records' },
      { label: 'Open', value: open, detail: 'Needs action' },
      { label: 'Resolved', value: resolved, detail: 'Completed' },
      { label: 'Categories', value: this.categories.length, detail: 'Active categories' }
    ];
  }

  loadComplaints(): void {
    this.isLoading = true;
    this.api.get<ApiEnvelope<Complaint[]>>('api/complaints').subscribe({
      next: response => {
        this.complaints = [...(response.data || [])].sort((a, b) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Could not load complaints from the database.';
        this.isLoading = false;
      }
    });
  }

  loadCategories(): void {
    this.api.get<ApiEnvelope<ComplaintCategory[]>>('api/complaints/categories').subscribe({
      next: response => this.categories = response.data || []
    });
  }

  handlePrimaryAction(): void {
    this.activeAction = this.content.action;
    this.openCreateForm();
  }

  openCreateForm(): void {
    this.editingId = null;
    this.complaintForm = this.emptyComplaint();
    this.showComplaintForm = true;
  }

  editComplaint(complaint: Complaint): void {
    this.editingId = complaint.id;
    this.complaintForm = {
      subject: complaint.subject,
      description: complaint.description,
      complainantName: complaint.complainantName,
      complainantPhone: complaint.complainantPhone,
      complainantEmail: complaint.complainantEmail || '',
      district: complaint.district,
      tehsilOrBlock: complaint.tehsilOrBlock || '',
      locationAddress: complaint.locationAddress || '',
      priority: complaint.priority,
      categoryId: complaint.categoryId || null
    };
    this.showComplaintForm = true;
  }

  saveComplaint(): void {
    this.errorMessage = '';
    this.successMessage = '';
    const request = {
      ...this.complaintForm,
      categoryId: this.complaintForm.categoryId || null
    };

    const operation = this.editingId
      ? this.api.put<ApiEnvelope<Complaint>>(`api/complaints/${this.editingId}`, request)
      : this.api.post<ApiEnvelope<Complaint>>('api/complaints', request);

    operation.subscribe({
      next: response => {
        this.successMessage = response.message;
        this.showComplaintForm = false;
        this.editingId = null;
        this.loadComplaints();
      },
      error: () => this.errorMessage = 'Could not save the complaint.'
    });
  }

  updateStatus(complaint: Complaint, status: string): void {
    this.api.patch<ApiEnvelope<Complaint>>(`api/complaints/${complaint.id}/status`, {
      status,
      updatedBy: this.username,
      remarks: 'Status updated from portal'
    }).subscribe({
      next: () => this.loadComplaints(),
      error: () => this.errorMessage = 'Could not update the complaint status.'
    });
  }

  deleteComplaint(complaint: Complaint): void {
    if (!window.confirm(`Delete complaint ${complaint.trackingId}?`)) return;
    this.api.delete<ApiEnvelope<void>>(`api/complaints/${complaint.id}`).subscribe({
      next: () => {
        this.successMessage = 'Complaint deleted.';
        this.loadComplaints();
      },
      error: () => this.errorMessage = 'Could not delete the complaint.'
    });
  }

  cancelForm(): void {
    this.showComplaintForm = false;
    this.editingId = null;
  }

  viewAllComplaints(): void {
    this.showAllComplaints = !this.showAllComplaints;
    this.activeAction = this.showAllComplaints ? 'All complaints' : 'Recent complaints';
  }

  displayStatus(status: string): string {
    return status.split('_').map(part => part.charAt(0) + part.slice(1).toLowerCase()).join(' ');
  }

  displayDate(date: string): string {
    return date ? new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }

  signOut(): void {
    if (isPlatformBrowser(this.platformId)) sessionStorage.clear();
    this.router.navigate(['/login']);
  }
}
