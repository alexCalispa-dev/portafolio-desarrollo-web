import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';

import { NotificationService } from '../../core/notification.service';
import { ClienteFormComponent } from './cliente-form.component';

describe('ClienteFormComponent', () => {
  let fixture: ComponentFixture<ClienteFormComponent>;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  function crear(id: string | null = null, adminPatients = false): void {
    TestBed.configureTestingModule({
      imports: [ClienteFormComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(id ? { id } : {}),
              data: { adminPatients },
            },
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ClienteFormComponent);
    fixture.detectChanges();
  }

  const el = (css: string) => fixture.nativeElement.querySelector(css) as HTMLElement | null;
  const boton = () => el('button[type=submit]') as HTMLButtonElement;

  function escribir(valores: Record<string, string>): void {
    for (const [id, valor] of Object.entries(valores)) {
      const input = el('#' + id) as HTMLInputElement;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    }
    fixture.detectChanges();
  }

  const validos = { nombres: 'Ana', apellidos: 'Torres', cedula: '1712345678', email: 'ana@mail.com' };

  afterEach(() => http.verify());

  it('modo "nuevo": título correcto y botón deshabilitado hasta completar lo obligatorio', () => {
    crear();
    expect(el('h1')?.textContent).toContain('Nuevo paciente');
    expect(boton().disabled).toBe(true);

    escribir(validos);
    expect(boton().disabled).toBe(false);
  });

  it('todos los campos tienen su etiqueta asociada (accesibilidad)', () => {
    crear();
    for (const id of ['nombres', 'apellidos', 'cedula', 'email', 'telefono', 'ciudad']) {
      expect(el(`label[for=${id}]`), `label de ${id}`).not.toBeNull();
    }
  });

  it('muestra mensajes claros por campo', () => {
    crear();
    escribir({ nombres: '', cedula: '123', email: 'xx', telefono: 'abc' });

    expect(el('#nombres-error')?.textContent).toContain('obligatorio');
    expect(el('#cedula-error')?.textContent).toContain('10 dígitos');
    expect(el('#email-error')?.textContent).toContain('correo válido');
    expect(el('#telefono-error')?.textContent).toContain('8 y 10 dígitos');
  });

  it('inserta el registro: envía POST /api/clientes y vuelve a la tabla', () => {
    crear();
    escribir({ ...validos, ciudad: 'Quito' });
    boton().click();

    const req = http.expectOne('/api/clientes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ ...validos, telefono: '', ciudad: 'Quito' });
    req.flush({ data: { id: 9, ...validos, telefono: null, ciudad: 'Quito', creado_en: '' } }, { status: 201, statusText: 'Created' });

    expect(navigate).toHaveBeenCalledWith(['/clientes']);
    expect(TestBed.inject(NotificationService).current()?.text).toContain('creado');
  });

  it('el formulario administrativo vuelve al módulo de pacientes', () => {
    crear(null, true);
    escribir({ ...validos, ciudad: 'Quito' });
    boton().click();

    http.expectOne('/api/clientes').flush({
      data: { id: 9, ...validos, telefono: null, ciudad: 'Quito', creado_en: '' },
    }, { status: 201, statusText: 'Created' });

    expect(navigate).toHaveBeenCalledWith(['/admin/pacientes']);
  });

  it('muestra el error del servidor en el campo (cédula duplicada, 409)', () => {
    crear();
    escribir(validos);
    boton().click();

    http.expectOne('/api/clientes').flush(
      { error: { code: 'CONFLICT', message: 'Ya existe', details: { fields: { cedula: 'Ya existe un cliente con esa cédula' } } } },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(el('#cedula-error')?.textContent).toContain('Ya existe un cliente con esa cédula');
    expect(navigate).not.toHaveBeenCalled();
    expect(boton().disabled).toBe(true);   // sigue inválido hasta que corrija la cédula
  });

  it('modo "editar": carga los datos del cliente y envía PUT', () => {
    crear('7');
    http.expectOne('/api/clientes/7').flush({ data: { id: 7, ...validos, telefono: '0991234567', ciudad: 'Cuenca', creado_en: '' } });
    fixture.detectChanges();

    expect(el('h1')?.textContent).toContain('Editar paciente');
    expect((el('#nombres') as HTMLInputElement).value).toBe('Ana');
    expect((el('#ciudad') as HTMLInputElement).value).toBe('Cuenca');

    escribir({ nombres: 'Ana María' });
    boton().click();
    const req = http.expectOne('/api/clientes/7');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.nombres).toBe('Ana María');
    req.flush({ data: { id: 7, ...validos, nombres: 'Ana María', telefono: '0991234567', ciudad: 'Cuenca', creado_en: '' } });

    expect(navigate).toHaveBeenCalledWith(['/clientes']);
  });

  it('modo "editar": si el cliente no existe vuelve a la lista', () => {
    crear('999');
    http.expectOne('/api/clientes/999').flush({ error: { code: 'NOT_FOUND' } }, { status: 404, statusText: 'Not Found' });

    expect(navigate).toHaveBeenCalledWith(['/clientes']);
    expect(TestBed.inject(NotificationService).current()?.type).toBe('danger');
  });
});
