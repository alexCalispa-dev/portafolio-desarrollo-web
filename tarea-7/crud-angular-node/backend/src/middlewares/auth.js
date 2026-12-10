import { HttpError } from '../utils/http-error.js';

/** Exige sesión iniciada. Sin sesión: 401 (o SESSION_EXPIRED si venció). */
export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    if (req.sessionExpired) {
      throw new HttpError(401, 'SESSION_EXPIRED', 'Su sesión expiró. Inicie sesión nuevamente');
    }
    throw new HttpError(401, 'UNAUTHENTICATED', 'Debe iniciar sesión');
  }
  next();
}

/** Exige uno de los roles indicados. Si no lo tiene: 403. */
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.session.user?.rol)) {
    throw new HttpError(403, 'FORBIDDEN', 'No tiene permisos para realizar esta acción');
  }
  next();
};

/** Exige el rol admin y que la sesión pertenezca a la cuenta principal configurada. */
export const requirePrimaryAdmin = (email) => (req, res, next) => {
  const usuario = req.session.user;
  if (
    !email ||
    usuario?.rol !== 'admin' ||
    typeof usuario.email !== 'string' ||
    usuario.email.toLowerCase() !== email.toLowerCase()
  ) {
    throw new HttpError(403, 'FORBIDDEN', 'No tiene permisos para realizar esta acción');
  }
  next();
};
