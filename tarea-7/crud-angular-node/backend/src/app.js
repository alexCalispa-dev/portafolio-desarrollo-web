import cookieParser from "cookie-parser";
import express from "express";
import session from "express-session";

import { errorHandler, notFound } from "./middlewares/errors.js";
import { securityMiddlewares } from "./middlewares/security.js";
import { authRoutes } from "./routes/auth.routes.js";
import { clientesRoutes } from "./routes/clientes.routes.js";
import { facturasRoutes } from "./routes/facturas.routes.js";
import { sessionLifecycle } from "./security/session-manager.js";

/**
 * Crea la aplicación Express (sin arrancar el servidor, para poder probarla).
 * @param {{ config: object, container: object, sessionStore?: object }} deps
 */
export function createApp({ config, container, sessionStore }) {
  const { csrf, authController, clientesController, facturasController } =
    container;
  const app = express();

  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", config.trustProxy);

  // 1) Seguridad: cabeceras, CORS, sin caché
  app.use(...securityMiddlewares(config));

  // 2) Estado del servicio (no crea sesión)
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));

  // 3) Lectura del cuerpo JSON y de las cookies
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());

  // 4) Sesión: cookie con nombre propio, HttpOnly, SameSite y Secure (sin maxAge = cookie de sesión)
  app.use(
    session({
      name: config.session.name,
      secret: config.session.secret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: config.cookie.secure,
        sameSite: config.cookie.sameSite,
        path: "/",
      },
    }),
  );
  app.use(sessionLifecycle(config)); // expira por inactividad / duración máxima
  app.use(csrf.ensureCookie); // entrega la cookie XSRF-TOKEN

  // 5) Rutas de la API
  app.use("/api/auth", authRoutes({ authController, csrf }));
  app.use(
    "/api/clientes",
    clientesRoutes({
      clientesController,
      csrf,
      adminEmail: config.demo.adminEmail,
    }),
  );
  app.use(
    "/api/facturas",
    facturasRoutes({
      facturasController,
      csrf,
      adminEmail: config.demo.adminEmail,
    }),
  );

  // 6) Errores
  app.use(notFound);
  app.use(errorHandler(config));

  return app;
}
