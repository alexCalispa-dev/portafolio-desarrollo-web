import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { Cliente, Factura } from '../../core/models';
import { ClientesStore } from '../clientes/clientes.store';
import { FacturacionComponent } from './facturacion.component';
import { FacturasStore } from './facturas.store';

const pacientes: Cliente[] = [
  {
    id: 1,
    nombres: 'Ana',
    apellidos: 'Torres',
    cedula: '1712345678',
    email: 'ana.torres@mail.com',
    telefono: null,
    ciudad: 'Quito',
    estado: 1,
    creado_en: '2026-01-01',
  },
  {
    id: 2,
    nombres: 'Luis',
    apellidos: 'Mendoza',
    cedula: '0923456789',
    email: 'luis@example.com',
    telefono: null,
    ciudad: 'Guayaquil',
    estado: 1,
    creado_en: '2026-01-02',
  },
  {
    id: 3,
    nombres: 'Paciente',
    apellidos: 'Inactivo',
    cedula: '0102030406',
    email: 'inactivo@example.com',
    telefono: null,
    ciudad: null,
    estado: 0,
    creado_en: '2026-01-01',
  },
];

const facturaAna: Factura = {
  id: 1,
  referencia: 'INT-000001',
  cliente_id: 1,
  cliente_nombres: 'Ana',
  cliente_apellidos: 'Torres',
  cliente_cedula: '1712345678',
  cliente_email: 'ana.torres@mail.com',
  cliente_telefono: null,
  cliente_ciudad: 'Quito',
  concepto: 'Consulta general',
  cantidad: 1,
  precio_unitario: 25,
  subtotal: 25,
  creado_en: '2026-12-10 10:00:00',
};
const facturaLuis: Factura = {
  ...facturaAna,
  id: 2,
  referencia: 'INT-000002',
  cliente_id: 2,
  cliente_nombres: 'Luis',
  cliente_apellidos: 'Mendoza',
  cliente_cedula: '0923456789',
  cliente_email: 'luis@example.com',
  cliente_ciudad: 'Guayaquil',
  concepto: 'Servicio clínico',
  precio_unitario: 40,
  subtotal: 40,
};

describe('FacturacionComponent', () => {
  const clientesStoreMock = {
    clientes: signal(pacientes),
    loading: signal(false),
    error: signal(null),
    load: () => undefined,
  };
  const facturasStoreMock = {
    facturas: signal<Factura[]>([facturaAna, facturaLuis]),
    loading: signal(false),
    saving: signal(false),
    error: signal(null),
    load: () => undefined,
    create: () => of(facturaAna),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FacturacionComponent],
      providers: [
        { provide: ClientesStore, useValue: clientesStoreMock },
        { provide: FacturasStore, useValue: facturasStoreMock },
      ],
    }).compileComponents();
  });

  function buscarAna(fixture: ComponentFixture<FacturacionComponent>): HTMLElement {
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('#buscar-paciente') as HTMLInputElement;
    input.value = 'Ana';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    return root;
  }

  it('solo muestra coincidencias cuando se escribe en la búsqueda', () => {
    const fixture = TestBed.createComponent(FacturacionComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#nueva-factura')).not.toBeNull();
    expect(root.querySelector('.patient-search-results')).toBeNull();

    const resultados = buscarAna(fixture);
    expect(resultados.querySelectorAll('.patient-search-result').length).toBe(1);
    expect(resultados.querySelector('.patient-search-results')?.textContent).toContain(
      'Ana Torres',
    );
    expect(resultados.querySelector('.patient-search-results')?.textContent).not.toContain(
      'Luis Mendoza',
    );
  });

  it('seleccionar paciente llena sus datos y muestra el formulario junto a la vista previa', () => {
    const fixture = TestBed.createComponent(FacturacionComponent);
    fixture.detectChanges();
    const root = buscarAna(fixture);

    const opcion = root.querySelector('.patient-search-result') as HTMLButtonElement;
    opcion.click();
    fixture.detectChanges();

    expect(root.querySelector('.patient-search-results')).toBeNull();
    const datosPaciente = root.querySelector('[aria-labelledby="datos-paciente-heading"]');
    const detalleServicio = root.querySelector('[aria-labelledby="detalle-heading"]');
    const vistaPrevia = root.querySelector('.invoice-card');
    expect(datosPaciente?.textContent).toContain('Ana Torres');
    expect(datosPaciente?.closest('.col-xl-5')).not.toBeNull();
    expect(detalleServicio?.closest('.col-xl-5')).not.toBeNull();
    expect(vistaPrevia?.closest('.col-xl-7')).not.toBeNull();
    expect(root.querySelector('#concepto')).not.toBeNull();
    expect(root.textContent).toContain('Cédula: 1712345678');
  });

  it('historial muestra solo la factura y permite volver al historial', () => {
    const fixture = TestBed.createComponent(FacturacionComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    const historial = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Historial'),
    );
    historial?.click();
    fixture.detectChanges();

    expect(root.querySelectorAll('#historial-facturas tbody tr').length).toBe(2);
    expect(root.textContent).toContain('Ana Torres');
    expect(root.textContent).toContain('Luis Mendoza');

    const abrir = root.querySelector('#historial-facturas tbody button') as HTMLButtonElement;
    abrir.click();
    fixture.detectChanges();

    expect(root.querySelector('.invoice-view-only')).not.toBeNull();
    expect(root.querySelector('#historial-facturas')).toBeNull();
    expect(root.querySelector('.nav-tabs')).toBeNull();
    expect(document.body.classList.contains('invoice-view-mode')).toBe(true);
    expect(root.querySelector('.invoice-sheet')?.textContent).toContain('Consulta general');
    const imprimir = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Imprimir / Guardar PDF'),
    );
    expect(imprimir?.disabled).toBe(false);

    const volver = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Volver al historial'),
    );
    volver?.click();
    fixture.detectChanges();
    expect(root.querySelector('#historial-facturas')).not.toBeNull();
    expect(document.body.classList.contains('invoice-view-mode')).toBe(false);
  });

  it('guarda el borrador y habilita la impresión de la factura guardada', () => {
    const fixture = TestBed.createComponent(FacturacionComponent);
    fixture.detectChanges();
    const root = buscarAna(fixture);

    const opcion = root.querySelector('.patient-search-result') as HTMLButtonElement;
    opcion.click();
    fixture.detectChanges();

    const concepto = root.querySelector('#concepto') as HTMLInputElement;
    concepto.value = 'Consulta';
    concepto.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const precio = root.querySelector('#precio') as HTMLInputElement;
    precio.value = '25';
    precio.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const guardar = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Guardar factura'),
    );
    expect(guardar?.disabled).toBe(false);
    guardar?.click();
    fixture.detectChanges();

    expect(root.textContent).toContain('Factura guardada');
    expect(root.textContent).toContain('INT-000001');
    const imprimir = Array.from(root.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Imprimir / Guardar PDF'),
    );
    expect(imprimir?.disabled).toBe(false);
  });
});
