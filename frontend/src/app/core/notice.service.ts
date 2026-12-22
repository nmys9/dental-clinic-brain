import { Injectable, signal } from '@angular/core';

/** Shows a success message that stays visible after moving to another page. */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  readonly message = signal<string | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(message: string): void {
    clearTimeout(this.timer);
    this.message.set(message);
    this.timer = setTimeout(() => this.message.set(null), 5000);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.message.set(null);
  }
}
