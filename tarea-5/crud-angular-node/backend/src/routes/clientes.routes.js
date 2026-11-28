import { Router } from 'express';

import { requireAuth, requireRole } from '../middlewares/auth.js';
import { methodNotAllowed } from '../middlewares/errors.js';

export function clientesRoutes({ clientesController, csrf }) {
  const router = Router();

  router
    .route('/')
    .get(requireAuth, clientesController.list)
    .post(requireAuth, csrf.verify, clientesController.create)
    .all(methodNotAllowed(['GET', 'POST']));

  router
    .route('/:id')
    .get(requireAuth, clientesController.show)
    .put(requireAuth, csrf.verify, clientesController.update)
    .delete(requireAuth, csrf.verify, requireRole('admin'), clientesController.remove)
    .all(methodNotAllowed(['GET', 'PUT', 'DELETE']));

  return router;
}
