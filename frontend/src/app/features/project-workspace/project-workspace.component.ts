// import { CommonModule } from '@angular/common';
// import { Component, OnDestroy, OnInit } from '@angular/core';
// import { FormControl, ReactiveFormsModule } from '@angular/forms';
// import { MatButtonModule } from '@angular/material/button';
// import { MatDatepickerModule } from '@angular/material/datepicker';
// import { MatDialog, MatDialogModule } from '@angular/material/dialog';
// import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatIconModule } from '@angular/material/icon';
// import { MatInputModule } from '@angular/material/input';
// import { MatProgressBarModule } from '@angular/material/progress-bar';
// import { MatTabsModule } from '@angular/material/tabs';
// import { ActivatedRoute, Router, RouterModule } from '@angular/router';
// import { Subject, forkJoin, takeUntil } from 'rxjs';
// import {
//   CreateProjectPayload,
//   CreateTaskPayload,
//   Project,
//   ProjectCalendar,
//   ProjectProgressResponse,
//   TaskProgressNode,
//   UpdateCalendarPayload,
//   UpdateLeafProgressPayload
// } from '../../models/progress.model';
// import { PercentDisplayPipe } from '../../pipes/percent-display.pipe';
// import { ApiService } from '../../services/api.service';
// import { NotificationService } from '../../services/notification.service';
// import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
// import { ProgressComparisonBarComponent } from '../../shared/components/progress-comparison-bar.component';
// import { ProjectFormDialogComponent } from '../../shared/components/project-form-dialog.component';
// import { ScheduleBadgeComponent } from '../../shared/components/schedule-badge.component';
// import {
//   TaskFormDialogComponent,
//   TaskParentOption
// } from '../../shared/components/task-form-dialog.component';
// import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
// import {
//   AddChildEvent,
//   HierarchyTreeComponent
// } from './components/hierarchy-tree.component';
// import { PhaseChartComponent } from './components/phase-chart.component';
// import { ProjectCalendarComponent } from './components/project-calendar.component';
// import { TaskDetailPanelComponent } from './components/task-detail-panel.component';

// @Component({
//   selector: 'app-project-workspace',
//   standalone: true,
//   imports: [
//     CommonModule,
//     ReactiveFormsModule,
//     RouterModule,
//     MatButtonModule,
//     MatDatepickerModule,
//     MatDialogModule,
//     MatFormFieldModule,
//     MatIconModule,
//     MatInputModule,
//     MatProgressBarModule,
//     MatTabsModule,
//     PercentDisplayPipe,
//     ProgressComparisonBarComponent,
//     ScheduleBadgeComponent,
//     HierarchyTreeComponent,
//     TaskDetailPanelComponent,
//     PhaseChartComponent,
//     ProjectCalendarComponent
//   ],
//   templateUrl: './project-workspace.component.html',
//   styleUrl: './project-workspace.component.css'
// })
// export class ProjectWorkspaceComponent implements OnInit, OnDestroy {
//   projectId = '';
//   progress: ProjectProgressResponse | null = null;
//   calendar: ProjectCalendar | null = null;
//   selectedTask: TaskProgressNode | null = null;
//   selectedTabIndex = 0;

//   readonly asOfDateControl = new FormControl<Date | null>(null);

//   loading = true;
//   savingTaskProgress = false;
//   savingCalendar = false;
//   errorMessage: string | null = null;

//   private readonly destroy$ = new Subject<void>();

//   constructor(
//     private readonly route: ActivatedRoute,
//     private readonly router: Router,
//     private readonly api: ApiService,
//     private readonly dialog: MatDialog,
//     private readonly notify: NotificationService
//   ) {}

//   ngOnInit(): void {
//     this.selectedTabIndex = this.route.snapshot.data['initialTab'] ?? 0;

//     this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
//       const id = params.get('projectId') || '';
//       if (id && id !== this.projectId) {
//         this.projectId = id;
//         this.selectedTask = null;
//         this.asOfDateControl.setValue(null, { emitEvent: false });
//         this.loadProjectData();
//       }
//     });

//     this.asOfDateControl.valueChanges
//       .pipe(takeUntil(this.destroy$))
//       .subscribe(() => {
//         if (this.projectId) {
//           this.loadProjectData();
//         }
//       });
//   }

//   ngOnDestroy(): void {
//     this.destroy$.next();
//     this.destroy$.complete();
//   }

//   loadProjectData(): void {
//     if (!this.projectId) {
//       return;
//     }

//     this.loading = true;
//     this.errorMessage = null;
//     const asOfDate = dateToCivilString(this.asOfDateControl.value);

//     forkJoin({
//       progress: this.api.getProjectProgress(this.projectId, asOfDate, true),
//       calendar: this.api.getCalendar(this.projectId)
//     }).subscribe({
//       next: ({ progress, calendar }) => {
//         this.progress = progress;
//         this.calendar = calendar;
//         this.syncSelectedTask();
//         this.loading = false;
//       },
//       error: (err: Error) => {
//         this.errorMessage = err.message;
//         this.loading = false;
//       }
//     });
//   }

//   resetAsOfDate(): void {
//     this.asOfDateControl.setValue(null);
//   }

//   onTabChanged(index: number): void {
//     this.selectedTabIndex = index;
//   }

//   onTaskSelected(node: TaskProgressNode): void {
//     this.selectedTask = node;
//   }

//   openEditProject(): void {
//     if (!this.progress) {
//       return;
//     }
//     const projectModel: Project = {
//       projectId: this.progress.projectId,
//       projectName: this.progress.projectName,
//       description: this.progress.description,
//       timezone: this.progress.timezone,
//       startDate: this.progress.startDate,
//       endDate: this.progress.endDate,
//       createdAt: this.progress.actualProgressDataTimestamp,
//       updatedAt: this.progress.actualProgressDataTimestamp
//     };

//     const ref = this.dialog.open(ProjectFormDialogComponent, {
//       width: '560px',
//       data: { mode: 'edit', project: projectModel }
//     });

//     ref.afterClosed().subscribe((payload?: CreateProjectPayload) => {
//       if (!payload) {
//         return;
//       }
//       this.api.updateProject(this.projectId, payload).subscribe({
//         next: () => {
//           this.notify.success('Project information updated.');
//           this.loadProjectData();
//         },
//         error: (err: Error) => this.notify.error(err.message)
//       });
//     });
//   }

//   confirmDeleteProject(): void {
//     if (!this.progress) {
//       return;
//     }
//     const ref = this.dialog.open(ConfirmDialogComponent, {
//       width: '440px',
//       data: {
//         title: 'Delete Project',
//         message: `Soft-delete "${this.progress.projectName}"? You will return to the main portfolio dashboard.`,
//         confirmLabel: 'Delete Project',
//         isDanger: true
//       }
//     });

//     ref.afterClosed().subscribe((confirmed: boolean) => {
//       if (!confirmed) {
//         return;
//       }
//       this.api.deleteProject(this.projectId).subscribe({
//         next: () => {
//           this.notify.success('Project deleted.');
//           void this.router.navigate(['/']);
//         },
//         error: (err: Error) => this.notify.error(err.message)
//       });
//     });
//   }

//   openAddTaskDialog(event: AddChildEvent): void {
//     const ref = this.dialog.open(TaskFormDialogComponent, {
//       width: '580px',
//       data: {
//         mode: 'create',
//         defaultTaskType: event.taskType,
//         defaultParentId: event.parentId,
//         parentOptions: this.buildParentOptions()
//       }
//     });

//     ref.afterClosed().subscribe((payload?: CreateTaskPayload) => {
//       if (!payload) {
//         return;
//       }
//       this.api.createTask(this.projectId, payload).subscribe({
//         next: (created) => {
//           this.notify.success(`Task "${created.taskName}" created.`);
//           this.selectedTask = {
//             ...created,
//             plannedProgress: null,
//             actualProgress: null,
//             progressVariance: null,
//             scheduleIndicator: 'NOT_APPLICABLE',
//             actualProgressSource: 'UNAVAILABLE',
//             isEstimated: false,
//             isEmptyParent: created.taskType !== 'LEAF_TASK',
//             childCount: 0,
//             calculablePlannedChildCount: 0,
//             calculableActualChildCount: 0,
//             workingDays: null,
//             children: []
//           };
//           this.loadProjectData();
//         },
//         error: (err: Error) => this.notify.error(err.message)
//       });
//     });
//   }

//   openEditTaskDialog(task: TaskProgressNode): void {
//     const ref = this.dialog.open(TaskFormDialogComponent, {
//       width: '580px',
//       data: {
//         mode: 'edit',
//         task,
//         parentOptions: this.buildParentOptions(task.taskId)
//       }
//     });

//     ref.afterClosed().subscribe((payload?: CreateTaskPayload) => {
//       if (!payload) {
//         return;
//       }
//       this.api
//         .updateTask(this.projectId, task.taskId, {
//           taskName: payload.taskName,
//           parentId: payload.parentId,
//           startDate: payload.startDate,
//           endDate: payload.endDate,
//           status: payload.status,
//           ...(task.taskType === 'LEAF_TASK'
//             ? { activePercentage: payload.activePercentage }
//             : {})
//         })
//         .subscribe({
//           next: (updated) => {
//             this.notify.success(`Task "${updated.taskName}" updated.`);
//             this.loadProjectData();
//           },
//           error: (err: Error) => this.notify.error(err.message)
//         });
//     });
//   }

//   confirmDeleteTask(task: TaskProgressNode): void {
//     const childWarning =
//       task.children.length > 0
//         ? ' All child groups and tasks under it will also be soft-deleted.'
//         : '';

//     const ref = this.dialog.open(ConfirmDialogComponent, {
//       width: '440px',
//       data: {
//         title: 'Delete Task',
//         message: `Soft-delete "${task.taskName}"?${childWarning}`,
//         confirmLabel: 'Delete Task',
//         isDanger: true
//       }
//     });

//     ref.afterClosed().subscribe((confirmed: boolean) => {
//       if (!confirmed) {
//         return;
//       }
//       this.api.deleteTask(this.projectId, task.taskId).subscribe({
//         next: (res) => {
//           this.notify.success(
//             `Deleted ${res.deletedCount} ${res.deletedCount === 1 ? 'task' : 'tasks'}.`
//           );
//           if (this.selectedTask?.taskId === task.taskId) {
//             this.selectedTask = null;
//           }
//           this.loadProjectData();
//         },
//         error: (err: Error) => this.notify.error(err.message)
//       });
//     });
//   }

//   onSaveLeafProgress(event: { taskId: string; payload: UpdateLeafProgressPayload }): void {
//     this.savingTaskProgress = true;
//     const asOfDate = dateToCivilString(this.asOfDateControl.value);

//     this.api
//       .updateLeafProgress(this.projectId, event.taskId, event.payload, asOfDate)
//       .subscribe({
//         next: () => {
//           this.savingTaskProgress = false;
//           this.notify.success('Leaf task progress updated and project progress recalculated.');
//           this.loadProjectData();
//         },
//         error: (err: Error) => {
//           this.savingTaskProgress = false;
//           this.notify.error(err.message);
//         }
//       });
//   }

//   onSaveCalendar(payload: UpdateCalendarPayload): void {
//     this.savingCalendar = true;
//     this.api.updateCalendar(this.projectId, payload).subscribe({
//       next: () => {
//         this.savingCalendar = false;
//         this.notify.success('Project working calendar updated and progress recalculated.');
//         this.loadProjectData();
//       },
//       error: (err: Error) => {
//         this.savingCalendar = false;
//         this.notify.error(err.message);
//       }
//     });
//   }

//   varianceClass(variance: number | null): string {
//     if (variance === null) {
//       return 'text-muted';
//     }
//     if (variance > 0.01) {
//       return 'text-ahead';
//     }
//     if (variance < -0.01) {
//       return 'text-behind';
//     }
//     return 'text-ontrack';
//   }

//   private syncSelectedTask(): void {
//     const hierarchy = this.progress?.hierarchy || [];
//     if (this.selectedTask) {
//       const refreshed = this.findNodeById(hierarchy, this.selectedTask.taskId);
//       if (refreshed) {
//         this.selectedTask = refreshed;
//         return;
//       }
//     }
//     // Auto-select first leaf task for immediate inspection if available
//     this.selectedTask = this.findFirstLeaf(hierarchy) || hierarchy[0] || null;
//   }

//   private findNodeById(
//     nodes: TaskProgressNode[],
//     taskId: string
//   ): TaskProgressNode | null {
//     for (const node of nodes) {
//       if (node.taskId === taskId) {
//         return node;
//       }
//       const nested = this.findNodeById(node.children, taskId);
//       if (nested) {
//         return nested;
//       }
//     }
//     return null;
//   }

//   private findFirstLeaf(nodes: TaskProgressNode[]): TaskProgressNode | null {
//     for (const node of nodes) {
//       if (node.taskType === 'LEAF_TASK') {
//         return node;
//       }
//       const nested = this.findFirstLeaf(node.children);
//       if (nested) {
//         return nested;
//       }
//     }
//     return null;
//   }

//   private buildParentOptions(excludeSubtreeRootId?: string): TaskParentOption[] {
//     const options: TaskParentOption[] = [];
//     const walk = (nodes: TaskProgressNode[], depth: number): void => {
//       for (const node of nodes) {
//         if (node.taskId === excludeSubtreeRootId) {
//           continue;
//         }
//         if (node.taskType !== 'LEAF_TASK') {
//           options.push({
//             taskId: node.taskId,
//             taskName: node.taskName,
//             taskType: node.taskType,
//             depth
//           });
//           walk(node.children, depth + 1);
//         }
//       }
//     };
//     walk(this.progress?.hierarchy || [], 0);
//     return options;
//   }

//   get asOfDateDisplay(): Date | null {
//     return civilStringToLocalDate(this.progress?.calculationDate);
//   }
// }
//--------------
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import {
  CreateProjectPayload,
  CreateTaskPayload,
  Project,
  ProjectCalendar,
  ProjectProgressResponse,
  TaskProgressNode,
  UpdateCalendarPayload,
  UpdateLeafProgressPayload
} from '../../models/progress.model';
import { PercentDisplayPipe } from '../../pipes/percent-display.pipe';
import { ApiService } from '../../services/api.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { ProgressComparisonBarComponent } from '../../shared/components/progress-comparison-bar.component';
import { ProjectFormDialogComponent } from '../../shared/components/project-form-dialog.component';
import { ScheduleBadgeComponent } from '../../shared/components/schedule-badge.component';
import {
  TaskFormDialogComponent,
  TaskParentOption
} from '../../shared/components/task-form-dialog.component';
import { civilStringToLocalDate, dateToCivilString } from '../../utils/date.util';
import {
  AddChildEvent,
  HierarchyTreeComponent
} from './components/hierarchy-tree.component';
import { PhaseChartComponent } from './components/phase-chart.component';
import { ProjectCalendarComponent } from './components/project-calendar.component';
import { TaskDetailPanelComponent } from './components/task-detail-panel.component';

@Component({
  selector: 'app-project-workspace',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTabsModule,
    PercentDisplayPipe,
    ProgressComparisonBarComponent,
    ScheduleBadgeComponent,
    HierarchyTreeComponent,
    TaskDetailPanelComponent,
    PhaseChartComponent,
    ProjectCalendarComponent
  ],
  templateUrl: './project-workspace.component.html',
  styleUrl: './project-workspace.component.css'
})
export class ProjectWorkspaceComponent implements OnInit, OnDestroy {
  projectId = '';
  progress: ProjectProgressResponse | null = null;
  calendar: ProjectCalendar | null = null;
  selectedTask: TaskProgressNode | null = null;
  selectedTabIndex = 0;

  readonly asOfDateControl = new FormControl<Date | null>(null);

  loading = true;
  savingTaskProgress = false;
  savingCalendar = false;
  errorMessage: string | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly dialog: MatDialog,
    private readonly notify: NotificationService
  ) {}

  ngOnInit(): void {
    this.selectedTabIndex = this.route.snapshot.data['initialTab'] ?? 0;

    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('projectId') || '';
      if (id && id !== this.projectId) {
        this.projectId = id;
        this.selectedTask = null;
        this.asOfDateControl.setValue(null, { emitEvent: false });
        this.loadProjectData();
      }
    });

    this.asOfDateControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.projectId) {
          this.loadProjectData();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadProjectData(): void {
    if (!this.projectId) {
      return;
    }

    this.loading = true;
    this.errorMessage = null;
    const asOfDate = dateToCivilString(this.asOfDateControl.value);

    forkJoin({
      progress: this.api.getProjectProgress(this.projectId, asOfDate, true),
      calendar: this.api.getCalendar(this.projectId)
    }).subscribe({
      next: ({ progress, calendar }) => {
        this.progress = progress;
        this.calendar = calendar;
        this.syncSelectedTask();
        this.loading = false;
      },
      error: (err: Error) => {
        this.errorMessage = err.message;
        this.loading = false;
      }
    });
  }

  resetAsOfDate(): void {
    this.asOfDateControl.setValue(null);
  }

  onTabChanged(index: number): void {
    this.selectedTabIndex = index;
  }

  onTaskSelected(node: TaskProgressNode): void {
    this.selectedTask = node;
  }

  openEditProject(): void {
    if (!this.progress) {
      return;
    }
    const projectModel: Project = {
      projectId: this.progress.projectId,
      projectName: this.progress.projectName,
      description: this.progress.description,
      timezone: this.progress.timezone,
      startDate: this.progress.startDate,
      endDate: this.progress.endDate,
      createdAt: this.progress.actualProgressDataTimestamp,
      updatedAt: this.progress.actualProgressDataTimestamp
    };

    const ref = this.dialog.open(ProjectFormDialogComponent, {
      width: '560px',
      data: { mode: 'edit', project: projectModel }
    });

    ref.afterClosed().subscribe((payload?: CreateProjectPayload) => {
      if (!payload) {
        return;
      }
      this.api.updateProject(this.projectId, payload).subscribe({
        next: () => {
          this.notify.success('Project information updated.');
          this.loadProjectData();
        },
        error: (err: Error) => this.notify.error(err.message)
      });
    });
  }

  confirmDeleteProject(): void {
    if (!this.progress) {
      return;
    }
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: {
        title: 'Delete Project',
        message: `Soft-delete "${this.progress.projectName}"? You will return to the main portfolio dashboard.`,
        confirmLabel: 'Delete Project',
        isDanger: true
      }
    });

    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (!confirmed) {
        return;
      }
      this.api.deleteProject(this.projectId).subscribe({
        next: () => {
          this.notify.success('Project deleted.');
          void this.router.navigate(['/']);
        },
        error: (err: Error) => this.notify.error(err.message)
      });
    });
  }

  openAddTaskDialog(event: AddChildEvent): void {
    const ref = this.dialog.open(TaskFormDialogComponent, {
      width: '580px',
      data: {
        mode: 'create',
        defaultTaskType: event.taskType,
        defaultParentId: event.parentId,
        parentOptions: this.buildParentOptions()
      }
    });

    ref.afterClosed().subscribe((payload?: CreateTaskPayload) => {
      if (!payload) {
        return;
      }
      this.api.createTask(this.projectId, payload).subscribe({
        next: (created) => {
          this.notify.success(`Task "${created.taskName}" created.`);
          this.selectedTask = {
            ...created,
            plannedProgress: null,
            actualProgress: null,
            progressVariance: null,
            scheduleIndicator: 'NOT_APPLICABLE',
            actualProgressSource: 'UNAVAILABLE',
            isEstimated: false,
            isEmptyParent: created.taskType !== 'LEAF_TASK',
            childCount: 0,
            calculablePlannedChildCount: 0,
            calculableActualChildCount: 0,
            workingDays: null,
            children: []
          };
          this.loadProjectData();
        },
        error: (err: Error) => this.notify.error(err.message)
      });
    });
  }

  openEditTaskDialog(task: TaskProgressNode): void {
    const ref = this.dialog.open(TaskFormDialogComponent, {
      width: '580px',
      data: {
        mode: 'edit',
        task,
        parentOptions: this.buildParentOptions(task.taskId)
      }
    });

    ref.afterClosed().subscribe((payload?: CreateTaskPayload) => {
      if (!payload) {
        return;
      }
      this.api
        .updateTask(this.projectId, task.taskId, {
          taskName: payload.taskName,
          parentId: payload.parentId,
          status: payload.status,
          ...(task.taskType === 'LEAF_TASK'
            ? {
                startDate: payload.startDate,
                endDate: payload.endDate,
                activePercentage: payload.activePercentage
              }
            : {})
        })
        .subscribe({
          next: (updated) => {
            this.notify.success(`Task "${updated.taskName}" updated.`);
            this.loadProjectData();
          },
          error: (err: Error) => this.notify.error(err.message)
        });
    });
  }

  confirmDeleteTask(task: TaskProgressNode): void {
    const childWarning =
      task.children.length > 0
        ? ' All child groups and tasks under it will also be soft-deleted.'
        : '';

    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: {
        title: 'Delete Task',
        message: `Soft-delete "${task.taskName}"?${childWarning}`,
        confirmLabel: 'Delete Task',
        isDanger: true
      }
    });

    ref.afterClosed().subscribe((confirmed: boolean) => {
      if (!confirmed) {
        return;
      }
      this.api.deleteTask(this.projectId, task.taskId).subscribe({
        next: (res) => {
          this.notify.success(
            `Deleted ${res.deletedCount} ${res.deletedCount === 1 ? 'task' : 'tasks'}.`
          );
          if (this.selectedTask?.taskId === task.taskId) {
            this.selectedTask = null;
          }
          this.loadProjectData();
        },
        error: (err: Error) => this.notify.error(err.message)
      });
    });
  }

  onSaveLeafProgress(event: { taskId: string; payload: UpdateLeafProgressPayload }): void {
    this.savingTaskProgress = true;
    const asOfDate = dateToCivilString(this.asOfDateControl.value);

    this.api
      .updateLeafProgress(this.projectId, event.taskId, event.payload, asOfDate)
      .subscribe({
        next: () => {
          this.savingTaskProgress = false;
          this.notify.success('Leaf task progress updated and project progress recalculated.');
          this.loadProjectData();
        },
        error: (err: Error) => {
          this.savingTaskProgress = false;
          this.notify.error(err.message);
        }
      });
  }

  onSaveCalendar(payload: UpdateCalendarPayload): void {
    this.savingCalendar = true;
    this.api.updateCalendar(this.projectId, payload).subscribe({
      next: () => {
        this.savingCalendar = false;
        this.notify.success('Project working calendar updated and progress recalculated.');
        this.loadProjectData();
      },
      error: (err: Error) => {
        this.savingCalendar = false;
        this.notify.error(err.message);
      }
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

  private syncSelectedTask(): void {
    const hierarchy = this.progress?.hierarchy || [];
    if (this.selectedTask) {
      const refreshed = this.findNodeById(hierarchy, this.selectedTask.taskId);
      if (refreshed) {
        this.selectedTask = refreshed;
        return;
      }
    }
    // Auto-select first leaf task for immediate inspection if available
    this.selectedTask = this.findFirstLeaf(hierarchy) || hierarchy[0] || null;
  }

  private findNodeById(
    nodes: TaskProgressNode[],
    taskId: string
  ): TaskProgressNode | null {
    for (const node of nodes) {
      if (node.taskId === taskId) {
        return node;
      }
      const nested = this.findNodeById(node.children, taskId);
      if (nested) {
        return nested;
      }
    }
    return null;
  }

  private findFirstLeaf(nodes: TaskProgressNode[]): TaskProgressNode | null {
    for (const node of nodes) {
      if (node.taskType === 'LEAF_TASK') {
        return node;
      }
      const nested = this.findFirstLeaf(node.children);
      if (nested) {
        return nested;
      }
    }
    return null;
  }

  private buildParentOptions(excludeSubtreeRootId?: string): TaskParentOption[] {
    const options: TaskParentOption[] = [];
    const walk = (nodes: TaskProgressNode[], depth: number): void => {
      for (const node of nodes) {
        if (node.taskId === excludeSubtreeRootId) {
          continue;
        }
        if (node.taskType !== 'LEAF_TASK') {
          options.push({
            taskId: node.taskId,
            taskName: node.taskName,
            taskType: node.taskType,
            depth
          });
          walk(node.children, depth + 1);
        }
      }
    };
    walk(this.progress?.hierarchy || [], 0);
    return options;
  }

  get asOfDateDisplay(): Date | null {
    return civilStringToLocalDate(this.progress?.calculationDate);
  }
}
