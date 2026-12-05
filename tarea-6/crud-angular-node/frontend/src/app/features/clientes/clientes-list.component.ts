import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';

import { parseApiError } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { Cliente } from '../../core/models';
import { ClientesStore } from './clientes.store';

@Component({
  selector: 'app-clientes-list',
  imports: [RouterLink],
  templateUrl: './clientes-list.component.html',
  styleUrl: './clientes-list.component.css',
})
export class ClientesListComponent implements OnInit {
  @Input() administrative = false;

  protected readonly store = inject(ClientesStore);
  protected readonly auth = inject(AuthService);

  protected readonly filtro = signal('');
  protected readonly mostrarInactivos = signal(false);

  /** Lista filtrada por lo que escribe el usuario en el buscador. */
  protected readonly visibles = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    if (!texto) return this.store.clientes();
    return this.store
      .clientes()
      .filter((c) => `${c.nombres} ${c.apellidos} ${c.cedula} ${c.email} ${c.ciudad ?? ''}`.toLowerCase().includes(texto));
  });

  ngOnInit(): void {
    this.store.load(this.administrative && this.mostrarInactivos());
  }

  protected buscar(event: Event): void {
    this.filtro.set((event.target as HTMLInputElement).value);
  }

  protected eliminar(cliente: Cliente): void {
    void Swal.fire({
      title: '¿Desactivar paciente?',
      text: `${cliente.nombres} ${cliente.apellidos} dejará de aparecer en la lista activa. Podrá reactivarse desde Administración.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
    }).then((resultado) => {
      if (!resultado.isConfirmed) return;
      this.store.remove(cliente.id).subscribe({
        next: () => void Swal.fire('Paciente desactivado', 'El registro se conservó y puede reactivarse.', 'success'),
        error: (e) => this.mostrarError(e),
      });
    });
  }

  protected cambiarVisibilidad(event: Event): void {
    this.mostrarInactivos.set((event.target as HTMLInputElement).checked);
    this.store.load(this.administrative && this.mostrarInactivos());
  }

  protected cambiarEstado(cliente: Cliente, event: Event): void {
    const control = event.target as HTMLInputElement;
    const estado: 0 | 1 = control.checked ? 1 : 0;
    const restaurarEstado = () => {
      control.checked = cliente.estado === 1;
    };
    const accion = estado === 1 ? 'reactivar' : 'desactivar';
    void Swal.fire({
      title: `¿Desea ${accion} este paciente?`,
      text: `${cliente.nombres} ${cliente.apellidos}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: estado === 1 ? 'Sí, reactivar' : 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
    }).then((resultado) => {
      if (!resultado.isConfirmed) {
        restaurarEstado();
        return;
      }
      this.store.setEstado(cliente.id, estado).subscribe({
        next: () =>
          void Swal.fire(
            estado === 1 ? 'Paciente reactivado' : 'Paciente desactivado',
            'El estado se actualizó correctamente.',
            'success',
          ),
        error: (e) => {
          restaurarEstado();
          this.mostrarError(e);
        },
      });
    });
  }

  private mostrarError(error: unknown): void {
    const err = parseApiError(error);
    if (err.status !== 401) {
      void Swal.fire('No se pudo completar la acción', err.message, 'error');
    }
  }
}
