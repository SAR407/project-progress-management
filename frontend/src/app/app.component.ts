import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterModule, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterModule, MatToolbarModule, MatIconModule, MatButtonModule],
  template: `
    <mat-toolbar class="top-navbar">
      <a class="brand" routerLink="/">
        <span class="brand-icon-wrap">
          <mat-icon>analytics</mat-icon>
        </span>
        <span class="brand-text">
          <strong>Duration Progress</strong>
          <small>Project Control Suite</small>
        </span>
      </a>

      <span class="spacer"></span>

      <nav class="nav-links">
        <a mat-button routerLink="/" routerLinkActive="active-nav" [routerLinkActiveOptions]="{ exact: true }">
          <mat-icon>dashboard</mat-icon>
          Dashboard
        </a>
      </nav>
    </mat-toolbar>

    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .top-navbar {
      background: #0f172a;
      color: #f8fafc;
      padding: 0 28px;
      height: 62px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      color: inherit;
      text-decoration: none;
    }
    .brand-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: #2563eb;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.15;
    }
    .brand-text strong {
      font-size: 15px;
      font-weight: 700;
    }
    .brand-text small {
      font-size: 11px;
      color: #94a3b8;
    }
    .spacer {
      flex: 1;
    }
    .nav-links a {
      color: #e2e8f0;
    }
    .active-nav {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff !important;
    }
  `]
})
export class AppComponent {}
