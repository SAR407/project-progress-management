import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PortfolioOverview } from '../../models/progress.model';
import { ApiService } from '../../services/api.service';
import { NotificationService } from '../../services/notification.service';
import { MainDashboardComponent } from './main-dashboard.component';

describe('MainDashboardComponent', () => {
  const sampleOverview: PortfolioOverview = {
    summary: {
      totalProjects: 2,
      activeProjects: 2,
      overallPlannedProgress: 55,
      overallActualProgress: 60,
      overallVariance: 5,
      projectsBehindSchedule: 1,
      projectsAheadOfSchedule: 1,
      projectsOnTrack: 0,
      projectsNotApplicable: 0
    },
    projects: [
      {
        project: {
          projectId: 'proj-web',
          projectName: 'Website Development Project',
          description: 'Portal build',
          timezone: 'UTC',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-16T00:00:00Z'
        },
        progress: {
          calculationDate: '2026-12-16',
          plannedProgress: 50,
          actualProgress: 70,
          progressVariance: 20,
          scheduleIndicator: 'AHEAD_OF_SCHEDULE',
          totalTaskCount: 10,
          leafTaskCount: 5,
          completedLeafTaskCount: 2,
          behindScheduleLeafTaskCount: 0
        }
      },
      {
        project: {
          projectId: 'proj-infra',
          projectName: 'Cloud Infrastructure Rollout',
          description: 'Network migration',
          timezone: 'America/New_York',
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-16T00:00:00Z'
        },
        progress: {
          calculationDate: '2026-12-16',
          plannedProgress: 60,
          actualProgress: 50,
          progressVariance: -10,
          scheduleIndicator: 'BEHIND_SCHEDULE',
          totalTaskCount: 6,
          leafTaskCount: 3,
          completedLeafTaskCount: 1,
          behindScheduleLeafTaskCount: 1
        }
      }
    ]
  };

  let apiSpy: jasmine.SpyObj<ApiService>;

  beforeEach(async () => {
    apiSpy = jasmine.createSpyObj('ApiService', [
      'getPortfolioOverview',
      'createProject',
      'updateProject',
      'deleteProject'
    ]);
    apiSpy.getPortfolioOverview.and.returnValue(of(sampleOverview));

    await TestBed.configureTestingModule({
      imports: [MainDashboardComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ApiService, useValue: apiSpy },
        { provide: NotificationService, useValue: jasmine.createSpyObj('NotificationService', ['success', 'error']) },
        { provide: MatDialog, useValue: jasmine.createSpyObj('MatDialog', ['open']) }
      ]
    }).compileComponents();
  });

  it('renders portfolio KPI cards and project directory rows from API', () => {
    const fixture = TestBed.createComponent(MainDashboardComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(apiSpy.getPortfolioOverview).toHaveBeenCalled();
    expect(el.textContent).toContain('Website Development Project');
    expect(el.textContent).toContain('Cloud Infrastructure Rollout');
    expect(el.textContent).toContain('55%');
    expect(el.textContent).toContain('60%');
    expect(el.textContent).toContain('Ahead of Schedule');
    expect(el.textContent).toContain('Behind Schedule');
  });
});
