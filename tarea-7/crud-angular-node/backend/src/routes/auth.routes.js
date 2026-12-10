import { Router } from 'express';

import { requireAuth } from '../middlewares/auth.js';
import { methodNotAllowed } from '../middlewares/errors.js';

/** Orden de cada ruta protegida: 1) sesión (401)  2) token CSRF (403)  3) rol (403)  4) controlador */
export function authRoutes({ authController, csrf }) {
  const router = Router();

  router.route('/csrf').get(authController.csrf).all(methodNotAllowed(['GET']));
  router.route('/login').post(csrf.verify, authController.login).all(methodNotAllowed(['POST']));
  router.route('/logout').post(requireAuth, csrf.verify, authController.logout).all(methodNotAllowed(['POST']));
  router.route('/me').get(requireAuth, authController.me).all(methodNotAllowed(['GET']));

  return router;
}
