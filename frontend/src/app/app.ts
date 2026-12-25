import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NoticeService } from './core/notice.service';
import { ThemeService } from './core/theme.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  template: `
    <header>
      <div class="bar">
        <a class="brand" routerLink="/patients">Dental Clinic</a>
        <nav aria-label="Main">
          <a routerLink="/patients" routerLinkActive="active" ariaCurrentWhenActive="page">Patients</a>
          <a routerLink="/doctors" routerLinkActive="active" ariaCurrentWhenActive="page">Doctors</a>
          <a routerLink="/treatments" routerLinkActive="active" ariaCurrentWhenActive="page">Treatments</a>
          <a routerLink="/treatment-plans" routerLinkActive="active" ariaCurrentWhenActive="page">Treatment Plans</a>
        </nav>
        <button type="button" class="button quiet" (click)="theme.toggle()">
          {{ theme.theme() === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
      </div>
    </header>
    <main><router-outlet /></main>
    <div class="notice-area" role="status">
      @if (notice.message(); as message) {
        <div class="notice">
          <span>{{ message }}</span>
          <button type="button" (click)="notice.dismiss()">Dismiss</button>
        </div>
      }
    </div>
  `,
  styles: `
    header { background: var(--surface); border-bottom: 1px solid var(--line); }
    .bar {
      max-width: 64rem; margin: auto; padding: 0.625rem 1.25rem;
      display: flex; align-items: center; gap: 1.5rem;
    }
    .brand { font-weight: 700; font-size: 1.0625rem; color: var(--ink); text-decoration: none; white-space: nowrap; }
    nav { flex: 1; display: flex; gap: 1.25rem; }
    nav a { color: var(--muted); text-decoration: none; padding: 0.5rem 0; border-bottom: 2px solid transparent; }
    nav a.active { color: var(--ink); border-color: var(--accent); }
    main { max-width: 64rem; margin: auto; padding: 2rem 1.25rem 6rem; }
    .notice-area { position: fixed; inset: auto 1rem 1rem; display: grid; justify-items: center; pointer-events: none; }
    .notice {
      pointer-events: auto; display: flex; gap: 1.25rem; align-items: center;
      background: var(--ink); color: var(--page); padding: 0.75rem 1.125rem; border-radius: var(--radius);
    }
    .notice button {
      background: none; border: 0; color: inherit; font: inherit; text-decoration: underline;
      cursor: pointer; padding: 0.25rem;
    }
  `,
})
export class App {
  protected readonly theme = inject(ThemeService);
  protected readonly notice = inject(NoticeService);
}
