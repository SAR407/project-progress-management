import { Routes } from '@angular/router';
import { MainDashboardComponent } from './features/dashboard/main-dashboard.component';
import { ProjectWorkspaceComponent } from './features/project-workspace/project-workspace.component';

export const routes: Routes = [
  {
    path: '',
    component: MainDashboardComponent,
    title: 'Portfolio Dashboard | Duration Progress'
  },
  {
    path: 'projects/:projectId',
    component: ProjectWorkspaceComponent,
    data: { initialTab: 0 },
    title: 'Project Workspace | Duration Progress'
  },
  {
    path: 'projects/:projectId/calendar',
    component: ProjectWorkspaceComponent,
    data: { initialTab: 2 },
    title: 'Working Calendar | Duration Progress'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
