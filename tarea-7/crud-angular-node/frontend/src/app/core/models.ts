export interface User {
  id: number;
  nombre: string;
  email: string;
  rol: 'admin' | 'usuario';
  esAdminPrincipal: boolean;
}

export interface Cliente {
  id: number;
  nombres: string;
  apellidos: string;
  cedula: string;
  email: string;
  telefono: string | null;
  ciudad: string | null;
  estado: 0 | 1;
  creado_en: string;
}

/** Datos que se envían al crear o editar un cliente. */
export interface ClienteInput {
  nombres: string;
  apellidos: string;
  cedula: string;
  email: string;
  telefono: string;
  ciudad: string;
}

export interface FacturaInput {
  cliente_id: number;
  concepto: string;
  cantidad: number;
  precio_unitario: number;
}

export interface Factura {
  id: number;
  referencia: string;
  cliente_id: number;
  cliente_nombres: string;
  cliente_apellidos: string;
  cliente_cedula: string;
  cliente_email: string | null;
  cliente_telefono: string | null;
  cliente_ciudad: string | null;
  concepto: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  creado_en: string;
}
