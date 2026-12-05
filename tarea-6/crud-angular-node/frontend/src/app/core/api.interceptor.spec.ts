import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { apiInterceptor } from './api.interceptor';
import { AuthService } from './auth.service';
import { User } from './models';

const admin: User = {
  id: 1,
  nombre: 'Admin',
  email: 'admin@demo.com',
  rol: 'admin',
  esAdminPrincipal: true,
};
const sinPermiso = { status: 401, statusText: 'Unauthorized' };

describe('apiInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([apiInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => httpMock.verify());

  function iniciarSesion(): void {
    auth.login('admin@demo.com', 'x').subscribe();
    httpMock.expectOne('/api/auth/login').flush({ user: admin });
  }

  it('envía las cookies en todas las peticiones (withCredentials)', () => {
    http.get('/api/clientes').subscribe();
    expect(httpMock.expectOne('/api/clientes').request.withCredentials).toBe(true);
  });

  it('401 SESSION_EXPIRED: limpia la sesión y va al login indicando que expiró', () => {
    iniciarSesion();
    http.get('/api/clientes').subscribe({ error: () => undefined });
    httpMock.expectOne('/api/clientes').flush({ error: { code: 'SESSION_EXPIRED' } }, sinPermiso);

    expect(auth.user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'expired', returnUrl: '/' } });
  });

  it('401 UNAUTHENTICATED: va al login como "no autorizado"', () => {
    http.get('/api/clientes').subscribe({ error: () => undefined });
    httpMock.expectOne('/api/clientes').flush({ error: { code: 'UNAUTHENTICATED' } }, sinPermiso);

    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'unauthorized', returnUrl: '/' } });
  });

  it('el 401 de /auth/* NO redirige (el login muestra su propio error)', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    httpMock.expectOne('/api/auth/login').flush({ error: { code: 'INVALID_CREDENTIALS' } }, sinPermiso);

    expect(navigate).not.toHaveBeenCalled();
  });

  it('403 CSRF_INVALID: pide un token nuevo y reintenta una vez', () => {
    let respuesta: unknown;
    http.post('/api/clientes', { a: 1 }).subscribe((r) => (respuesta = r));

    httpMock.expectOne('/api/clientes').flush({ error: { code: 'CSRF_INVALID' } }, { status: 403, statusText: 'Forbidden' });
    httpMock.expectOne('/api/auth/csrf').flush({ csrfToken: 'nuevo' });

    const reintento = httpMock.expectOne('/api/clientes');
    expect(reintento.request.body).toEqual({ a: 1 });
    reintento.flush({ data: { id: 5 } });

    expect(respuesta).toEqual({ data: { id: 5 } });
  });

  it('si el reintento vuelve a fallar con CSRF, no entra en un ciclo infinito', () => {
    let status = 0;
    http.post('/api/clientes', {}).subscribe({ error: (e) => (status = e.status) });

    httpMock.expectOne('/api/clientes').flush({ error: { code: 'CSRF_INVALID' } }, { status: 403, statusText: 'Forbidden' });
    httpMock.expectOne('/api/auth/csrf').flush({});
    httpMock.expectOne('/api/clientes').flush({ error: { code: 'CSRF_INVALID' } }, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);   // se entrega el error; httpMock.verify() confirma que no hubo más peticiones
  });

  it('un 403 por falta de permisos (FORBIDDEN) no se reintenta ni redirige', () => {
    let status = 0;
    http.delete('/api/clientes/1').subscribe({ error: (e) => (status = e.status) });
    httpMock.expectOne('/api/clientes/1').flush({ error: { code: 'FORBIDDEN' } }, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);
    expect(navigate).not.toHaveBeenCalled();
  });
});
