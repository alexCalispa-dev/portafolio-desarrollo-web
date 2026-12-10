import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, Renderer2, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { parseApiError } from '../../core/api-error';
import { Cliente, Factura, FacturaInput } from '../../core/models';
import { ClientesStore } from '../clientes/clientes.store';
import { FacturasStore } from './facturas.store';

interface FacturaCliente {
  id: number | null;
  nombres: string;
  apellidos: string;
  cedula: string;
  email: string | null;
  telefono: string | null;
  ciudad: string | null;
}

@Component({
  selector: 'app-facturacion',
  imports: [FormsModule, NgTemplateOutlet],
  templateUrl: './facturacion.component.html',
  styleUrl: './facturacion.component.css',
})
export class FacturacionComponent implements OnDestroy, OnInit {
  protected readonly clientesStore = inject(ClientesStore);
  protected readonly facturasStore = inject(FacturasStore);
  protected readonly document = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);

  protected pestana: 'nueva' | 'historial' = 'nueva';
  protected vistaSoloFactura = false;
  protected busqueda = '';
  protected filtroHistorial = '';
  protected clienteSeleccionado: FacturaCliente | null = null;
  protected facturaGuardada = false;
  protected fechaGuardada: string | null = null;
  protected errorGuardado: string | null = null;
  protected concepto = '';
  protected cantidad = 1;
  protected precioUnitario = 0;
  protected referencia = 'BORRADOR';

  ngOnInit(): void {
    this.clientesStore.load();
    this.facturasStore.load();
  }

  ngOnDestroy(): void {
    this.renderer.removeClass(this.document.body, 'invoice-view-mode');
  }

  protected get clientesFiltrados(): Cliente[] {
    const texto = this.busqueda.trim().toLowerCase();
    if (texto.length < 2) return [];
    return this.clientesStore.clientes().filter((cliente) => {
      const nombre = `${cliente.nombres} ${cliente.apellidos} ${cliente.cedula}`.toLowerCase();
      return cliente.estado === 1 && nombre.includes(texto);
    });
  }

  protected get historialFiltrado(): Factura[] {
    const texto = this.filtroHistorial.trim().toLowerCase();
    return this.facturasStore
      .facturas()
      .filter((factura) =>
        `${factura.referencia} ${factura.cliente_nombres} ${factura.cliente_apellidos} ${factura.cliente_cedula} ${factura.concepto}`
          .toLowerCase()
          .includes(texto),
      );
  }

  protected get subtotal(): number {
    return Math.round(this.cantidad * this.precioUnitario * 100) / 100;
  }

  protected get puedeImprimir(): boolean {
    return (
      this.clienteSeleccionado !== null &&
      this.concepto.trim().length > 0 &&
      Number.isInteger(this.cantidad) &&
      this.cantidad > 0 &&
      Number.isFinite(this.precioUnitario) &&
      this.precioUnitario >= 0 &&
      this.facturaGuardada
    );
  }

  protected get puedeGuardar(): boolean {
    return (
      !this.facturaGuardada &&
      this.clienteSeleccionado?.id !== null &&
      this.clienteSeleccionado?.id !== undefined &&
      this.concepto.trim().length > 0 &&
      Number.isInteger(this.cantidad) &&
      this.cantidad > 0 &&
      Number.isFinite(this.precioUnitario) &&
      this.precioUnitario >= 0
    );
  }

  protected seleccionarCliente(cliente: Cliente): void {
    this.cerrarVistaSoloFactura();
    this.pestana = 'nueva';
    this.busqueda = '';
    this.clienteSeleccionado = {
      id: cliente.id,
      nombres: cliente.nombres,
      apellidos: cliente.apellidos,
      cedula: cliente.cedula,
      email: cliente.email,
      telefono: cliente.telefono,
      ciudad: cliente.ciudad,
    };
    this.facturaGuardada = false;
    this.fechaGuardada = null;
    this.errorGuardado = null;
    this.concepto = '';
    this.cantidad = 1;
    this.precioUnitario = 0;
    this.referencia = 'BORRADOR';
  }

  protected marcarCambios(): void {
    this.errorGuardado = null;
    if (this.facturaGuardada) {
      this.facturaGuardada = false;
      this.fechaGuardada = null;
      this.referencia = 'BORRADOR';
    }
  }

  protected guardarFactura(): void {
    const cliente = this.clienteSeleccionado;
    if (!this.puedeGuardar || cliente?.id == null) return;

    const entrada: FacturaInput = {
      cliente_id: cliente.id,
      concepto: this.concepto.trim(),
      cantidad: this.cantidad,
      precio_unitario: this.precioUnitario,
    };
    this.errorGuardado = null;
    this.facturasStore.create(entrada).subscribe({
      next: (factura) => this.mostrarFacturaGuardada(factura),
      error: (error: unknown) => {
        this.errorGuardado = parseApiError(error).message;
      },
    });
  }

  protected verFactura(factura: Factura): void {
    this.cargarFactura(factura);
    this.vistaSoloFactura = true;
    this.renderer.addClass(this.document.body, 'invoice-view-mode');
  }

  protected volverAlHistorial(): void {
    this.cerrarVistaSoloFactura();
    this.pestana = 'historial';
  }

  protected imprimir(): void {
    if (this.puedeImprimir) {
      window.print();
    }
  }

  protected formatoMoneda(valor: number): string {
    return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(valor);
  }

  protected get fechaEmision(): string {
    const partes = this.fechaGuardada?.slice(0, 10).split('-').map(Number);
    const fecha =
      partes && partes.length === 3
        ? new Date(Date.UTC(partes[0], partes[1] - 1, partes[2], 12))
        : new Date();
    return new Intl.DateTimeFormat('es-EC', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Guayaquil',
    }).format(fecha);
  }

  protected formatoFecha(valor: string): string {
    const [anio, mes, dia] = valor.slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  private mostrarFacturaGuardada(factura: Factura): void {
    this.cerrarVistaSoloFactura();
    this.cargarFactura(factura);
    this.pestana = 'nueva';
  }

  private cargarFactura(factura: Factura): void {
    this.busqueda = '';
    this.clienteSeleccionado = {
      id: factura.cliente_id,
      nombres: factura.cliente_nombres,
      apellidos: factura.cliente_apellidos,
      cedula: factura.cliente_cedula,
      email: factura.cliente_email,
      telefono: factura.cliente_telefono,
      ciudad: factura.cliente_ciudad,
    };
    this.facturaGuardada = true;
    this.fechaGuardada = factura.creado_en;
    this.errorGuardado = null;
    this.concepto = factura.concepto;
    this.cantidad = factura.cantidad;
    this.precioUnitario = factura.precio_unitario;
    this.referencia = factura.referencia;
  }

  private cerrarVistaSoloFactura(): void {
    this.vistaSoloFactura = false;
    this.renderer.removeClass(this.document.body, 'invoice-view-mode');
  }
}
