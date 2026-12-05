import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Cliente, ClienteInput } from '../../core/models';
import { ClientesStore } from './clientes.store';

const ana: Cliente = {
  id: 1,
  nombres: 'Ana',
  apellidos: 'Torres',
  cedula: '1712345678',
  email: 'ana@mail.com',
  telefono: null,
  ciudad: 'Quito',
  estado: 1,
  creado_en: '',
};
const luis: Cliente = { ...ana, id: 2, nombres: 'Luis', cedula: '0923456789' };
const entrada: ClienteInput = { nombres: 'Nuevo', apellidos: 'Cliente', cedula: '1111111111', email: 'n@mail.com', telefono: '', ciudad: '' };

describe('ClientesStore', () => {
  let store: ClientesStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ClientesStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('load() llena la tabla con los clientes del servidor', () => {
    store.load();
    expect(store.loading()).toBe(true);
    http.expectOne('/api/clientes').flush({ data: [ana, luis] });

    expect(store.clientes()).toEqual([ana, luis]);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('load() guarda un mensaje si el servidor falla', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } }, { status: 500, statusText: 'Error' });

    expect(store.error()).toBe('Error interno del servidor');
    expect(store.loading()).toBe(false);
  });

  it('load() avisa cuando no hay conexión con el servidor', () => {
    store.load();
    http.expectOne('/api/clientes').error(new ProgressEvent('error'));
    expect(store.error()).toContain('No se pudo conectar');
  });

  it('load(true) solicita también los clientes inactivos', () => {
    store.load(true);
    const req = http.expectOne('/api/clientes?incluirInactivos=true');
    req.flush({ data: [{ ...ana, estado: 0 }] });
    expect(store.clientes()[0].estado).toBe(0);
  });

  it('create() inserta el registro y lo agrega al inicio de la tabla', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ data: [ana] });

    store.create(entrada).subscribe();
    const req = http.expectOne('/api/clientes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(entrada);
    req.flush({ data: luis }, { status: 201, statusText: 'Created' });

    expect(store.clientes().map((c) => c.id)).toEqual([2, 1]);
  });

  it('update() reemplaza el registro en la tabla', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ data: [ana, luis] });

    store.update(1, entrada).subscribe();
    const req = http.expectOne('/api/clientes/1');
    expect(req.request.method).toBe('PUT');
    req.flush({ data: { ...ana, nombres: 'Editado' } });

    expect(store.clientes().find((c) => c.id === 1)?.nombres).toBe('Editado');
    expect(store.clientes().length).toBe(2);
  });

  it('remove() quita el registro de la tabla', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ data: [ana, luis] });

    store.remove(1).subscribe();
    const req = http.expectOne('/api/clientes/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(store.clientes().map((c) => c.id)).toEqual([2]);
  });

  it('si el servidor rechaza el borrado (403) el registro permanece', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ data: [ana] });

    store.remove(1).subscribe({ error: () => undefined });
    http.expectOne('/api/clientes/1').flush({ error: { code: 'FORBIDDEN' } }, { status: 403, statusText: 'Forbidden' });

    expect(store.clientes().length).toBe(1);
  });

  it('setEstado() actualiza el estado y retira inactivos de la lista normal', () => {
    store.load();
    http.expectOne('/api/clientes').flush({ data: [ana] });

    store.setEstado(1, 0).subscribe();
    const req = http.expectOne('/api/clientes/1/estado');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ estado: 0 });
    req.flush({ data: { ...ana, estado: 0 } });

    expect(store.clientes()).toEqual([]);
  });
});
