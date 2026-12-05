import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  function crear(queryParams: Record<string, string> = {}): void {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    http.expectOne('/api/auth/csrf').flush({ csrfToken: 't' });   // al abrir pide el token CSRF
    fixture.detectChanges();
  }

  const el = (css: string) => fixture.nativeElement.querySelector(css) as HTMLElement | null;
  const boton = () => el('button[type=submit]') as HTMLButtonElement;

  function escribir(email: string, password: string): void {
    for (const [id, valor] of [['#email', email], ['#password', password]]) {
      const input = el(id!) as HTMLInputElement;
      input.value = valor!;
      input.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('el botón está deshabilitado mientras el formulario es inválido', () => {
    crear();
    expect(boton().disabled).toBe(true);

    escribir('no-es-correo', '123');
    expect(boton().disabled).toBe(true);

    escribir('admin@demo.com', '123');
    expect(boton().disabled).toBe(false);
  });

  it('los campos tienen etiquetas asociadas (accesibilidad)', () => {
    crear();
    expect(el('label[for=email]')).not.toBeNull();
    expect(el('label[for=password]')).not.toBeNull();
  });

  it('muestra el mensaje de error cuando el correo es inválido', () => {
    crear();
    const email = el('#email') as HTMLInputElement;
    email.value = 'xx';
    email.dispatchEvent(new Event('input'));
    email.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(el('#email-error')?.textContent).toContain('correo válido');
    expect(email.getAttribute('aria-invalid')).toBe('true');
  });

  it('credenciales inválidas (401): muestra el error y vacía la contraseña', () => {
    crear();
    escribir('admin@demo.com', 'mala');
    boton().click();

    http.expectOne('/api/auth/login').flush(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Correo o contraseña incorrectos' } },
      { status: 401, statusText: 'Unauthorized' },
    );
    fixture.detectChanges();

    expect(el('.alert-danger')?.textContent).toContain('Correo o contraseña incorrectos');
    expect((el('#password') as HTMLInputElement).value).toBe('');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('demasiados intentos (429): muestra la cuenta regresiva y bloquea el botón', () => {
    crear();
    escribir('admin@demo.com', 'x');
    boton().click();

    http.expectOne('/api/auth/login').flush(
      { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Demasiados intentos', details: { retryAfter: 900 } } },
      { status: 429, statusText: 'Too Many Requests' },
    );
    fixture.detectChanges();

    expect(el('.alert-danger')?.textContent).toContain('15:00');
    escribir('admin@demo.com', 'otra');
    expect(boton().disabled).toBe(true);
  });

  it('sin conexión: informa que el servidor no responde', () => {
    crear();
    escribir('admin@demo.com', 'x');
    boton().click();
    http.expectOne('/api/auth/login').error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(el('.alert-danger')?.textContent).toContain('No se pudo conectar');
  });

  it('login correcto: navega a la ruta que el usuario quería abrir', () => {
    crear({ returnUrl: '/clientes/nuevo' });
    escribir('admin@demo.com', 'Admin123!');
    boton().click();

    http.expectOne('/api/auth/login').flush({
      user: { id: 1, nombre: 'Admin', email: 'admin@demo.com', rol: 'admin', esAdminPrincipal: true },
    });
    expect(navigateByUrl).toHaveBeenCalledWith('/clientes/nuevo');
  });

  it('ignora un returnUrl externo (evita redirecciones a otros sitios)', () => {
    crear({ returnUrl: '//sitio-malo.com' });
    escribir('admin@demo.com', 'Admin123!');
    boton().click();

    http.expectOne('/api/auth/login').flush({
      user: { id: 1, nombre: 'Admin', email: 'admin@demo.com', rol: 'admin', esAdminPrincipal: true },
    });
    expect(navigateByUrl).toHaveBeenCalledWith('/admin');
  });

  it('avisa cuando se llega por una sesión expirada', () => {
    crear({ reason: 'expired' });
    expect(el('.alert-warning')?.textContent).toContain('expiró');
  });
});
