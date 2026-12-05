import { Component, computed, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../core/auth.service';

interface NavigationItem {
  label: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  protected readonly auth = inject(AuthService);
  protected readonly logoutRequested = output<void>();

  protected readonly homeRoute = computed(() => (this.auth.isAdmin() ? '/admin/pacientes' : '/clientes'));
  protected readonly navigationItems = computed<NavigationItem[]>(() =>
    this.auth.isAdmin()
      ? [
          { label: 'Pacientes', route: '/admin/pacientes' },
          { label: 'Citas', route: '/admin/citas' },
          { label: 'Reportes', route: '/admin/reportes' },
        ]
      : [{ label: 'Pacientes', route: '/clientes' }],
  );
}
