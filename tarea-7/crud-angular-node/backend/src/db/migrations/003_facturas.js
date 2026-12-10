/** Guarda facturas internas con una copia de los datos del paciente. */
export async function up(db) {
  await db.query(`CREATE TABLE facturas (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    referencia        VARCHAR(32)  NULL UNIQUE,
    cliente_id        INT          NOT NULL,
    cliente_nombres   VARCHAR(50)  NOT NULL,
    cliente_apellidos VARCHAR(50)  NOT NULL,
    cliente_cedula    VARCHAR(10)  NOT NULL,
    cliente_email     VARCHAR(100) NULL,
    cliente_telefono  VARCHAR(15)  NULL,
    cliente_ciudad    VARCHAR(50)  NULL,
    concepto          VARCHAR(120) NOT NULL,
    cantidad          INT UNSIGNED NOT NULL,
    precio_unitario   DECIMAL(10, 2) NOT NULL,
    subtotal          DECIMAL(12, 2) NOT NULL,
    creado_en         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_facturas_creado_en (creado_en),
    CONSTRAINT fk_facturas_cliente FOREIGN KEY (cliente_id)
      REFERENCES clientes(id) ON UPDATE CASCADE ON DELETE RESTRICT
  ) ENGINE=InnoDB`);
}

export async function down(db) {
  await db.query("DROP TABLE IF EXISTS facturas");
}
