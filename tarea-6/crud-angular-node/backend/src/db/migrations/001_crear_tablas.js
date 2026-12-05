/** Estructura inicial: usuarios (para el login) y clientes (el CRUD). */
export async function up(db) {
  await db.query(`CREATE TABLE usuarios (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    nombre            VARCHAR(60)  NOT NULL,
    email             VARCHAR(100) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    rol               VARCHAR(10)  NOT NULL DEFAULT 'usuario',
    intentos_fallidos INT          NOT NULL DEFAULT 0,
    bloqueado_hasta   DATETIME     NULL,
    creado_en         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);

  await db.query(`CREATE TABLE clientes (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    nombres    VARCHAR(50)  NOT NULL,
    apellidos  VARCHAR(50)  NOT NULL,
    cedula     VARCHAR(10)  NOT NULL UNIQUE,
    email      VARCHAR(100) NOT NULL,
    telefono   VARCHAR(15)  NULL,
    ciudad     VARCHAR(50)  NULL,
    creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);
}

export async function down(db) {
  await db.query('DROP TABLE IF EXISTS clientes');
  await db.query('DROP TABLE IF EXISTS usuarios');
}
