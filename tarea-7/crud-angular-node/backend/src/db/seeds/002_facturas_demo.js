const FACTURAS = [
  {
    cedula: "1712345678",
    concepto: "Consulta general",
    cantidad: 1,
    precio: 25,
  },
  {
    cedula: "0923456789",
    concepto: "Servicio clínico",
    cantidad: 1,
    precio: 40,
  },
];

/** Inserta dos facturas internas para pacientes de demostración, sin duplicarlas al reintentar. */
export async function up(db) {
  for (const datos of FACTURAS) {
    const [pacientes] = await db.query(
      `SELECT id, nombres, apellidos, cedula, email, telefono, ciudad
       FROM clientes WHERE cedula = ? AND estado = 1`,
      [datos.cedula],
    );
    const paciente = pacientes[0];
    if (!paciente) {
      throw new Error(
        `No se encontró el paciente de demostración con cédula ${datos.cedula}`,
      );
    }

    const [existentes] = await db.query(
      `SELECT id, referencia FROM facturas
       WHERE cliente_id = ? AND concepto = ? AND cantidad = ? AND precio_unitario = ?
       ORDER BY id LIMIT 1`,
      [paciente.id, datos.concepto, datos.cantidad, datos.precio],
    );
    if (existentes[0]) {
      if (!existentes[0].referencia) {
        const referencia = `INT-${String(existentes[0].id).padStart(6, "0")}`;
        await db.query("UPDATE facturas SET referencia = ? WHERE id = ?", [
          referencia,
          existentes[0].id,
        ]);
      }
      continue;
    }

    const [resultado] = await db.query(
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
        datos.precio,
        datos.precio * datos.cantidad,
      ],
    );
    const referencia = `INT-${String(resultado.insertId).padStart(6, "0")}`;
    await db.query("UPDATE facturas SET referencia = ? WHERE id = ?", [
      referencia,
      resultado.insertId,
    ]);
  }
}
