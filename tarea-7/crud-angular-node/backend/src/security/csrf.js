import crypto from 'node:crypto';

import { HttpError } from '../utils/http-error.js';

export const CSRF_COOKIE = 'XSRF-TOKEN';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Compara dos tokens en tiempo constante (evita ataques de temporización). */
export function tokensMatch(esperado, recibido) {
  if (typeof esperado !== 'string' || typeof recibido !== 'string' || !esperado || !recibido) return false;
  const a = Buffer.from(esperado);
  const b = Buffer.from(recibido);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Protección CSRF/XSRF (patrón "cookie + cabecera"):
 *  - El servidor guarda un token en la sesión y lo envía en la cookie XSRF-TOKEN (legible por JS).
 *  - Angular lee esa cookie y la devuelve en la cabecera X-XSRF-TOKEN en POST/PUT/DELETE.
 *  - Un sitio atacante no puede leer la cookie, por lo tanto no puede enviar la cabecera.
 */
export class Csrf {
  constructor(config) {
    this.opciones = {
      httpOnly: false,                 // Angular necesita leerla
      secure: config.cookie.secure,
      sameSite: config.cookie.sameSite,
      path: '/',
    };
  }

  static nuevoToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  /** Middleware: se asegura de que la sesión tenga token y de que el navegador tenga la cookie. */
  ensureCookie = (req, res, next) => {
    if (!req.session.csrf) {
      req.session.csrf = Csrf.nuevoToken();
    }
    if (req.cookies?.[CSRF_COOKIE] !== req.session.csrf) {
      res.cookie(CSRF_COOKIE, req.session.csrf, this.opciones);
    }
    next();
  };

  /** Middleware: en POST/PUT/DELETE exige la cabecera X-XSRF-TOKEN igual al token de la sesión (403). */
  verify = (req, res, next) => {
    if (METODOS_SEGUROS.has(req.method)) return next();
    const enviado = req.get('x-xsrf-token') ?? req.get('x-csrf-token') ?? '';
    if (!tokensMatch(req.session?.csrf, enviado)) {
      throw new HttpError(403, 'CSRF_INVALID', 'Token CSRF inválido o ausente');
    }
    next();
  };

  /** Token nuevo (se usa justo después de iniciar sesión). */
  rotate(req, res) {
    req.session.csrf = Csrf.nuevoToken();
    res.cookie(CSRF_COOKIE, req.session.csrf, this.opciones);
    return req.session.csrf;
  }

  clear(res) {
    res.clearCookie(CSRF_COOKIE, this.opciones);
  }
}
