import { isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  username = isPlatformBrowser(this.platformId) ? sessionStorage.getItem('authUsername') || 'User' : 'User';
  role = isPlatformBrowser(this.platformId) ? sessionStorage.getItem('authRole') || 'User' : 'User';
  activeAction = 'Recent complaints';
  showAllComplaints = false;

  roleContent: Record<string, { title: string; action: string; stats: { label: string; value: number; detail: string }[] }> = {
    GramPradhan: {
      title: 'Village complaint overview', action: 'Review complaints',
      stats: [{ label: 'Village complaints', value: 12, detail: 'Total submitted' }, { label: 'Pending', value: 4, detail: 'Needs attention' }, { label: 'Resolved', value: 7, detail: 'Closed locally' }, { label: 'Escalated', value: 1, detail: 'Sent upward' }]
    },
    SHO: {
      title: 'Police station complaint overview', action: 'Review assigned cases',
      stats: [{ label: 'Assigned cases', value: 18, detail: 'At your station' }, { label: 'Open', value: 6, detail: 'Investigations' }, { label: 'Resolved', value: 9, detail: 'Closed cases' }, { label: 'Escalated', value: 3, detail: 'Senior review' }]
    },
    ASP: {
      title: 'ASP jurisdiction overview', action: 'Monitor jurisdiction',
      stats: [{ label: 'Jurisdiction cases', value: 42, detail: 'All stations' }, { label: 'Under review', value: 11, detail: 'Active cases' }, { label: 'Resolved', value: 27, detail: 'This month' }, { label: 'Escalated', value: 4, detail: 'DSP review' }]
    },
    DSP: {
      title: 'District complaint overview', action: 'District review',
      stats: [{ label: 'District cases', value: 86, detail: 'All jurisdictions' }, { label: 'In progress', value: 21, detail: 'District-wide' }, { label: 'Resolved', value: 58, detail: 'This month' }, { label: 'CM escalations', value: 7, detail: 'Requires review' }]
    },
    CMJansunwai: {
      title: 'Chief Minister grievance overview', action: 'Review escalations',
      stats: [{ label: 'Total grievances', value: 124, detail: 'State level' }, { label: 'Priority cases', value: 18, detail: 'Immediate action' }, { label: 'Resolved', value: 96, detail: 'This month' }, { label: 'Escalated', value: 10, detail: 'Cross-department' }]
    }
  };

  content = this.roleContent[this.role] || {
    title: 'Complaint dashboard', action: 'View complaints',
    stats: [{ label: 'Complaints', value: 12, detail: 'All records' }, { label: 'Open', value: 4, detail: 'Needs action' }, { label: 'Resolved', value: 7, detail: 'Completed' }, { label: 'Escalated', value: 1, detail: 'Senior review' }]
  };

  complaints = [
    { id: 'CMP-1048', title: 'Water supply disruption', category: 'Utilities', status: 'In progress', date: 'Dec 20, 2026' },
    { id: 'CMP-1047', title: 'Street light not working', category: 'Infrastructure', status: 'Resolved', date: 'Dec 18, 2026' },
    { id: 'CMP-1046', title: 'Garbage collection delay', category: 'Sanitation', status: 'Submitted', date: 'Dec 16, 2026' },
    { id: 'CMP-1045', title: 'Road pothole complaint', category: 'Infrastructure', status: 'In progress', date: 'Dec 14, 2026' },
    { id: 'CMP-1044', title: 'Public health centre shortage', category: 'Health', status: 'Submitted', date: 'Dec 12, 2026' },
    { id: 'CMP-1043', title: 'Drainage blockage', category: 'Sanitation', status: 'Resolved', date: 'Dec 10, 2026' },
    { id: 'CMP-1042', title: 'Illegal encroachment', category: 'Administration', status: 'Under review', date: 'Dec 8, 2026' },
    { id: 'CMP-1041', title: 'School classroom damage', category: 'Education', status: 'Resolved', date: 'Dec 5, 2026' }
  ];

  get visibleComplaints() {
    return this.showAllComplaints ? this.complaints : this.complaints.slice(0, 3);
  }

  handlePrimaryAction(): void {
    this.activeAction = this.content.action;
  }

  viewAllComplaints(): void {
    this.showAllComplaints = !this.showAllComplaints;
    this.activeAction = this.showAllComplaints ? 'All complaints' : 'Recent complaints';
  }

  signOut(): void {
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.clear();
    }
    this.router.navigate(['/login']);
  }
}
