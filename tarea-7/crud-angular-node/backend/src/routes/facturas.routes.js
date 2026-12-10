import { Router } from "express";

import { requireAuth, requirePrimaryAdmin } from "../middlewares/auth.js";
import { methodNotAllowed } from "../middlewares/errors.js";

export function facturasRoutes({ facturasController, csrf, adminEmail }) {
  const router = Router();
  const requireAdmin = requirePrimaryAdmin(adminEmail);

  router
    .route("/")
    .get(requireAuth, requireAdmin, facturasController.list)
    .post(requireAuth, requireAdmin, csrf.verify, facturasController.create)
    .all(methodNotAllowed(["GET", "POST"]));

  router
    .route("/:id")
    .get(requireAuth, requireAdmin, facturasController.show)
    .all(methodNotAllowed(["GET"]));

  return router;
}
