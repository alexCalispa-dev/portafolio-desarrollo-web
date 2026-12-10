import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable } from 'rxjs';

import { adminGuard, authGuard, guestGuard } from './auth.guard';

describe('guards de ruta', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => httpMock.verify());

  function ejecutar(guard: typeof authGuard, url = '/clientes'): Observable<boolean | UrlTree> {
    return TestBed.runInInjectionContext(
      () => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot) as Observable<boolean | UrlTree>,
    );
  }

  it('authGuard deja pasar si hay sesión', () => {
    let resultado: boolean | UrlTree | undefined;
    ejecutar(authGuard).subscribe((r) => (resultado = r));
    httpMock.expectOne('/api/auth/me').flush({
      user: { id: 1, nombre: 'A', email: 'a@a.com', rol: 'admin', esAdminPrincipal: true },
    });
    expect(resultado).toBe(true);
  });

  it('authGuard redirige al login (con returnUrl) si NO hay sesión', () => {
    let resultado: boolean | UrlTree | undefined;
    ejecutar(authGuard, '/clientes/nuevo').subscribe((r) => (resultado = r));
    httpMock.expectOne('/api/auth/me').flush({ error: { code: 'UNAUTHENTICATED' } }, { status: 401, statusText: 'Unauthorized' });

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/login?returnUrl=%2Fclientes%2Fnuevo');
  });

  it('guestGuard manda a /clientes si ya hay sesión', () => {
    let resultado: boolean | UrlTree | undefined;
    ejecutar(guestGuard, '/login').subscribe((r) => (resultado = r));
    httpMock.expectOne('/api/auth/me').flush({
      user: { id: 1, nombre: 'A', email: 'a@a.com', rol: 'admin', esAdminPrincipal: true },
    });
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/admin');
  });

  it('guestGuard deja ver el login si no hay sesión', () => {
    let resultado: boolean | UrlTree | undefined;
    ejecutar(guestGuard, '/login').subscribe((r) => (resultado = r));
    httpMock.expectOne('/api/auth/me').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(resultado).toBe(true);
  });

  it('adminGuard rechaza una sesión que no es la cuenta principal', () => {
    let resultado: boolean | UrlTree | undefined;
    ejecutar(adminGuard, '/admin').subscribe((r) => (resultado = r));
    httpMock.expectOne('/api/auth/me').flush({
      user: { id: 2, nombre: 'U', email: 'u@a.com', rol: 'admin', esAdminPrincipal: false },
    });
    expect(router.serializeUrl(resultado as UrlTree)).toBe('/clientes');
  });
});
