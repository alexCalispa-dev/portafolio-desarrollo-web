import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { parseApiError } from '../../core/api-error';
import { Cliente, ClienteInput } from '../../core/models';

/**
 * Estado centralizado de los clientes (signals).
 * Los componentes solo leen estas señales y llaman a los métodos de aquí.
 */
@Injectable({ providedIn: 'root' })
export class ClientesStore {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/clientes`;

  private readonly _clientes = signal<Cliente[]>([]);
  private readonly _incluirInactivos = signal(false);
  readonly clientes = this._clientes.asReadonly();
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** Llena la tabla con los clientes del servidor. */
  load(incluirInactivos = false): void {
    this.loading.set(true);
    this.error.set(null);
    this._incluirInactivos.set(incluirInactivos);
    const url = incluirInactivos ? `${this.url}?incluirInactivos=true` : this.url;
    this.http.get<{ data: Cliente[] }>(url).subscribe({
      next: (res) => {
        this._clientes.set(res.data);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(parseApiError(e).message);
        this.loading.set(false);
      },
    });
  }

  get(id: number): Observable<Cliente> {
    return this.http.get<{ data: Cliente }>(`${this.url}/${id}`).pipe(map((res) => res.data));
  }

  /** Inserta un registro nuevo y lo agrega al inicio de la tabla. */
  create(input: ClienteInput): Observable<Cliente> {
    return this.http.post<{ data: Cliente }>(this.url, input).pipe(
      map((res) => res.data),
      tap((cliente) => this._clientes.update((lista) => [cliente, ...lista])),
    );
  }

  update(id: number, input: ClienteInput): Observable<Cliente> {
    return this.http.put<{ data: Cliente }>(`${this.url}/${id}`, input).pipe(
      map((res) => res.data),
      tap((cliente) => this._clientes.update((lista) => lista.map((c) => (c.id === id ? cliente : c)))),
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(
      tap(() => this._clientes.update((lista) => lista.filter((c) => c.id !== id))),
    );
  }

  setEstado(id: number, estado: 0 | 1): Observable<Cliente> {
    return this.http.put<{ data: Cliente }>(`${this.url}/${id}/estado`, { estado }).pipe(
      map((res) => res.data),
      tap((cliente) =>
        this._clientes.update((lista) => {
          const actualizada = lista.map((actual) => (actual.id === id ? cliente : actual));
          return this._incluirInactivos() ? actualizada : actualizada.filter((actual) => actual.estado === 1);
        }),
      ),
    );
  }
}
