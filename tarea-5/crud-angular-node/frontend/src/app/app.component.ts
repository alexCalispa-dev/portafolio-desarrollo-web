import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from './core/auth.service';
import { NotificationService } from './core/notification.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
})
export class AppComponent {
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected logout(): void {
    // Aunque falle la llamada, la sesión local se limpia (finalize en el servicio)
    this.auth.logout().subscribe({
      complete: () => this.salir(),
      error: () => this.salir(),
    });
  }

  private salir(): void {
    this.notifications.show('info', 'Sesión cerrada correctamente.');
    this.router.navigate(['/login']);
  }
}
