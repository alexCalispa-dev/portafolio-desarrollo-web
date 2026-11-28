/** Error controlado: el manejador de errores lo convierte en una respuesta JSON con ese código HTTP. */
export class HttpError extends Error {
  /**
   * @param {number} status   código HTTP (400, 401, 403...)
   * @param {string} code     código de error para el frontend (INVALID_CREDENTIALS...)
   * @param {string} message  mensaje para el usuario
   * @param {object} [details] detalle opcional ({ fields: {...} } o { retryAfter })
   * @param {object} [headers] cabeceras extra (Retry-After, Allow)
   */
  constructor(status, code, message, details = undefined, headers = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}
