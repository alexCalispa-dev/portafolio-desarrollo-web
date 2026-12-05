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
