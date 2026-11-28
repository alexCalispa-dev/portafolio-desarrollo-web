import { HttpError } from '../utils/http-error.js';

/** Para rutas que existen pero con otro método: 405 y la cabecera Allow. */
export const methodNotAllowed = (permitidos) => () => {
  throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'Método no permitido', undefined, { Allow: permitidos.join(', ') });
};

export function notFound() {
  throw new HttpError(404, 'NOT_FOUND', 'Recurso no encontrado');
}

/** Manejador único de errores: siempre responde { error: { code, message, details? } }. */
export function errorHandler(config) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);

    let status = 500;
    let code = 'INTERNAL_ERROR';
    let message = config.debug ? err.message : 'Error interno del servidor';
    let details;
    let headers = {};

    if (err instanceof HttpError) {
      ({ status, code, message, details, headers } = err);
    } else if (err.type === 'entity.parse.failed') {
      status = 400;
      code = 'INVALID_JSON';
      message = 'El cuerpo de la petición no es un JSON válido';
    } else if (err.type === 'entity.too.large') {
      status = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'La petición es demasiado grande';
    } else {
      console.error(err);   // errores inesperados: se registran, pero no se muestran al usuario
    }

    res.set(headers).status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
  };
}
