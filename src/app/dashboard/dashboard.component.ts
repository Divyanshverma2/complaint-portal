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

interface DocumentResponse {
  id: number;
  complaintId: number;
  trackingId: string;
  fileName: string;
  contentType: string;
  fileSize: number;
  category: string;
  uploadedBy: string;
  uploadedAt: string;
}

interface EscalationResponse {
  id: number;
  complaintId: number;
  complaintTrackingId: string;
  departmentName: string;
  district: string;
  currentLevel: string;
  status: string;
  slaHours: number;
  dueAt: string;
  reason: string;
  createdAt: string;
}

interface EscalationStageResponse {
  id: number;
  escalationId: number;
  stageOrder: number;
  level: string;
  status: string;
  authorityName: string;
  startedAt: string;
  dueAt: string;
  completedAt: string;
  remarks: string;
}

interface TimelineResponse {
  id: number;
  complaintId: number;
  trackingId: string;
  status: string;
  headline: string;
  details: string;
  updatedBy: string;
  eventTimestamp: string;
}

interface NotificationResponse {
  id: number;
  complaintId: number;
  trackingId: string;
  type: string;
  recipient: string;
  subject: string;
  message: string;
  status: string;
  failureReason?: string;
  createdAt: string;
}

interface GeneratedApplicationResponse {
  id: number;
  complaintId: number;
  trackingId: string;
  language: string;
  subject: string;
  applicantName: string;
  authorityName: string;
  district: string;
  format: string;
  fileName: string;
  generatedAt: string;
}

interface GeneratedReportResponse {
  id: number;
  complaintId: number;
  reportTitle: string;
  district: string;
  departmentName: string;
  format: string;
  totalComplaints: number;
  escalatedCount: number;
  resolvedCount: number;
  fileName: string;
  generatedAt: string;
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
  activeServiceTab = 'details-documents';
  selectedComplaint: Complaint | null = null;
  showComplaintPopup = false;
  showServicesPopup = false;
  documents: DocumentResponse[] = [];
  escalation: EscalationResponse | null = null;
  escalationStages: EscalationStageResponse[] = [];
  timeline: TimelineResponse[] = [];
  notifications: NotificationResponse[] = [];
  applications: GeneratedApplicationResponse[] = [];
  reports: GeneratedReportResponse[] = [];
  storageType: 'DOCUMENTS' | 'APPLICATIONS' | 'REPORTS' = 'DOCUMENTS';
  activeGeneratorTab: 'documents' | 'applications' | 'reports' = 'documents';
  documentsLoading = false;
  applicationsLoading = false;
  reportsLoading = false;
  selectedDocumentId: number | null = null;
  selectedApplicationId: number | null = null;
  selectedReportId: number | null = null;
  applicationGenerating = false;
  reportGenerating = false;
  applicationForm = {
    language: 'EN | HI',
    subject: '',
    body: '',
    applicantName: '',
    applicantPhone: '',
    authorityName: '',
    authorityDesignation: '',
    district: '',
    format: 'PDF | DOCX | HTML'
  };
  reportForm = {
    reportTitle: '',
    district: '',
    departmentName: '',
    format: 'PDF | DOCX | HTML',
    totalComplaints: 0,
    escalatedCount: 0,
    resolvedCount: 0,
    summaryNotes: ''
  };
  documentCategory = 'SUPPORTING_RECORD';
  documentFile: File | null = null;
  documentUploading = false;
  escalationReason = '';
  notificationRecipient = '';
  notificationSubject = '';
  notificationMessage = '';
  notificationSendingType: 'EMAIL' | 'SMS' | 'IN_APP' | null = null;
  complaintComment = '';

  roleContent: Record<string, { title: string; action: string }> = {
    Complainant: { title: 'Raise and track complaints', action: 'Create complaint' },
    GramPradhan: { title: 'Village complaint overview', action: 'Review complaints' },
    SHO: { title: 'Police station complaint overview', action: 'Review assigned cases' },
    ASP: { title: 'ASP jurisdiction overview', action: 'Monitor jurisdiction' },
    DSP: { title: 'District complaint overview', action: 'District review' },
    CMJansunwai: { title: 'Chief Minister grievance overview', action: 'Review escalations' }
  };

  content = this.roleContent[this.role] || { title: 'Complaint dashboard', action: 'View complaints' };
  complaintForm = this.emptyComplaint();

  get isComplainant(): boolean {
    return this.role === 'Complainant';
  }

  get canManageComplaints(): boolean {
    return !this.isComplainant;
  }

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
      priority: '',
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
        if (!this.selectedComplaint && this.complaints.length) {
          this.selectComplaint(this.complaints[0]);
        } else if (this.selectedComplaint) {
          const updated = this.complaints.find(c => c.id === this.selectedComplaint?.id);
          if (updated) this.selectedComplaint = updated;
        }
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
      next: response => {
        this.categories = response.data || [];
        if (!this.editingId && !this.complaintForm.categoryId && this.categories.length) {
          this.complaintForm.categoryId = this.categories[0].id;
        }
      },
      error: () => this.errorMessage = 'Could not load complaint categories.'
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
        this.sendAutomaticEmail(
          response.data,
          'Complaint registered',
          `Your complaint ${response.data.trackingId} has been registered successfully.`
        );
        this.recordTimeline(
          response.data,
          'SUBMITTED',
          'Complaint registered',
          'Complaint was created through the complaint portal.'
        );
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
      next: response => {
        this.loadComplaints();
        this.sendAutomaticEmail(
          response.data,
          `Complaint status: ${this.displayStatus(status)}`,
          `Your complaint ${response.data.trackingId} status is now ${this.displayStatus(status)}.`
        );
        this.recordTimeline(
          response.data,
          status,
          `Status changed to ${this.displayStatus(status)}`,
          'The complaint status was updated from the portal.'
        );
      },
      error: () => this.errorMessage = 'Could not update the complaint status.'
    });
  }

  addComplaintComment(): void {
    if (!this.selectedComplaint) return;
    const comment = this.complaintComment.trim();
    if (!comment) {
      this.errorMessage = 'Enter a comment first.';
      return;
    }

    this.api.post<ApiEnvelope<TimelineResponse>>(
      `api/complaints/${this.selectedComplaint.id}/history/comment`,
      { comment, updatedBy: this.username }
    ).subscribe({
      next: response => {
        this.successMessage = 'Comment added.';
        this.complaintComment = '';
        this.loadTimeline();
        this.recordTimeline(
          this.selectedComplaint!,
          this.selectedComplaint!.status,
          'Comment added',
          comment
        );
      },
      error: () => this.errorMessage = 'Could not add the comment.'
    });
  }

  deleteComplaint(complaint: Complaint): void {
    if (!window.confirm(`Delete complaint ${complaint.trackingId}?`)) return;
    this.api.delete<ApiEnvelope<void>>(`api/complaints/${complaint.id}`).subscribe({
      next: () => {
        this.successMessage = 'Complaint deleted.';
        if (this.selectedComplaint?.id === complaint.id) this.selectedComplaint = null;
        this.loadComplaints();
      },
      error: () => this.errorMessage = 'Could not delete the complaint.'
    });
  }

  selectComplaint(complaint: Complaint): void {
    this.selectedComplaint = complaint;
    this.selectedDocumentId = null;
    this.selectedApplicationId = null;
    this.selectedReportId = null;
    this.applicationForm.district = complaint.district || '';
    this.applicationForm.applicantName = complaint.complainantName || '';
    this.applicationForm.applicantPhone = complaint.complainantPhone || '';
    this.applicationForm.subject = complaint.subject || '';
    this.applicationForm.body = complaint.description || '';
    this.reportForm.district = complaint.district || '';
    this.reportForm.departmentName = complaint.categoryName || '';
    this.reportForm.reportTitle = `Complaint report - ${complaint.trackingId}`;
    this.notificationRecipient = complaint.complainantEmail || complaint.complainantPhone || '';
    this.notificationSubject = `Complaint update - ${complaint.trackingId}`;
    this.notificationMessage = `Your complaint ${complaint.trackingId} is currently ${this.displayStatus(complaint.status)}.`;
    this.loadDocuments();
    this.loadApplications();
    this.loadReports();
    this.loadEscalation();
    this.loadTimeline();
    this.loadNotifications();
  }

  openComplaintPopup(complaint: Complaint): void {
    this.selectComplaint(complaint);
    this.activeServiceTab = 'details-documents';
    this.showComplaintPopup = false;
    this.showServicesPopup = true;
  }

  closeComplaintPopup(): void {
    this.showComplaintPopup = false;
  }

  openServicesPopup(complaint: Complaint): void {
    this.selectComplaint(complaint);
    this.activeServiceTab = 'details-documents';
    this.showServicesPopup = true;
  }

  closeServicesPopup(): void {
    this.showServicesPopup = false;
  }

  loadDocuments(): void {
    if (!this.selectedComplaint) return;
    const complaintId = this.selectedComplaint.id;
    this.documentsLoading = true;
    this.api.get<ApiEnvelope<DocumentResponse[]>>(
      `api/documents/complaint/${complaintId}`
    ).subscribe({
      next: response => {
        if (this.selectedComplaint?.id === complaintId) {
          this.documents = response.data || [];
          this.documentsLoading = false;
          if (!this.documents.some(document => document.id === this.selectedDocumentId)) {
            this.selectedDocumentId = this.documents[0]?.id ?? null;
          }
        }
      },
      error: () => {
        if (this.selectedComplaint?.id === complaintId) this.documentsLoading = false;
        if (!this.documents.length) {
          this.errorMessage = 'Could not load saved documents.';
        }
      }
    });
  }

  onDocumentFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.documentFile = input.files?.[0] || null;
  }

  uploadDocument(): void {
    if (!this.selectedComplaint || !this.documentFile) {
      this.errorMessage = 'Select a complaint and document file first.';
      return;
    }
    this.errorMessage = '';
    this.successMessage = '';
    this.documentUploading = true;
    const form = new FormData();
    form.append('request', new Blob([JSON.stringify({
      complaintId: this.selectedComplaint.id,
      trackingId: this.selectedComplaint.trackingId,
      category: this.documentCategory,
      uploadedBy: this.username
    })], { type: 'application/json' }));
    form.append('file', this.documentFile);

    this.api.post<ApiEnvelope<DocumentResponse>>('api/documents/upload', form).subscribe({
      next: response => {
        const uploaded = response.data;
        if (uploaded) {
          this.documents = [
            uploaded,
            ...this.documents.filter(document => document.id !== uploaded.id)
          ];
          this.successMessage = `${uploaded.fileName} uploaded and saved.`;
        } else {
          this.successMessage = response.message || 'Document uploaded and saved.';
        }
        this.documentFile = null;
        this.documentUploading = false;
        this.loadDocuments();
      },
      error: () => {
        this.documentUploading = false;
        this.errorMessage = 'Could not upload the document.';
      }
    });
  }

  loadApplications(): void {
    if (!this.selectedComplaint) return;
    const complaintId = this.selectedComplaint.id;
    this.applicationsLoading = true;
    this.api.get<ApiEnvelope<GeneratedApplicationResponse[]>>(
      `api/applications/complaint/${complaintId}`
    ).subscribe({
      next: response => {
        if (this.selectedComplaint?.id === complaintId) {
          this.applications = response.data || [];
          this.applicationsLoading = false;
          if (!this.applications.some(application => application.id === this.selectedApplicationId)) {
            this.selectedApplicationId = this.applications[0]?.id ?? null;
          }
        }
      },
      error: () => {
        if (this.selectedComplaint?.id === complaintId) {
          this.applicationsLoading = false;
          this.applications = [];
        }
      }
    });
  }

  loadReports(): void {
    if (!this.selectedComplaint) return;
    const complaintId = this.selectedComplaint.id;
    this.reportsLoading = true;
    this.api.get<ApiEnvelope<GeneratedReportResponse[]>>(
      `api/reports/complaint/${complaintId}`
    ).subscribe({
      next: response => {
        if (this.selectedComplaint?.id === complaintId) {
          this.reports = response.data || [];
          this.reportsLoading = false;
          if (!this.reports.some(report => report.id === this.selectedReportId)) {
            this.selectedReportId = this.reports[0]?.id ?? null;
          }
        }
      },
      error: () => {
        if (this.selectedComplaint?.id === complaintId) {
          this.reportsLoading = false;
          this.reports = [];
        }
      }
    });
  }

  generateApplication(): void {
    if (!this.selectedComplaint) return;
    const form = {
      ...this.applicationForm,
      complaintId: this.selectedComplaint.id,
      trackingId: this.selectedComplaint.trackingId,
      subject: this.applicationForm.subject.trim(),
      body: this.applicationForm.body.trim(),
      applicantName: this.applicationForm.applicantName.trim(),
      district: this.applicationForm.district.trim()
    };
    if (!form.subject || !form.body || !form.applicantName || !form.district) {
      this.errorMessage = 'Subject, body, applicant name and district are required.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.applicationGenerating = true;
    this.api.post<ApiEnvelope<GeneratedApplicationResponse>>('api/applications/generate', form).subscribe({
      next: response => {
        this.applicationGenerating = false;
        this.successMessage = response.message || 'Application generated and saved.';
        this.loadApplications();
        this.storageType = 'APPLICATIONS';
      },
      error: () => {
        this.applicationGenerating = false;
        this.errorMessage = 'Could not generate the application.';
      }
    });
  }

  generateReport(): void {
    if (!this.selectedComplaint) return;
    const reportTitle = this.reportForm.reportTitle.trim();
    if (!reportTitle) {
      this.errorMessage = 'Report title is required.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.reportGenerating = true;
    this.api.post<ApiEnvelope<GeneratedReportResponse>>('api/reports/generate', {
      complaintId: this.selectedComplaint.id,
      reportTitle,
      district: this.reportForm.district.trim() || this.selectedComplaint.district,
      departmentName: this.reportForm.departmentName.trim() || this.selectedComplaint.categoryName || 'General Administration',
      format: this.reportForm.format,
      totalComplaints: this.complaints.length,
      escalatedCount: this.complaints.filter(complaint => complaint.status === 'ESCALATED').length,
      resolvedCount: this.complaints.filter(complaint => complaint.status === 'RESOLVED' || complaint.status === 'CLOSED').length,
      summaryNotes: this.reportForm.summaryNotes.trim()
    }).subscribe({
      next: response => {
        this.reportGenerating = false;
        this.successMessage = response.message || 'Report generated and saved.';
        this.loadReports();
        this.storageType = 'REPORTS';
      },
      error: () => {
        this.reportGenerating = false;
        this.errorMessage = 'Could not generate the report.';
      }
    });
  }

  viewSavedDocument(id: number): void {
    const viewWindow = window.open('', '_blank');
    if (!viewWindow) {
      this.errorMessage = 'Your browser blocked the document preview. Allow pop-ups and try again.';
      return;
    }
    viewWindow.opener = null;

    this.api.getBlob(`api/documents/${id}/download`).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        viewWindow.location.href = url;
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: error => {
        viewWindow.close();
        if (error?.status === 401) {
          this.errorMessage = 'Your session expired. Please sign in again.';
          this.signOut();
        } else {
          this.errorMessage = 'Could not open the saved document.';
        }
      }
    });
  }

  downloadSavedItem(type: 'documents' | 'applications' | 'reports', id: number): void {
    const fileName = type === 'documents'
      ? this.documents.find(item => item.id === id)?.fileName
      : type === 'applications'
        ? this.applications.find(item => item.id === id)?.fileName
        : this.reports.find(item => item.id === id)?.fileName;

    this.api.getBlob(`api/${type}/${id}/download`).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName || `${type.slice(0, -1)}-${id}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      },
      error: error => {
        if (error?.status === 401) {
          this.errorMessage = 'Your session expired. Please sign in again.';
          this.signOut();
        } else {
          this.errorMessage = 'Could not download the saved file.';
        }
      }
    });
  }

  getSelectedDocument(): DocumentResponse | undefined {
    return this.documents.find(document => document.id === this.selectedDocumentId);
  }

  getSelectedApplication(): GeneratedApplicationResponse | undefined {
    return this.applications.find(application => application.id === this.selectedApplicationId);
  }

  getSelectedReport(): GeneratedReportResponse | undefined {
    return this.reports.find(report => report.id === this.selectedReportId);
  }

  deleteDocument(document: DocumentResponse): void {
    if (!window.confirm(`Delete ${document.fileName}?`)) return;
    this.api.delete<ApiEnvelope<void>>(`api/documents/${document.id}`).subscribe({
      next: () => {
        this.successMessage = 'Document deleted.';
        this.loadDocuments();
      },
      error: () => this.errorMessage = 'Could not delete the document.'
    });
  }

  loadEscalation(): void {
    if (!this.selectedComplaint) return;
    this.api.get<ApiEnvelope<EscalationResponse>>(
      `api/escalations/complaint/${this.selectedComplaint.id}`
    ).subscribe({
      next: response => {
        this.escalation = response.data;
        this.escalationStages = [];
        if (this.escalation?.id) {
          this.api.get<ApiEnvelope<EscalationStageResponse[]>>(
            `api/escalations/${this.escalation.id}/history`
          ).subscribe({
            next: historyResponse => this.escalationStages = historyResponse.data || [],
            error: () => this.escalationStages = []
          });
        }
      },
      error: () => {
        this.escalation = null;
        this.escalationStages = [];
      }
    });
  }

  escalationScheduleDue(day: number): string {
    if (!this.escalation?.createdAt) return '-';
    const due = new Date(this.escalation.createdAt);
    due.setDate(due.getDate() + day);
    return this.displayDate(due.toISOString());
  }

  startEscalation(): void {
    if (!this.selectedComplaint) return;
    this.api.post<ApiEnvelope<EscalationResponse>>(
      `api/escalations/complaint/${this.selectedComplaint.id}/start`,
      {}
    ).subscribe({
      next: response => {
        this.successMessage = response.message;
        this.escalation = response.data;
        this.loadEscalation();
        this.recordTimeline(
          this.selectedComplaint!,
          'ESCALATED',
          'Escalation process started',
          this.escalationReason || 'Complaint escalated from the portal.'
        );
        this.sendAutomaticEmail(
          this.selectedComplaint!,
          `Complaint escalated - ${this.selectedComplaint!.trackingId}`,
          this.escalationReason || 'Your complaint has entered the escalation process.'
        );
      },
      error: () => this.errorMessage = 'Could not start escalation.'
    });
  }

  loadTimeline(): void {
    if (!this.selectedComplaint) return;
    this.api.get<ApiEnvelope<TimelineResponse[]>>(
      `api/tracking/complaint/${this.selectedComplaint.id}/timeline`
    ).subscribe({
      next: response => this.timeline = response.data || []
    });
  }

  recordTimeline(complaint: Complaint, status: string, headline: string, details: string): void {
    this.api.post<ApiEnvelope<TimelineResponse>>(
      `api/tracking/events`,
      {
        complaintId: complaint.id,
        trackingId: complaint.trackingId,
        status,
        headline,
        details,
        district: complaint.district,
        departmentName: complaint.categoryName || 'General Administration',
        updatedBy: this.username
      }
    ).subscribe({
      next: () => this.loadTimeline(),
      error: () => undefined
    });
  }

  loadNotifications(): void {
    if (!this.selectedComplaint) return;
    this.api.get<ApiEnvelope<NotificationResponse[]>>(
      `api/notifications/complaint/${this.selectedComplaint.id}`
    ).subscribe({
      next: response => this.notifications = response.data || []
    });
  }

  sendNotification(type: 'EMAIL' | 'SMS' | 'IN_APP'): void {
    if (!this.selectedComplaint) return;
    if (this.notificationSendingType) return;
    if (!this.notificationRecipient.trim() || !this.notificationMessage.trim()) {
      this.errorMessage = 'Recipient and message are required.';
      return;
    }
    this.errorMessage = '';
    this.successMessage = '';
    this.notificationSendingType = type;
    let recipient = this.notificationRecipient.trim();
    if (type === 'SMS' && this.selectedComplaint.complainantPhone &&
        recipient === (this.selectedComplaint.complainantEmail || '')) {
      recipient = this.selectedComplaint.complainantPhone;
    }
    const subject = (this.notificationSubject || `Complaint update - ${this.selectedComplaint.trackingId}`).trim();
    const message = this.notificationMessage.trim();
    this.api.post<ApiEnvelope<NotificationResponse>>('api/notifications/send', {
      complaintId: this.selectedComplaint.id,
      trackingId: this.selectedComplaint.trackingId,
      type,
      recipient,
      subject,
      message
    }).subscribe({
      next: () => {
        const channel = type === 'IN_APP' ? 'In-app notification' : type === 'SMS' ? 'SMS' : 'Email';
        this.successMessage = `${channel} sent successfully.`;
        this.notificationMessage = '';
        this.notificationSendingType = null;
        this.loadNotifications();
      },
      error: () => {
        this.errorMessage = 'Could not send the notification.';
        this.notificationSendingType = null;
      }
    });
  }

  private sendAutomaticEmail(complaint: Complaint, subject: string, message: string): void {
    if (!complaint.complainantEmail) return;
    this.api.post<ApiEnvelope<NotificationResponse>>('api/notifications/email', {
      complaintId: complaint.id,
      trackingId: complaint.trackingId,
      type: 'EMAIL',
      recipient: complaint.complainantEmail,
      subject,
      message
    }).subscribe({
      next: () => this.loadNotifications(),
      error: () => undefined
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
