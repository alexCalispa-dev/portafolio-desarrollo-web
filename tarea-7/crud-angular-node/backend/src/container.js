import { AuthController } from "./controllers/auth.controller.js";
import { ClientesController } from "./controllers/clientes.controller.js";
import { FacturasController } from "./controllers/facturas.controller.js";
import { Csrf } from "./security/csrf.js";
import { SessionManager } from "./security/session-manager.js";
import { AuthService } from "./services/auth.service.js";
import { ClientesService } from "./services/clientes.service.js";
import { FacturasService } from "./services/facturas.service.js";

/**
 * Raíz de composición (inyección de dependencias): aquí se "arma" la aplicación una sola vez.
 *   repositorio  →  servicio  →  controlador
 * Los servicios no saben si el repositorio habla con MySQL o con una lista en memoria (así se prueban).
 *
 * @param {{ config: object, repositories: { usuarios: object, clientes: object, facturas: object } }} deps
 */
export function buildContainer({ config, repositories }) {
  const csrf = new Csrf(config);
  const sessionManager = new SessionManager({ config, csrf });

  const authService = new AuthService({
    usuarios: repositories.usuarios,
    adminEmail: config.demo.adminEmail,
    maxIntentos: config.login.maxAttempts,
    minutosBloqueo: config.login.lockMinutes,
  });
  const clientesService = new ClientesService({
    clientes: repositories.clientes,
  });
  const facturasService = new FacturasService({
    facturas: repositories.facturas,
  });

  return {
    csrf,
    authController: new AuthController({ authService, sessionManager }),
    clientesController: new ClientesController({ clientesService }),
    facturasController: new FacturasController({ facturasService }),
  };
}
