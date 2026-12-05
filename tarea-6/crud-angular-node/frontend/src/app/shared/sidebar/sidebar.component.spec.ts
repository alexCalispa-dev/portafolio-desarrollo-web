import { computed, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/auth.service';
import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent', () => {
  function renderizar(esAdminPrincipal: boolean): HTMLElement {
    const user = signal({
      id: esAdminPrincipal ? 1 : 2,
      nombre: 'Usuario de prueba',
      email: 'usuario@demo.com',
      rol: esAdminPrincipal ? 'admin' as const : 'usuario' as const,
      esAdminPrincipal,
    });

    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: user.asReadonly(),
            isAdmin: computed(() => user()?.esAdminPrincipal === true),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra Pacientes y oculta Clientes para usuarios normales', () => {
    const element = renderizar(false);
    const links = Array.from(element.querySelectorAll('nav a')).map((link) => link.textContent?.trim());

    expect(links).toEqual(['Pacientes']);
    expect(element.textContent).not.toContain('Clientes');
  });

  it('muestra los módulos administrativos en el menú lateral', () => {
    const element = renderizar(true);
    const links = Array.from(element.querySelectorAll('nav a')).map((link) => link.textContent?.trim());

    expect(links).toEqual(['Pacientes', 'Citas', 'Reportes']);
    expect(element.textContent).not.toContain('Clientes');
  });
});
