const regenerar = (req) => new Promise((ok, fallo) => req.session.regenerate((e) => (e ? fallo(e) : ok())));
const destruir = (req) => new Promise((ok, fallo) => req.session.destroy((e) => (e ? fallo(e) : ok())));

/** Inicio y cierre de sesión. El navegador solo guarda una cookie con el ID (HttpOnly). */
export class SessionManager {
  constructor({ config, csrf }) {
    this.config = config;
    this.csrf = csrf;
  }

  /** Inicia sesión con un ID NUEVO (evita la fijación de sesión) y un token CSRF nuevo. */
  async login(req, res, usuario) {
    await regenerar(req);
    req.session.user = usuario;
    req.session.createdAt = Date.now();
    req.session.lastActivity = Date.now();
    return this.csrf.rotate(req, res);
  }

  /** Cierra la sesión: la destruye en el servidor y expira las dos cookies. */
  async logout(req, res) {
    await destruir(req);
    const { name } = this.config.session;
    const { secure, sameSite } = this.config.cookie;
    res.clearCookie(name, { path: '/', httpOnly: true, secure, sameSite });
    this.csrf.clear(res);
  }
}

/**
 * Middleware: cierra la sesión por inactividad o por superar la duración máxima.
 * Marca req.sessionExpired para que la ruta responda 401 SESSION_EXPIRED.
 */
export function sessionLifecycle(config) {
  return async (req, res, next) => {
    const usuario = req.session.user;
    if (!usuario) return next();

    const ahora = Date.now();
    const inactivo = ahora - (req.session.lastActivity ?? 0);
    const antiguedad = ahora - (req.session.createdAt ?? 0);

    if (inactivo > config.session.idleMs || antiguedad > config.session.absoluteMs) {
      await regenerar(req);          // sesión vacía con ID nuevo
      req.sessionExpired = true;
      return next();
    }
    req.session.lastActivity = ahora;
    next();
  };
}
