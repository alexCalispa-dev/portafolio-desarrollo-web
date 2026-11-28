import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { parseApiError } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { Cliente } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { ClientesStore } from './clientes.store';

@Component({
  selector: 'app-clientes-list',
  imports: [RouterLink],
  templateUrl: './clientes-list.component.html',
})
export class ClientesListComponent implements OnInit {
  protected readonly store = inject(ClientesStore);
  protected readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly filtro = signal('');

  /** Lista filtrada por lo que escribe el usuario en el buscador. */
  protected readonly visibles = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) return this.store.clientes();
    return this.store
      .clientes()
      .filter((c) => `${c.nombres} ${c.apellidos} ${c.cedula} ${c.email} ${c.ciudad ?? ''}`.toLowerCase().includes(texto));
  });

  ngOnInit(): void {
    this.store.load();
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
  }

  protected eliminar(cliente: Cliente): void {
    if (!window.confirm(`¿Eliminar a ${cliente.nombres} ${cliente.apellidos}? Esta acción no se puede deshacer.`)) {
      return;
    }
    this.store.remove(cliente.id).subscribe({
      next: () => this.notifications.show('success', 'Cliente eliminado correctamente.'),
      error: (e) => {
        const err = parseApiError(e);
        // 401 lo maneja el interceptor (redirige al login)
        if (err.status !== 401) this.notifications.show('danger', err.message);
      },
    });
  }
}
