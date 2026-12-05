import mysql from 'mysql2/promise';

/** Conexión al servidor SIN elegir base de datos (sirve para crearla). */
export function connectServer(config) {
  const { host, port, user, password } = config.db;
  return mysql.createConnection({ host, port, user, password });
}

/** Conexión a la base de datos de la aplicación. */
export function connectDatabase(config) {
  const { host, port, user, password, name } = config.db;
  return mysql.createConnection({ host, port, user, password, database: name, dateStrings: true });
}

/** Pool de conexiones que usan los repositorios. */
export function createPool(config) {
  const { host, port, user, password, name } = config.db;
  return mysql.createPool({
    host,
    port,
    user,
    password,
    database: name,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,   // las fechas llegan como texto "2026-01-31 10:00:00"
    charset: 'utf8mb4',
  });
}
