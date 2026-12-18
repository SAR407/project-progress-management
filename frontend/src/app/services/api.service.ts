import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  CreateProjectPayload,
  CreateTaskPayload,
  LeafProgressUpdateResponse,
  PortfolioOverview,
  PortfolioSummary,
  Project,
  ProjectCalendar,
  ProjectProgressResponse,
  ProjectSummaryItem,
  Task,
  TaskProgressNode,
  UpdateCalendarPayload,
  UpdateLeafProgressPayload,
  UpdateProjectPayload,
  UpdateTaskPayload
} from '../models/progress.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private readonly http: HttpClient) {}

  getHealth(): Observable<{ status: string; timestamp: string }> {
    return this.http
      .get<ApiSuccessResponse<{ status: string; timestamp: string }>>(
        `${this.baseUrl}/health`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getPortfolioOverview(search?: string, asOfDate?: string): Observable<PortfolioOverview> {
    let params = new HttpParams().set('includeProgress', 'true');
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (asOfDate && asOfDate.trim()) {
      params = params.set('asOfDate', asOfDate.trim());
    }

    return this.http
      .get<ApiSuccessResponse<ProjectSummaryItem[]>>(`${this.baseUrl}/projects`, { params })
      .pipe(
        map((res) => ({
          summary: res.summary as PortfolioSummary,
          projects: res.data
        })),
        catchError(this.handleError)
      );
  }

  getProjects(search?: string): Observable<Project[]> {
    let params = new HttpParams();
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http
      .get<ApiSuccessResponse<Project[]>>(`${this.baseUrl}/projects`, { params })
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getProject(projectId: string): Observable<Project> {
    return this.http
      .get<ApiSuccessResponse<Project>>(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}`)
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  createProject(payload: CreateProjectPayload): Observable<Project> {
    return this.http
      .post<ApiSuccessResponse<Project>>(`${this.baseUrl}/projects`, payload)
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  updateProject(projectId: string, payload: UpdateProjectPayload): Observable<Project> {
    return this.http
      .put<ApiSuccessResponse<Project>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}`,
        payload
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  deleteProject(projectId: string): Observable<{ projectId: string; deleted: boolean }> {
    return this.http
      .delete<ApiSuccessResponse<{ projectId: string; deleted: boolean }>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  finalizeAllocation(projectId: string): Observable<Project> {
    return this.http
      .post<ApiSuccessResponse<Project>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/allocation/finalize`,
        {}
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  reopenAllocation(projectId: string): Observable<Project> {
    return this.http
      .post<ApiSuccessResponse<Project>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/allocation/reopen`,
        {}
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getProjectProgress(
    projectId: string,
    asOfDate?: string | null,
    includeHierarchy = true
  ): Observable<ProjectProgressResponse> {
    let params = new HttpParams().set('includeHierarchy', String(includeHierarchy));
    if (asOfDate && asOfDate.trim()) {
      params = params.set('asOfDate', asOfDate.trim());
    }

    return this.http
      .get<ApiSuccessResponse<ProjectProgressResponse>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/progress`,
        { params }
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getProjectTasks(projectId: string): Observable<Task[]> {
    return this.http
      .get<ApiSuccessResponse<Task[]>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  createTask(projectId: string, payload: CreateTaskPayload): Observable<Task> {
    return this.http
      .post<ApiSuccessResponse<Task>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks`,
        payload
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  updateTask(projectId: string, taskId: string, payload: UpdateTaskPayload): Observable<Task> {
    return this.http
      .put<ApiSuccessResponse<Task>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`,
        payload
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  deleteTask(
    projectId: string,
    taskId: string
  ): Observable<{ taskId: string; deletedCount: number }> {
    return this.http
      .delete<ApiSuccessResponse<{ taskId: string; deletedCount: number }>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getTaskProgress(
    projectId: string,
    taskId: string,
    asOfDate?: string | null
  ): Observable<{ task: TaskProgressNode; calculationDate: string }> {
    let params = new HttpParams();
    if (asOfDate && asOfDate.trim()) {
      params = params.set('asOfDate', asOfDate.trim());
    }

    return this.http
      .get<ApiSuccessResponse<{ task: TaskProgressNode; calculationDate: string }>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/progress`,
        { params }
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  updateLeafProgress(
    projectId: string,
    taskId: string,
    payload: UpdateLeafProgressPayload,
    asOfDate?: string | null
  ): Observable<LeafProgressUpdateResponse> {
    let params = new HttpParams();
    if (asOfDate && asOfDate.trim()) {
      params = params.set('asOfDate', asOfDate.trim());
    }

    return this.http
      .patch<ApiSuccessResponse<LeafProgressUpdateResponse>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/progress`,
        payload,
        { params }
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  getCalendar(projectId: string): Observable<ProjectCalendar> {
    return this.http
      .get<ApiSuccessResponse<ProjectCalendar>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/calendar`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  updateCalendar(projectId: string, payload: UpdateCalendarPayload): Observable<ProjectCalendar> {
    return this.http
      .put<ApiSuccessResponse<ProjectCalendar>>(
        `${this.baseUrl}/projects/${encodeURIComponent(projectId)}/calendar`,
        payload
      )
      .pipe(
        map((res) => res.data),
        catchError(this.handleError)
      );
  }

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let message = 'Unable to reach the API server. Ensure the backend and Docker MongoDB are running.';

    if (error.error && typeof error.error === 'object') {
      const apiErr = error.error as Partial<ApiErrorResponse>;
      if (apiErr.error?.message) {
        message = apiErr.error.message;
      }
    } else if (typeof error.error === 'string' && error.error.trim()) {
      message = error.error;
    } else if (error.message && error.status !== 0) {
      message = error.message;
    }

    return throwError(() => new Error(message));
  };
}


