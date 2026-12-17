import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches portfolio overview with includeProgress=true and optional search', () => {
    service.getPortfolioOverview('Website').subscribe((res) => {
      expect(res.summary.totalProjects).toBe(1);
      expect(res.projects.length).toBe(1);
      expect(res.projects[0].project.projectName).toBe('Website Development Project');
    });

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/projects?includeProgress=true&search=Website`
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      success: true,
      summary: {
        totalProjects: 1,
        activeProjects: 1,
        overallPlannedProgress: 50,
        overallActualProgress: 60,
        overallVariance: 10,
        projectsBehindSchedule: 0,
        projectsAheadOfSchedule: 1,
        projectsOnTrack: 0,
        projectsNotApplicable: 0
      },
      data: [
        {
          project: {
            projectId: 'proj-1',
            projectName: 'Website Development Project',
            description: 'Demo',
            timezone: 'UTC',
            startDate: '2026-12-01',
            endDate: '2026-12-31',
            createdAt: '2026-12-01T00:00:00Z',
            updatedAt: '2026-12-01T00:00:00Z'
          },
          progress: {
            calculationDate: '2026-12-16',
            plannedProgress: 50,
            actualProgress: 60,
            progressVariance: 10,
            scheduleIndicator: 'AHEAD_OF_SCHEDULE',
            totalTaskCount: 3,
            leafTaskCount: 1,
            completedLeafTaskCount: 0,
            behindScheduleLeafTaskCount: 0
          }
        }
      ]
    });
  });

  it('updates leaf task progress via PATCH and surfaces API error messages cleanly', () => {
    service
      .updateLeafProgress('proj-1', 'task-1', { activePercentage: 75, status: 'IN_PROGRESS' })
      .subscribe((res) => {
        expect(res.task.activePercentage).toBe(75);
        expect(res.projectProgress.actualProgress).toBe(75);
      });

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/projects/proj-1/tasks/task-1/progress`
    );
    expect(req.request.method).toBe('PATCH');
    req.flush({
      success: true,
      data: {
        task: { taskId: 'task-1', activePercentage: 75, status: 'IN_PROGRESS' },
        taskProgress: null,
        projectProgress: {
          plannedProgress: 50,
          actualProgress: 75,
          progressVariance: 25,
          scheduleIndicator: 'AHEAD_OF_SCHEDULE'
        }
      }
    });

    let capturedError = '';
    service.createProject({ projectName: '' }).subscribe({
      error: (err: Error) => {
        capturedError = err.message;
      }
    });

    const errReq = httpMock.expectOne(`${environment.apiBaseUrl}/projects`);
    errReq.flush(
      { success: false, error: { code: 'VALIDATION_ERROR', message: 'projectName is required' } },
      { status: 400, statusText: 'Bad Request' }
    );
    expect(capturedError).toBe('projectName is required');
  });
});
