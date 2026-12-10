import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, tap } from 'rxjs';

import { API_URL } from '../../core/api.config';
import { parseApiError } from '../../core/api-error';
import { Factura, FacturaInput } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class FacturasStore {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/facturas`;

  private readonly _facturas = signal<Factura[]>([]);
  readonly facturas = this._facturas.asReadonly();
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<{ data: Factura[] }>(this.url).subscribe({
      next: (res) => {
        this._facturas.set(res.data);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(parseApiError(e).message);
        this.loading.set(false);
      },
    });
  }

  create(input: FacturaInput): Observable<Factura> {
    this.saving.set(true);
    this.error.set(null);
    return this.http.post<{ data: Factura }>(this.url, input).pipe(
      map((res) => res.data),
      tap((factura) => this._facturas.update((lista) => [factura, ...lista].slice(0, 50))),
      finalize(() => this.saving.set(false)),
    );
  }
}
