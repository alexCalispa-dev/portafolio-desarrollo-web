import { HttpErrorResponse } from '@angular/common/http';

/** Error de la API ya interpretado, listo para mostrarse al usuario. */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  /** Errores por campo (400 / 409): { cedula: 'Ya existe...' } */
  fields: Record<string, string>;
  /** Segundos que faltan para poder reintentar (429) */
  retryAfter: number | null;
}

export function parseApiError(err: unknown): ApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        status: 0,
        code: 'NETWORK',
        message: 'No se pudo conectar con el servidor. Verifique que esté encendido.',
        fields: {},
        retryAfter: null,
      };
    }
    const body = err.error?.error;
    return {
      status: err.status,
      code: body?.code ?? 'UNKNOWN',
      message: body?.message ?? 'Ocurrió un error inesperado. Intente nuevamente.',
      fields: body?.details?.fields ?? {},
      retryAfter: body?.details?.retryAfter ?? null,
    };
  }
  return { status: -1, code: 'UNKNOWN', message: 'Ocurrió un error inesperado.', fields: {}, retryAfter: null };
}
