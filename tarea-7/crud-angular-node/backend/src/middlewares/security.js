import cors from 'cors';
import helmet from 'helmet';

/** Cabeceras de seguridad y CORS (solo para el origen configurado, nunca "*" con cookies). */
export function securityMiddlewares(config) {
  const lista = [
    helmet({
      hsts: config.cookie.secure,        // HSTS solo cuando se sirve por HTTPS
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    }),
    (req, res, next) => {
      res.set('Cache-Control', 'no-store');   // las respuestas de la API no se guardan en caché
      next();
    },
  ];

  if (config.corsOrigin) {
    lista.unshift(
      cors({
        origin: (origen, devolver) => devolver(null, origen === config.corsOrigin),
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'X-XSRF-TOKEN'],
      }),
    );
  }
  return lista;
}
