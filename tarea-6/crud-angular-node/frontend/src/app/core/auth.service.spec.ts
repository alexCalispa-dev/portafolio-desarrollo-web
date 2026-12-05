import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from './auth.service';
import { User } from './models';

const admin: User = { id: 1, nombre: 'Admin', email: 'admin@demo.com', rol: 'admin', esAdminPrincipal: true };
const normal: User = {
  id: 2,
  nombre: 'Usuario',
  email: 'usuario@demo.com',
  rol: 'usuario',
  esAdminPrincipal: false,
};

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login correcto guarda el usuario y detecta al administrador', () => {
    auth.login('admin@demo.com', 'x').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'admin@demo.com', password: 'x' });
    req.flush({ user: admin });

    expect(auth.user()).toEqual(admin);
    expect(auth.isAdmin()).toBe(true);
  });

  it('un usuario normal no es administrador', () => {
    auth.login('usuario@demo.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ user: normal });
    expect(auth.isAdmin()).toBe(false);
  });

  it('login con credenciales inválidas NO guarda usuario', () => {
    let status = 0;
    auth.login('a@a.com', 'mala').subscribe({ error: (e) => (status = e.status) });
    http.expectOne('/api/auth/login').flush({ error: { code: 'INVALID_CREDENTIALS' } }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.user()).toBeNull();
  });

  it('logout limpia el usuario', () => {
    auth.login('admin@demo.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ user: admin });

    auth.logout().subscribe();
    http.expectOne('/api/auth/logout').flush({ message: 'ok' });
    expect(auth.user()).toBeNull();
  });

  it('logout limpia el usuario aunque el servidor falle', () => {
    auth.login('admin@demo.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ user: admin });

    auth.logout().subscribe({ error: () => undefined });
    http.expectOne('/api/auth/logout').flush({}, { status: 500, statusText: 'Error' });
    expect(auth.user()).toBeNull();
  });

  it('checkSession consulta /auth/me y guarda el usuario', () => {
    let resultado: boolean | undefined;
    auth.checkSession().subscribe((ok) => (resultado = ok));
    http.expectOne('/api/auth/me').flush({ user: admin });

    expect(resultado).toBe(true);
    expect(auth.user()).toEqual(admin);
  });

  it('checkSession devuelve false si no hay sesión (401)', () => {
    let resultado: boolean | undefined;
    auth.checkSession().subscribe((ok) => (resultado = ok));
    http.expectOne('/api/auth/me').flush({ error: { code: 'UNAUTHENTICATED' } }, { status: 401, statusText: 'Unauthorized' });
    expect(resultado).toBe(false);
  });

  it('checkSession no vuelve a consultar al servidor si ya hay usuario', () => {
    auth.login('admin@demo.com', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ user: admin });

    let resultado: boolean | undefined;
    auth.checkSession().subscribe((ok) => (resultado = ok));
    expect(resultado).toBe(true);   // sin ninguna petición HTTP nueva (http.verify lo comprueba)
  });
});
