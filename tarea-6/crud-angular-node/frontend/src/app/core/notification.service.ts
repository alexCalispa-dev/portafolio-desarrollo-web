import { Injectable, signal } from '@angular/core';

export interface Notification {
  type: 'success' | 'danger' | 'warning' | 'info';
  text: string;
}

/** Mensajes globales (por ejemplo "Cliente creado") que se muestran arriba de la pantalla. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _current = signal<Notification | null>(null);
  readonly current = this._current.asReadonly();
  private timer: ReturnType<typeof setTimeout> | null = null;

  show(type: Notification['type'], text: string): void {
    this._current.set({ type, text });
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.clear(), 6000);
  }

  clear(): void {
    this._current.set(null);
  }
}
