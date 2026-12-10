import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Factura, FacturaInput } from '../../core/models';
import { FacturasStore } from './facturas.store';

const factura: Factura = {
  id: 1,
  referencia: 'INT-000001',
  cliente_id: 1,
  cliente_nombres: 'Ana',
  cliente_apellidos: 'Torres',
  cliente_cedula: '1712345678',
  cliente_email: 'ana@mail.com',
  cliente_telefono: null,
  cliente_ciudad: 'Quito',
  concepto: 'Consulta',
  cantidad: 2,
  precio_unitario: 12.5,
  subtotal: 25,
  creado_en: '2026-12-10 10:00:00',
};
const entrada: FacturaInput = {
  cliente_id: 1,
  concepto: 'Consulta',
  cantidad: 2,
  precio_unitario: 12.5,
};

describe('FacturasStore', () => {
  let store: FacturasStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(FacturasStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carga las facturas guardadas', () => {
    store.load();
    expect(store.loading()).toBe(true);
    http.expectOne('/api/facturas').flush({ data: [factura] });

    expect(store.facturas()).toEqual([factura]);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('guarda una factura y la agrega al inicio del historial', () => {
    store.create(entrada).subscribe();
    const request = http.expectOne('/api/facturas');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(entrada);
    expect(store.saving()).toBe(true);
    request.flush({ data: factura }, { status: 201, statusText: 'Created' });

    expect(store.facturas()).toEqual([factura]);
    expect(store.saving()).toBe(false);
  });
});
