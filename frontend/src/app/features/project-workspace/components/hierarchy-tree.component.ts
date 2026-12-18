// import { CommonModule } from '@angular/common';
// import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
// import { MatButtonModule } from '@angular/material/button';
// import { MatIconModule } from '@angular/material/icon';
// import { MatTooltipModule } from '@angular/material/tooltip';
// import {
//   AllocationStatus,
//   CalculationMethod,
//   PercentageSource,
//   TaskProgressNode,
//   TaskType
// } from '../../../models/progress.model';
// import { PercentDisplayPipe } from '../../../pipes/percent-display.pipe';
// import {
//   AllocationStatusLabelPipe,
//   PercentageSourceLabelPipe,
//   TaskStatusLabelPipe,
//   TaskTypeLabelPipe
// } from '../../../pipes/schedule-label.pipe';
// import { ProgressComparisonBarComponent } from '../../../shared/components/progress-comparison-bar.component';
// import { ScheduleBadgeComponent } from '../../../shared/components/schedule-badge.component';

// export interface FlattenedTaskRow {
//   node: TaskProgressNode;
//   depth: number;
//   hasChildren: boolean;
//   isExpanded: boolean;
// }

// export interface AddChildEvent {
//   parentId: string | null;
//   taskType: TaskType;
// }

// @Component({
//   selector: 'app-hierarchy-tree',
//   standalone: true,
//   imports: [
//     CommonModule,
//     MatButtonModule,
//     MatIconModule,
//     MatTooltipModule,
//     PercentDisplayPipe,
//     TaskStatusLabelPipe,
//     TaskTypeLabelPipe,
//     AllocationStatusLabelPipe,
//     PercentageSourceLabelPipe,
//     ProgressComparisonBarComponent,
//     ScheduleBadgeComponent
//   ],
//   template: `
//     <div class="tree-container enterprise-card">
//       <div class="tree-toolbar">
//         <div>
//           <h3>Project Hierarchy</h3>
//           <p class="subtitle">
//             {{
//               isMilestone
//                 ? 'WBS Hierarchy with Absolute Project Milestone Allocations & Bottom-Up SUM Contributions'
//                 : 'Phase -> Task Group -> Leaf Task (supports arbitrary nesting depth)'
//             }}
//           </p>
//         </div>

//         <div class="toolbar-actions">
//           <button mat-stroked-button type="button" (click)="expandAll()" [disabled]="nodes.length === 0">
//             <mat-icon>unfold_more</mat-icon>
//             Expand All
//           </button>
//           <button mat-stroked-button type="button" (click)="collapseAll()" [disabled]="nodes.length === 0">
//             <mat-icon>unfold_less</mat-icon>
//             Collapse All
//           </button>
//           <button
//             mat-flat-button
//             color="primary"
//             type="button"
//             (click)="addRootPhase()"
//             [disabled]="isAllocationFinalized"
//             [matTooltip]="isAllocationFinalized ? 'Reopen allocation baseline to add root phases' : ''"
//           >
//             <mat-icon>add</mat-icon>
//             Add Phase
//           </button>
//         </div>
//       </div>

//       <div class="tree-table-scroll" *ngIf="visibleRows.length > 0; else emptyTree">
//         <table class="tree-table">
//           <thead>
//             <tr>
//               <th *ngIf="isMilestone">WBS</th>
//               <th>Task Hierarchy</th>
//               <th>Type</th>
//               <th>Dates</th>
//               <th *ngIf="isMilestone">Manual %</th>
//               <th *ngIf="isMilestone">Effective %</th>
//               <th *ngIf="isMilestone">Source</th>
//               <th *ngIf="isMilestone">Local Planned</th>
//               <th *ngIf="isMilestone">Local Actual</th>
//               <th *ngIf="isMilestone">Planned Contrib.</th>
//               <th *ngIf="isMilestone">Actual Contrib.</th>
//               <th *ngIf="!isMilestone">Planned vs. Actual</th>
//               <th>Variance</th>
//               <th>Schedule</th>
//               <th *ngIf="isMilestone">Alloc. Status</th>
//               <th>Status</th>
//               <th class="right-col">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             <tr
//               *ngFor="let row of visibleRows"
//               [class.selected-row]="row.node.taskId === selectedTaskId"
//               [class.leaf-row]="row.node.taskType === 'LEAF_TASK'"
//               (click)="selectTask(row.node)"
//             >
//               <td *ngIf="isMilestone" class="mono-num wbs-col">
//                 {{ row.node.wbsCode }}
//               </td>

//               <td>
//                 <div class="name-cell" [style.padding-left.px]="row.depth * 22">
//                   <button
//                     mat-icon-button
//                     type="button"
//                     class="expand-btn"
//                     *ngIf="row.hasChildren; else spacerTpl"
//                     (click)="toggleExpand(row.node.taskId, $event)"
//                     [attr.aria-label]="row.isExpanded ? 'Collapse task' : 'Expand task'"
//                   >
//                     <mat-icon>{{ row.isExpanded ? 'expand_more' : 'chevron_right' }}</mat-icon>
//                   </button>
//                   <ng-template #spacerTpl>
//                     <span class="expand-spacer"></span>
//                   </ng-template>

//                   <mat-icon class="type-icon" [ngClass]="typeIconClass(row.node.taskType)">
//                     {{ typeIcon(row.node.taskType) }}
//                   </mat-icon>

//                   <div class="task-name-wrap">
//                     <span class="task-name">{{ row.node.taskName }}</span>
//                     <span class="est-chip" *ngIf="row.node.taskType === 'LEAF_TASK' && row.node.isEstimated">
//                       Estimated
//                     </span>
//                     <span class="empty-chip" *ngIf="row.node.isEmptyParent">
//                       Empty Group
//                     </span>
//                     <span class="prov-chip" *ngIf="isMilestone && row.node.isProvisional">
//                       Provisional
//                     </span>
//                   </div>
//                 </div>
//               </td>

//               <td>
//                 <span class="type-badge" [ngClass]="typeIconClass(row.node.taskType)">
//                   {{ row.node.taskType | taskTypeLabel }}
//                 </span>
//               </td>

//               <td class="mono-num dates-cell">
//                 <ng-container *ngIf="row.node.startDate || row.node.endDate; else noDates">
//                   <div>{{ row.node.startDate || '—' }}</div>
//                   <div class="end-date">to {{ row.node.endDate || '—' }}</div>
//                   <div class="end-date">{{ row.node.taskType === 'LEAF_TASK' ? 'Manual' : 'Calculated' }}</div>
//                 </ng-container>
//                 <ng-template #noDates>
//                   <span class="text-muted">Not Scheduled</span>
//                 </ng-template>
//               </td>

//               <!-- Milestone Specific Columns -->
//               <ng-container *ngIf="isMilestone">
//                 <td class="mono-num">
//                   {{ row.node.manualPercentage !== null ? (row.node.manualPercentage | percentDisplay) : 'Auto' }}
//                 </td>
//                 <td class="mono-num eff-col">
//                   <strong>{{ row.node.effectivePercentage | percentDisplay }}</strong>
//                 </td>
//                 <td>
//                   <span class="source-pill" [ngClass]="sourceClass(row.node.percentageSource)">
//                     {{ row.node.percentageSource | percentageSourceLabel }}
//                   </span>
//                 </td>
//                 <td class="mono-num">{{ row.node.localPlannedProgress | percentDisplay }}</td>
//                 <td class="mono-num">{{ row.node.localActualProgress | percentDisplay }}</td>
//                 <td class="mono-num">{{ row.node.plannedContribution | percentDisplay }}</td>
//                 <td class="mono-num"><strong>{{ row.node.actualContribution | percentDisplay }}</strong></td>
//               </ng-container>

//               <!-- Duration-Based Progress Comparison Bar -->
//               <td class="bars-cell" *ngIf="!isMilestone">
//                 <app-progress-comparison-bar
//                   [planned]="row.node.plannedProgress"
//                   [actual]="row.node.actualProgress"
//                   [indicator]="row.node.scheduleIndicator"
//                   [compact]="true"
//                 ></app-progress-comparison-bar>
//               </td>

//               <td class="mono-num variance-cell">
//                 <div [ngClass]="varianceClass(isMilestone ? row.node.localVariance : row.node.progressVariance)">
//                   {{ (isMilestone ? row.node.localVariance : row.node.progressVariance) | percentDisplay:true }}
//                 </div>
//                 <div class="contrib-sub" *ngIf="isMilestone && row.node.contributionVariance !== null">
//                   Contrib: {{ row.node.contributionVariance | percentDisplay:true }}
//                 </div>
//               </td>

//               <td>
//                 <app-schedule-badge [indicator]="row.node.scheduleIndicator"></app-schedule-badge>
//               </td>

//               <td *ngIf="isMilestone">
//                 <span
//                   class="alloc-pill"
//                   [ngClass]="allocClass(row.node.allocationStatus)"
//                   [matTooltip]="row.node.allocationWarning || 'Allocation is balanced'"
//                 >
//                   {{ row.node.allocationStatus | allocationStatusLabel }}
//                 </span>
//               </td>

//               <td>
//                 <span class="status-pill">{{ row.node.status | taskStatusLabel }}</span>
//               </td>

//               <td class="right-col actions-cell" (click)="$event.stopPropagation()">
//                 <button
//                   mat-icon-button
//                   type="button"
//                   *ngIf="row.node.taskType === 'PHASE'"
//                   matTooltip="Add Task Group"
//                   [disabled]="isAllocationFinalized"
//                   (click)="onAddChild(row.node.taskId, 'TASK_GROUP')"
//                 >
//                   <mat-icon>create_new_folder</mat-icon>
//                 </button>
//                 <button
//                   mat-icon-button
//                   type="button"
//                   *ngIf="row.node.taskType !== 'LEAF_TASK'"
//                   matTooltip="Add Leaf Task"
//                   [disabled]="isAllocationFinalized"
//                   (click)="onAddChild(row.node.taskId, 'LEAF_TASK')"
//                 >
//                   <mat-icon>add_task</mat-icon>
//                 </button>
//                 <button
//                   mat-icon-button
//                   type="button"
//                   matTooltip="Edit task"
//                   (click)="editTask.emit(row.node)"
//                 >
//                   <mat-icon>edit</mat-icon>
//                 </button>
//                 <button
//                   mat-icon-button
//                   color="warn"
//                   type="button"
//                   matTooltip="Delete task"
//                   [disabled]="isAllocationFinalized"
//                   (click)="deleteTask.emit(row.node)"
//                 >
//                   <mat-icon>delete_outline</mat-icon>
//                 </button>
//               </td>
//             </tr>
//           </tbody>
//         </table>
//       </div>

//       <ng-template #emptyTree>
//         <div class="empty-state">
//           <mat-icon>account_tree</mat-icon>
//           <h3>No tasks defined for this project yet</h3>
//           <p>Start by adding a top-level Phase, then organize Task Groups and Leaf Tasks underneath.</p>
//           <button
//             mat-flat-button
//             color="primary"
//             type="button"
//             [disabled]="isAllocationFinalized"
//             (click)="addRootPhase()"
//           >
//             <mat-icon>add</mat-icon>
//             Add First Phase
//           </button>
//         </div>
//       </ng-template>
//     </div>
//   `,
//   styles: [`
//     .tree-container {
//       overflow: hidden;
//     }
//     .tree-toolbar {
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//       gap: 14px;
//       flex-wrap: wrap;
//       padding: 18px 20px;
//       border-bottom: 1px solid var(--border-subtle);
//     }
//     h3 {
//       margin: 0;
//       font-size: 16px;
//       font-weight: 600;
//     }
//     .subtitle {
//       margin: 3px 0 0;
//       font-size: 12px;
//       color: var(--text-muted);
//     }
//     .toolbar-actions {
//       display: flex;
//       align-items: center;
//       gap: 8px;
//       flex-wrap: wrap;
//     }
//     .tree-table-scroll {
//       overflow-x: auto;
//     }
//     .tree-table {
//       width: 100%;
//       border-collapse: collapse;
//       font-size: 13px;
//     }
//     .tree-table th {
//       text-align: left;
//       padding: 11px 10px;
//       font-size: 11px;
//       font-weight: 700;
//       text-transform: uppercase;
//       letter-spacing: 0.05em;
//       color: var(--text-muted);
//       background: var(--bg-subtle);
//       border-bottom: 1px solid var(--border-subtle);
//       white-space: nowrap;
//     }
//     .tree-table td {
//       padding: 10px;
//       border-bottom: 1px solid var(--border-subtle);
//       vertical-align: middle;
//     }
//     .tree-table tbody tr {
//       cursor: pointer;
//       transition: background-color 0.12s ease;
//     }
//     .tree-table tbody tr:hover {
//       background: #f8fafc;
//     }
//     .selected-row {
//       background: #eff6ff !important;
//     }
//     .wbs-col {
//       font-size: 12px;
//       color: var(--text-muted);
//       font-weight: 600;
//       white-space: nowrap;
//     }
//     .name-cell {
//       display: flex;
//       align-items: center;
//       gap: 6px;
//       min-width: 230px;
//     }
//     .expand-btn {
//       width: 28px;
//       height: 28px;
//       line-height: 28px;
//       padding: 0;
//     }
//     .expand-spacer {
//       display: inline-block;
//       width: 28px;
//       flex-shrink: 0;
//     }
//     .type-icon {
//       font-size: 18px;
//       width: 18px;
//       height: 18px;
//       flex-shrink: 0;
//     }
//     .type-icon.phase { color: #1d4ed8; }
//     .type-icon.group { color: #0f766e; }
//     .type-icon.leaf { color: #475569; }
//     .task-name-wrap {
//       display: flex;
//       align-items: center;
//       gap: 6px;
//       flex-wrap: wrap;
//     }
//     .task-name {
//       font-weight: 600;
//       color: var(--text-primary);
//     }
//     .leaf-row .task-name {
//       font-weight: 500;
//     }
//     .type-badge,
//     .source-pill,
//     .alloc-pill,
//     .status-pill {
//       font-size: 11px;
//       font-weight: 600;
//       padding: 3px 8px;
//       border-radius: 6px;
//       white-space: nowrap;
//     }
//     .type-badge.phase { background: #eff6ff; color: #1d4ed8; }
//     .type-badge.group { background: #f0fdfa; color: #0f766e; }
//     .type-badge.leaf { background: #f1f5f9; color: #334155; }
//     .source-manual { background: #eef2ff; color: #4338ca; }
//     .source-auto { background: #f0fdf4; color: #15803d; }
//     .source-norm { background: #fff7ed; color: #c2410c; }
//     .alloc-valid { background: #ecfdf5; color: #047857; }
//     .alloc-incomplete { background: #fefce8; color: #a16207; }
//     .alloc-over { background: #fef2f2; color: #b91c1c; }
//     .alloc-norm { background: #fff7ed; color: #c2410c; }
//     .est-chip {
//       font-size: 10px;
//       font-weight: 600;
//       padding: 1px 6px;
//       border-radius: 999px;
//       background: #fef3c7;
//       color: #92400e;
//     }
//     .empty-chip {
//       font-size: 10px;
//       font-weight: 600;
//       padding: 1px 6px;
//       border-radius: 999px;
//       background: #f1f5f9;
//       color: #64748b;
//     }
//     .prov-chip {
//       font-size: 10px;
//       font-weight: 700;
//       padding: 1px 6px;
//       border-radius: 999px;
//       background: #ffedd5;
//       color: #9a3412;
//     }
//     .dates-cell {
//       font-size: 12px;
//       white-space: nowrap;
//       color: var(--text-secondary);
//     }
//     .end-date {
//       font-size: 11px;
//       color: var(--text-muted);
//     }
//     .bars-cell {
//       min-width: 165px;
//     }
//     .eff-col {
//       color: var(--brand-primary);
//     }
//     .variance-cell {
//       font-weight: 700;
//       white-space: nowrap;
//     }
//     .contrib-sub {
//       font-size: 11px;
//       font-weight: 500;
//       color: var(--text-muted);
//     }
//     .status-pill {
//       background: #f1f5f9;
//       color: #334155;
//     }
//     .right-col {
//       text-align: right;
//       white-space: nowrap;
//     }
//   `]
// })
// export class HierarchyTreeComponent implements OnChanges {
//   @Input() nodes: TaskProgressNode[] = [];
//   @Input() selectedTaskId: string | null = null;
//   @Input() calculationMethod: CalculationMethod = 'DURATION_BASED';
//   @Input() isAllocationFinalized = false;

//   @Output() taskSelected = new EventEmitter<TaskProgressNode>();
//   @Output() addTask = new EventEmitter<AddChildEvent>();
//   @Output() editTask = new EventEmitter<TaskProgressNode>();
//   @Output() deleteTask = new EventEmitter<TaskProgressNode>();

//   expandedIds = new Set<string>();
//   visibleRows: FlattenedTaskRow[] = [];
//   private initializedExpansion = false;

//   get isMilestone(): boolean {
//     return this.calculationMethod === 'MILESTONE_BASED';
//   }

//   ngOnChanges(): void {
//     if (!this.initializedExpansion && this.nodes.length > 0) {
//       this.markAllExpanded(this.nodes);
//       this.initializedExpansion = true;
//     }
//     this.rebuildVisibleRows();
//   }

//   toggleExpand(taskId: string, event: Event): void {
//     event.stopPropagation();
//     if (this.expandedIds.has(taskId)) {
//       this.expandedIds.delete(taskId);
//     } else {
//       this.expandedIds.add(taskId);
//     }
//     this.rebuildVisibleRows();
//   }

//   expandAll(): void {
//     this.markAllExpanded(this.nodes);
//     this.rebuildVisibleRows();
//   }

//   collapseAll(): void {
//     this.expandedIds.clear();
//     this.rebuildVisibleRows();
//   }

//   selectTask(node: TaskProgressNode): void {
//     this.taskSelected.emit(node);
//   }

//   addRootPhase(): void {
//     this.addTask.emit({ parentId: null, taskType: 'PHASE' });
//   }

//   onAddChild(parentId: string, taskType: TaskType): void {
//     this.expandedIds.add(parentId);
//     this.addTask.emit({ parentId, taskType });
//   }

//   typeIcon(taskType: TaskType): string {
//     switch (taskType) {
//       case 'PHASE':
//         return 'layers';
//       case 'TASK_GROUP':
//         return 'folder';
//       default:
//         return 'task_alt';
//     }
//   }

//   typeIconClass(taskType: TaskType): string {
//     switch (taskType) {
//       case 'PHASE':
//         return 'phase';
//       case 'TASK_GROUP':
//         return 'group';
//       default:
//         return 'leaf';
//     }
//   }

//   sourceClass(source: PercentageSource): string {
//     switch (source) {
//       case 'MANUAL':
//         return 'source-manual';
//       case 'NORMALIZED':
//         return 'source-norm';
//       default:
//         return 'source-auto';
//     }
//   }

//   allocClass(status: AllocationStatus): string {
//     switch (status) {
//       case 'VALID':
//         return 'alloc-valid';
//       case 'NORMALIZED':
//         return 'alloc-norm';
//       case 'OVER_ALLOCATED':
//       case 'INVALID':
//         return 'alloc-over';
//       default:
//         return 'alloc-incomplete';
//     }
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

//   private markAllExpanded(nodes: TaskProgressNode[]): void {
//     for (const node of nodes) {
//       if (node.children.length > 0) {
//         this.expandedIds.add(node.taskId);
//         this.markAllExpanded(node.children);
//       }
//     }
//   }

//   private rebuildVisibleRows(): void {
//     const rows: FlattenedTaskRow[] = [];
//     const walk = (items: TaskProgressNode[], depth: number): void => {
//       for (const node of items) {
//         const hasChildren = node.children.length > 0;
//         const isExpanded = this.expandedIds.has(node.taskId);
//         rows.push({ node, depth, hasChildren, isExpanded });
//         if (hasChildren && isExpanded) {
//           walk(node.children, depth + 1);
//         }
//       }
//     };
//     walk(this.nodes, 0);
//     this.visibleRows = rows;
//   }
// }
//------------
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  AllocationStatus,
  CalculationMethod,
  PercentageSource,
  TaskProgressNode,
  TaskType
} from '../../../models/progress.model';
import { PercentDisplayPipe } from '../../../pipes/percent-display.pipe';
import {
  AllocationStatusLabelPipe,
  PercentageSourceLabelPipe,
  TaskStatusLabelPipe,
  TaskTypeLabelPipe
} from '../../../pipes/schedule-label.pipe';
import { ProgressComparisonBarComponent } from '../../../shared/components/progress-comparison-bar.component';
import { ScheduleBadgeComponent } from '../../../shared/components/schedule-badge.component';

export interface FlattenedTaskRow {
  node: TaskProgressNode;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
}

export interface AddChildEvent {
  parentId: string | null;
  taskType: TaskType;
}

@Component({
  selector: 'app-hierarchy-tree',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    PercentDisplayPipe,
    TaskStatusLabelPipe,
    TaskTypeLabelPipe,
    AllocationStatusLabelPipe,
    PercentageSourceLabelPipe,
    ProgressComparisonBarComponent,
    ScheduleBadgeComponent
  ],
  template: `
    <div class="tree-container enterprise-card">
      <div class="tree-toolbar">
        <div>
          <h3>Project Hierarchy</h3>
          <p class="subtitle">
            {{
              isMilestone
                ? 'WBS Hierarchy with Absolute Project Milestone Allocations & Bottom-Up SUM Contributions'
                : 'Phase -> Task Group -> Leaf Task (supports arbitrary nesting depth)'
            }}
          </p>
        </div>

        <div class="toolbar-actions">
          <button mat-stroked-button type="button" (click)="expandAll()" [disabled]="nodes.length === 0">
            <mat-icon>unfold_more</mat-icon>
            Expand All
          </button>
          <button mat-stroked-button type="button" (click)="collapseAll()" [disabled]="nodes.length === 0">
            <mat-icon>unfold_less</mat-icon>
            Collapse All
          </button>
          <button
            mat-flat-button
            color="primary"
            type="button"
            (click)="addRootPhase()"
            [disabled]="isAllocationFinalized"
            [matTooltip]="isAllocationFinalized ? 'Reopen allocation baseline to add root phases' : ''"
          >
            <mat-icon>add</mat-icon>
            Add Phase
          </button>
        </div>
      </div>

      <div class="tree-table-scroll" *ngIf="visibleRows.length > 0; else emptyTree">
        <table class="tree-table">
          <thead>
            <tr>
              <th *ngIf="isMilestone">WBS</th>
              <th>Task Hierarchy</th>
              <th>Type</th>
              <th>Dates</th>
              <th *ngIf="isMilestone">Manual %</th>
              <th *ngIf="isMilestone">Effective %</th>
              <th *ngIf="isMilestone">Source</th>
              <th *ngIf="isMilestone">Local Planned</th>
              <th *ngIf="isMilestone">Local Actual</th>
              <th *ngIf="isMilestone">Planned Contrib.</th>
              <th *ngIf="isMilestone">Actual Contrib.</th>
              <th *ngIf="!isMilestone">Planned vs. Actual</th>
              <th>Variance</th>
              <th>Schedule</th>
              <th *ngIf="isMilestone">Alloc. Status</th>
              <th>Status</th>
              <th class="right-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              *ngFor="let row of visibleRows"
              [class.selected-row]="row.node.taskId === selectedTaskId"
              [class.leaf-row]="row.node.taskType === 'LEAF_TASK'"
              (click)="selectTask(row.node)"
            >
              <td *ngIf="isMilestone" class="mono-num wbs-col">
                {{ row.node.wbsCode }}
              </td>

              <td>
                <div class="name-cell" [style.padding-left.px]="row.depth * 22">
                  <button
                    mat-icon-button
                    type="button"
                    class="expand-btn"
                    *ngIf="row.hasChildren; else spacerTpl"
                    (click)="toggleExpand(row.node.taskId, $event)"
                    [attr.aria-label]="row.isExpanded ? 'Collapse task' : 'Expand task'"
                  >
                    <mat-icon>{{ row.isExpanded ? 'expand_more' : 'chevron_right' }}</mat-icon>
                  </button>
                  <ng-template #spacerTpl>
                    <span class="expand-spacer"></span>
                  </ng-template>

                  <mat-icon class="type-icon" [ngClass]="typeIconClass(row.node.taskType)">
                    {{ typeIcon(row.node.taskType) }}
                  </mat-icon>

                  <div class="task-name-wrap">
                    <span class="task-name">{{ row.node.taskName }}</span>
                    <span class="est-chip" *ngIf="row.node.taskType === 'LEAF_TASK' && row.node.isEstimated">
                      Estimated
                    </span>
                    <span class="empty-chip" *ngIf="row.node.isEmptyParent">
                      Empty Group
                    </span>
                    <span class="prov-chip" *ngIf="isMilestone && row.node.isProvisional">
                      Provisional
                    </span>
                  </div>
                </div>
              </td>

              <td>
                <span class="type-badge" [ngClass]="typeIconClass(row.node.taskType)">
                  {{ row.node.taskType | taskTypeLabel }}
                </span>
              </td>

              <td class="mono-num dates-cell">
                <ng-container *ngIf="row.node.startDate || row.node.endDate; else noDates">
                  <div>{{ row.node.startDate || '—' }}</div>
                  <div class="end-date">to {{ row.node.endDate || '—' }}</div>
                  <div class="end-date">{{ row.node.taskType === 'LEAF_TASK' ? 'Manual' : 'Calculated' }}</div>
                </ng-container>
                <ng-template #noDates>
                  <span class="text-muted">Not Scheduled</span>
                </ng-template>
              </td>

              <!-- Milestone Specific Columns -->
              <ng-container *ngIf="isMilestone">
                <td class="mono-num">
                  {{ row.node.manualPercentage !== null ? (row.node.manualPercentage | percentDisplay) : 'Auto' }}
                </td>
                <td class="mono-num eff-col">
                  <strong>{{ row.node.effectivePercentage | percentDisplay }}</strong>
                </td>
                <td>
                  <span class="source-pill" [ngClass]="sourceClass(row.node.percentageSource)">
                    {{ row.node.percentageSource | percentageSourceLabel }}
                  </span>
                </td>
                <td class="mono-num">{{ row.node.localPlannedProgress | percentDisplay }}</td>
                <td class="mono-num">{{ row.node.localActualProgress | percentDisplay }}</td>
                <td class="mono-num">{{ row.node.plannedContribution | percentDisplay }}</td>
                <td class="mono-num"><strong>{{ row.node.actualContribution | percentDisplay }}</strong></td>
              </ng-container>

              <!-- Duration-Based Progress Comparison Bar -->
              <td class="bars-cell" *ngIf="!isMilestone">
                <app-progress-comparison-bar
                  [planned]="row.node.plannedProgress"
                  [actual]="row.node.actualProgress"
                  [indicator]="row.node.scheduleIndicator"
                  [compact]="true"
                ></app-progress-comparison-bar>
              </td>

              <td class="mono-num variance-cell">
                <div [ngClass]="varianceClass(isMilestone ? row.node.localVariance : row.node.progressVariance)">
                  {{ (isMilestone ? row.node.localVariance : row.node.progressVariance) | percentDisplay:true }}
                </div>
                <div class="contrib-sub" *ngIf="isMilestone && row.node.contributionVariance !== null">
                  Contrib: {{ row.node.contributionVariance | percentDisplay:true }}
                </div>
              </td>

              <td>
                <app-schedule-badge [indicator]="row.node.scheduleIndicator"></app-schedule-badge>
                <div *ngIf="row.node.requiresAttention" class="attention-warning">
                  <mat-icon aria-hidden="true">warning_amber</mat-icon>
                  <span>{{ row.node.attentionWarning }}</span>
                </div>
              </td>

              <td *ngIf="isMilestone">
                <span
                  class="alloc-pill"
                  [ngClass]="allocClass(row.node.allocationStatus)"
                  [matTooltip]="row.node.allocationWarning || 'Allocation is balanced'"
                >
                  {{ row.node.allocationStatus | allocationStatusLabel }}
                </span>
              </td>

              <td>
                <span class="status-pill">{{ row.node.status | taskStatusLabel }}</span>
              </td>

              <td class="right-col actions-cell" (click)="$event.stopPropagation()">
                <button
                  mat-icon-button
                  type="button"
                  *ngIf="row.node.taskType === 'PHASE'"
                  matTooltip="Add Task Group"
                  [disabled]="isAllocationFinalized"
                  (click)="onAddChild(row.node.taskId, 'TASK_GROUP')"
                >
                  <mat-icon>create_new_folder</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  *ngIf="row.node.taskType !== 'LEAF_TASK'"
                  matTooltip="Add Leaf Task"
                  [disabled]="isAllocationFinalized"
                  (click)="onAddChild(row.node.taskId, 'LEAF_TASK')"
                >
                  <mat-icon>add_task</mat-icon>
                </button>
                <button
                  mat-icon-button
                  type="button"
                  matTooltip="Edit task"
                  (click)="editTask.emit(row.node)"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  color="warn"
                  type="button"
                  matTooltip="Delete task"
                  [disabled]="isAllocationFinalized"
                  (click)="deleteTask.emit(row.node)"
                >
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ng-template #emptyTree>
        <div class="empty-state">
          <mat-icon>account_tree</mat-icon>
          <h3>No tasks defined for this project yet</h3>
          <p>Start by adding a top-level Phase, then organize Task Groups and Leaf Tasks underneath.</p>
          <button
            mat-flat-button
            color="primary"
            type="button"
            [disabled]="isAllocationFinalized"
            (click)="addRootPhase()"
          >
            <mat-icon>add</mat-icon>
            Add First Phase
          </button>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .tree-container {
      overflow: hidden;
    }
    .tree-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
      padding: 18px 20px;
      border-bottom: 1px solid var(--border-subtle);
    }
    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    .subtitle {
      margin: 3px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }
    .toolbar-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .tree-table-scroll {
      overflow-x: auto;
    }
    .tree-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .tree-table th {
      text-align: left;
      padding: 11px 10px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
      white-space: nowrap;
    }
    .tree-table td {
      padding: 10px;
      border-bottom: 1px solid var(--border-subtle);
      vertical-align: middle;
    }
    .tree-table tbody tr {
      cursor: pointer;
      transition: background-color 0.12s ease;
    }
    .tree-table tbody tr:hover {
      background: #f8fafc;
    }
    .selected-row {
      background: #eff6ff !important;
    }
    .wbs-col {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 600;
      white-space: nowrap;
    }
    .name-cell {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 230px;
    }
    .expand-btn {
      width: 28px;
      height: 28px;
      line-height: 28px;
      padding: 0;
    }
    .expand-spacer {
      display: inline-block;
      width: 28px;
      flex-shrink: 0;
    }
    .type-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }
    .type-icon.phase { color: #1d4ed8; }
    .type-icon.group { color: #0f766e; }
    .type-icon.leaf { color: #475569; }
    .task-name-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .task-name {
      font-weight: 600;
      color: var(--text-primary);
    }
    .leaf-row .task-name {
      font-weight: 500;
    }
    .type-badge,
    .source-pill,
    .alloc-pill,
    .status-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .type-badge.phase { background: #eff6ff; color: #1d4ed8; }
    .type-badge.group { background: #f0fdfa; color: #0f766e; }
    .type-badge.leaf { background: #f1f5f9; color: #334155; }
    .source-manual { background: #eef2ff; color: #4338ca; }
    .source-auto { background: #f0fdf4; color: #15803d; }
    .source-norm { background: #fff7ed; color: #c2410c; }
    .alloc-valid { background: #ecfdf5; color: #047857; }
    .alloc-incomplete { background: #fefce8; color: #a16207; }
    .alloc-over { background: #fef2f2; color: #b91c1c; }
    .alloc-norm { background: #fff7ed; color: #c2410c; }
    .est-chip {
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
      background: #fef3c7;
      color: #92400e;
    }
    .empty-chip {
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #64748b;
    }
    .prov-chip {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 999px;
      background: #ffedd5;
      color: #9a3412;
    }
    .dates-cell {
      font-size: 12px;
      white-space: nowrap;
      color: var(--text-secondary);
    }
    .end-date {
      font-size: 11px;
      color: var(--text-muted);
    }
    .bars-cell {
      min-width: 165px;
    }
    .eff-col {
      color: var(--brand-primary);
    }
    .variance-cell {
      font-weight: 700;
      white-space: nowrap;
    }
    .contrib-sub {
      font-size: 11px;
      font-weight: 500;
      color: var(--text-muted);
    }
    .status-pill {
      background: #f1f5f9;
      color: #334155;
    }
    .attention-warning {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 5px;
      color: #92400e;
      background: #fef3c7;
      padding: 4px 6px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      width: fit-content;
      white-space: nowrap;
    }
    .attention-warning mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }
    .right-col {
      text-align: right;
      white-space: nowrap;
    }
  `]
})
export class HierarchyTreeComponent implements OnChanges {
  @Input() nodes: TaskProgressNode[] = [];
  @Input() selectedTaskId: string | null = null;
  @Input() calculationMethod: CalculationMethod = 'DURATION_BASED';
  @Input() isAllocationFinalized = false;

  @Output() taskSelected = new EventEmitter<TaskProgressNode>();
  @Output() addTask = new EventEmitter<AddChildEvent>();
  @Output() editTask = new EventEmitter<TaskProgressNode>();
  @Output() deleteTask = new EventEmitter<TaskProgressNode>();

  expandedIds = new Set<string>();
  visibleRows: FlattenedTaskRow[] = [];
  private initializedExpansion = false;

  get isMilestone(): boolean {
    return this.calculationMethod === 'MILESTONE_BASED';
  }

  ngOnChanges(): void {
    if (!this.initializedExpansion && this.nodes.length > 0) {
      this.markAllExpanded(this.nodes);
      this.initializedExpansion = true;
    }
    this.rebuildVisibleRows();
  }

  toggleExpand(taskId: string, event: Event): void {
    event.stopPropagation();
    if (this.expandedIds.has(taskId)) {
      this.expandedIds.delete(taskId);
    } else {
      this.expandedIds.add(taskId);
    }
    this.rebuildVisibleRows();
  }

  expandAll(): void {
    this.markAllExpanded(this.nodes);
    this.rebuildVisibleRows();
  }

  collapseAll(): void {
    this.expandedIds.clear();
    this.rebuildVisibleRows();
  }

  selectTask(node: TaskProgressNode): void {
    this.taskSelected.emit(node);
  }

  addRootPhase(): void {
    this.addTask.emit({ parentId: null, taskType: 'PHASE' });
  }

  onAddChild(parentId: string, taskType: TaskType): void {
    this.expandedIds.add(parentId);
    this.addTask.emit({ parentId, taskType });
  }

  typeIcon(taskType: TaskType): string {
    switch (taskType) {
      case 'PHASE':
        return 'layers';
      case 'TASK_GROUP':
        return 'folder';
      default:
        return 'task_alt';
    }
  }

  typeIconClass(taskType: TaskType): string {
    switch (taskType) {
      case 'PHASE':
        return 'phase';
      case 'TASK_GROUP':
        return 'group';
      default:
        return 'leaf';
    }
  }

  sourceClass(source: PercentageSource): string {
    switch (source) {
      case 'MANUAL':
        return 'source-manual';
      case 'NORMALIZED':
        return 'source-norm';
      default:
        return 'source-auto';
    }
  }

  allocClass(status: AllocationStatus): string {
    switch (status) {
      case 'VALID':
        return 'alloc-valid';
      case 'NORMALIZED':
        return 'alloc-norm';
      case 'OVER_ALLOCATED':
      case 'INVALID':
        return 'alloc-over';
      default:
        return 'alloc-incomplete';
    }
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

  private markAllExpanded(nodes: TaskProgressNode[]): void {
    for (const node of nodes) {
      if (node.children.length > 0) {
        this.expandedIds.add(node.taskId);
        this.markAllExpanded(node.children);
      }
    }
  }

  private rebuildVisibleRows(): void {
    const rows: FlattenedTaskRow[] = [];
    const walk = (items: TaskProgressNode[], depth: number): void => {
      for (const node of items) {
        const hasChildren = node.children.length > 0;
        const isExpanded = this.expandedIds.has(node.taskId);
        rows.push({ node, depth, hasChildren, isExpanded });
        if (hasChildren && isExpanded) {
          walk(node.children, depth + 1);
        }
      }
    };
    walk(this.nodes, 0);
    this.visibleRows = rows;
  }
}
