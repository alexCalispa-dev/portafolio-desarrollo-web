/** Agrega el estado para permitir bajas y reactivaciones sin borrar clientes. */
export async function up(db) {
  await db.query('ALTER TABLE clientes ADD COLUMN estado TINYINT NOT NULL DEFAULT 1');
}

export async function down(db) {
  await db.query('ALTER TABLE clientes DROP COLUMN estado');
}
