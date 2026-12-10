import dotenv from "dotenv";
import session from "express-session";
import expressMysqlSession from "express-mysql-session";

import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";
import { buildContainer } from "./container.js";
import { migrate } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { ClientesRepository } from "./repositories/clientes.repository.js";
import { FacturasRepository } from "./repositories/facturas.repository.js";
import { UsuariosRepository } from "./repositories/usuarios.repository.js";

dotenv.config({ quiet: true });

try {
  const config = loadConfig();

  if (config.session.secret.startsWith("cambie-este-valor")) {
    console.warn(
      "AVISO: está usando el SESSION_SECRET de ejemplo. Genere uno propio antes de publicar.",
    );
  }

  // Migraciones: crea la base y aplica lo que falte (nunca borra datos)
  if (config.autoMigrate) {
    const aplicadas = await migrate(config, console.log);
    if (aplicadas.length)
      console.log(`Migraciones aplicadas: ${aplicadas.length}`);
  }

  const pool = createPool(config);

  // Las sesiones se guardan en MySQL (sobreviven a un reinicio del servidor)
  const MySQLStore = expressMysqlSession(session);
  const sessionStore = new MySQLStore(
    {
      expiration: config.session.absoluteMs,
      clearExpired: true,
      checkExpirationInterval: 15 * 60 * 1000,
      createDatabaseTable: true,
    },
    pool,
  );

  const container = buildContainer({
    config,
    repositories: {
      usuarios: new UsuariosRepository(pool),
      clientes: new ClientesRepository(pool),
      facturas: new FacturasRepository(pool),
    },
  });
  const app = createApp({ config, container, sessionStore });

  const servidor = app.listen(config.port, () => {
    console.log(`API lista en http://localhost:${config.port}/api/health`);
  });

  const apagar = async () => {
    console.log("\nCerrando...");
    servidor.close();
    await sessionStore.close();
    await pool.end();
    process.exit(0);
  };
  process.on("SIGINT", apagar);
  process.on("SIGTERM", apagar);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
