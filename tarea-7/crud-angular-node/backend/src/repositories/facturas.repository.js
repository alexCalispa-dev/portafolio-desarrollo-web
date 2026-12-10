const COLUMNAS = `id, referencia, cliente_id, cliente_nombres, cliente_apellidos, cliente_cedula,
  cliente_email, cliente_telefono, cliente_ciudad, concepto, cantidad, precio_unitario, subtotal, creado_en`;

function mapear(factura) {
  if (!factura) return null;
  return {
    ...factura,
    cantidad: Number(factura.cantidad),
    precio_unitario: Number(factura.precio_unitario),
    subtotal: Number(factura.subtotal),
  };
}

/** Acceso a facturas internas y copia inmutable de los datos del paciente al emitir. */
export class FacturasRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async all() {
    const [filas] = await this.pool.query(
      `SELECT ${COLUMNAS} FROM facturas ORDER BY id DESC LIMIT 50`,
    );
    return filas.map(mapear);
  }

  async find(id) {
    const [filas] = await this.pool.execute(
      `SELECT ${COLUMNAS} FROM facturas WHERE id = ?`,
      [id],
    );
    return mapear(filas[0] ?? null);
  }

  async create(datos) {
    const conexion = await this.pool.getConnection();
    try {
      await conexion.beginTransaction();
      const [pacientes] = await conexion.execute(
        `SELECT id, nombres, apellidos, cedula, email, telefono, ciudad
         FROM clientes WHERE id = ? AND estado = 1 FOR UPDATE`,
        [datos.cliente_id],
      );
      const paciente = pacientes[0];
      if (!paciente) {
        await conexion.rollback();
        return null;
      }

      const [resultado] = await conexion.execute(
        `INSERT INTO facturas (
          cliente_id, cliente_nombres, cliente_apellidos, cliente_cedula,
          cliente_email, cliente_telefono, cliente_ciudad, concepto,
          cantidad, precio_unitario, subtotal
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          paciente.id,
          paciente.nombres,
          paciente.apellidos,
          paciente.cedula,
          paciente.email,
          paciente.telefono,
          paciente.ciudad,
          datos.concepto,
          datos.cantidad,
          datos.precio_unitario,
          datos.subtotal,
        ],
      );
      const referencia = `INT-${String(resultado.insertId).padStart(6, "0")}`;
      await conexion.execute(
        "UPDATE facturas SET referencia = ? WHERE id = ?",
        [referencia, resultado.insertId],
      );
      const [filas] = await conexion.execute(
        `SELECT ${COLUMNAS} FROM facturas WHERE id = ?`,
        [resultado.insertId],
      );
      await conexion.commit();
      return mapear(filas[0]);
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
}
