import { Router } from 'express';

import { requireAuth, requirePrimaryAdmin } from '../middlewares/auth.js';
import { methodNotAllowed } from '../middlewares/errors.js';

export function clientesRoutes({ clientesController, csrf, adminEmail }) {
  const router = Router();
  const requireAdmin = requirePrimaryAdmin(adminEmail);

  router
    .route('/')
    .get(
      requireAuth,
      (req, res, next) => (req.query.incluirInactivos === 'true' ? requireAdmin(req, res, next) : next()),
      clientesController.list,
    )
    .post(requireAuth, csrf.verify, clientesController.create)
    .all(methodNotAllowed(['GET', 'POST']));

  router
    .route('/:id')
    .get(requireAuth, clientesController.show)
    .put(requireAuth, csrf.verify, clientesController.update)
    .delete(requireAuth, csrf.verify, requireAdmin, clientesController.remove)
    .all(methodNotAllowed(['GET', 'PUT', 'DELETE']));

  router
    .route('/:id/estado')
    .put(requireAuth, csrf.verify, requireAdmin, clientesController.setEstado)
    .all(methodNotAllowed(['PUT']));

  return router;
}
