import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterModule } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import {
  CreateProjectPayload,
  PortfolioSummary,
  Project,
  ProjectSummaryItem
} from '../../models/progress.model';
import { PercentDisplayPipe } from '../../pipes/percent-display.pipe';
import {
  CalculationMethodLabelPipe,
  ValidationModeLabelPipe
} from '../../pipes/schedule-label.pipe';
import { ApiService } from '../../services/api.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { ProgressComparisonBarComponent } from '../../shared/components/progress-comparison-bar.component';
import { ProjectFormDialogComponent } from '../../shared/components/project-form-dialog.component';
import { ScheduleBadgeComponent } from '../../shared/components/schedule-badge.component';

@Component({
  selector: 'app-main-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatTooltipModule,
    PercentDisplayPipe,
    CalculationMethodLabelPipe,
    ValidationModeLabelPipe,
    ProgressComparisonBarComponent,
    ScheduleBadgeComponent
  ],
  templateUrl: './main-dashboard.component.html',
  styleUrl: './main-dashboard.component.css'
})
export class MainDashboardComponent implements OnInit, OnDestroy {
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly displayedColumns: string[] = [
    'projectName',
    'methodology',
    'dates',
    'progress',
    'variance',
    'indicator',
    'actions'
  ];

  summary: PortfolioSummary = {
    totalProjects: 0,
    activeProjects: 0,
    durationProjectsCount: 0,
    milestoneProjectsCount: 0,
    provisionalMilestoneProjectsCount: 0,
    overallPlannedProgress: null,
    overallActualProgress: null,
    overallVariance: null,
    projectsBehindSchedule: 0,
    projectsAheadOfSchedule: 0,
    projectsOnTrack: 0,
    projectsNotApplicable: 0
  };
  projects: ProjectSummaryItem[] = [];
  loading = true;
  errorMessage: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly api: ApiService,
    private readonly dialog: MatDialog,
    private readonly notify: NotificationService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.loadPortfolio();

    this.searchControl.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((term) => this.loadPortfolio(term));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadPortfolio(searchTerm = this.searchControl.value): void {
    this.loading = true;
    this.errorMessage = null;

    this.api.getPortfolioOverview(searchTerm).subscribe({
      next: (overview) => {
        this.summary = overview.summary;
        this.projects = overview.projects;
        this.loading = false;
      },
      error: (err: Error) => {
        this.errorMessage = err.message;
        this.loading = false;
      }
    });
  }

  clearSearch(): void {
    this.searchControl.setValue('');
  }

  openProject(projectId: string): void {
    void this.router.navigate(['/projects', projectId]);
  }

  openCreateDialog(): void {
    const ref = this.dialog.open(ProjectFormDialogComponent, {
      width: '560px',
      data: { mode: 'create' }
    });

    ref.afterClosed().subscribe((payload?: CreateProjectPayload) => {
      if (!payload) {
        return;
      }
      this.api.createProject(payload).subscribe({
        next: (created) => {
          this.notify.success(`Project "${created.projectName}" created.`);
          this.loadPortfolio();
        },
        error: (err: Error) => {
          this.notify.error(err.message);
        }
      });
    });
  }

  openEditDialog(project: Project, event: Event): void {
    event.stopPropagation();
    const ref = this.dialog.open(ProjectFormDialogComponent, {
      width: '560px',
      data: { mode: 'edit', project }
    });

    ref.afterClosed().subscribe((payload?: CreateProjectPayload) => {
      if (!payload) {
        return;
      }
      this.api.updateProject(project.projectId, payload).subscribe({
        next: (updated) => {
          this.notify.success(`Project "${updated.projectName}" updated.`);
          this.loadPortfolio();
        },
        error: (err: Error) => {
          this.notify.error(err.message);
        }
      });
    });
  }

  confirmDeleteProject(project: Project, event: Event): void {
    event.stopPropagation();
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: {
        title: 'Delete Project',
        message: `Soft-delete "${project.projectName}"? Its tasks will be archived and excluded from active portfolio calculations.`,
        confirmLabel: 'Delete Project',
        isDanger: true
      }
    });

    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (!confirmed) {
        return;
      }
      this.api.deleteProject(project.projectId).subscribe({
        next: () => {
          this.notify.success(`Project "${project.projectName}" deleted.`);
          this.loadPortfolio();
        },
        error: (err: Error) => {
          this.notify.error(err.message);
        }
      });
    });
  }

  varianceClass(variance: number | null): string {
    if (variance === null) {
      return 'text-muted';
    }
    if (variance > 0.01) {
      return 'text-ahead';
    }
    if (variance < -0.01) {
      return 'text-behind';
    }
    return 'text-ontrack';
  }

  clampPercent(value: number | null): number {
    if (value === null || !Number.isFinite(value)) {
      return 0;
    }
    return Math.max(0, Math.min(100, value));
  }
}
