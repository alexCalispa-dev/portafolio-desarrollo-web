import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';
import { ClientesStore } from '../clientes/clientes.store';
import { PacientesComponent } from './pacientes.component';

describe('PacientesComponent', () => {
  it('usa la lista de clientes en modo administrativo', async () => {
    const store = {
      clientes: signal([]),
      loading: signal(false),
      error: signal(null),
      load: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [PacientesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ClientesStore, useValue: store },
        { provide: AuthService, useValue: { isAdmin: signal(true) } },
        { provide: NotificationService, useValue: {} },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PacientesComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pacientes');
    expect(fixture.nativeElement.textContent).toContain('Incluir pacientes inactivos');
    expect(store.load).toHaveBeenCalledWith(false);
  });
});
