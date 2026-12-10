const COLUMNAS = 'id, nombres, apellidos, cedula, email, telefono, ciudad, estado, creado_en';

/** Acceso a la tabla clientes (solo SQL, sin reglas de negocio). */
export class ClientesRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async all(includeInactive = false) {
    const condicion = includeInactive ? '' : ' WHERE estado = 1';
    const [filas] = await this.pool.query(`SELECT ${COLUMNAS} FROM clientes${condicion} ORDER BY id DESC`);
    return filas;
  }

  async find(id) {
    const [filas] = await this.pool.execute(`SELECT ${COLUMNAS} FROM clientes WHERE id = ? AND estado = 1`, [id]);
    return filas[0] ?? null;
  }

  async findIncludingInactive(id) {
    const [filas] = await this.pool.execute(`SELECT ${COLUMNAS} FROM clientes WHERE id = ?`, [id]);
    return filas[0] ?? null;
  }

  /** Inserta y devuelve el cliente creado (con su id). */
  async create(d) {
    const [resultado] = await this.pool.execute(
      'INSERT INTO clientes (nombres, apellidos, cedula, email, telefono, ciudad) VALUES (?, ?, ?, ?, ?, ?)',
      [d.nombres, d.apellidos, d.cedula, d.email, d.telefono, d.ciudad],
    );
    return this.find(resultado.insertId);
  }

  async update(id, d) {
    await this.pool.execute(
      'UPDATE clientes SET nombres = ?, apellidos = ?, cedula = ?, email = ?, telefono = ?, ciudad = ? WHERE id = ?',
      [d.nombres, d.apellidos, d.cedula, d.email, d.telefono, d.ciudad, id],
    );
  }

  async softDelete(id) {
    await this.pool.execute('UPDATE clientes SET estado = 0 WHERE id = ?', [id]);
  }

  async setEstado(id, estado) {
    await this.pool.execute('UPDATE clientes SET estado = ? WHERE id = ?', [estado, id]);
    return this.findIncludingInactive(id);
  }

  async existsByCedula(cedula, exceptId = null) {
    const [filas] = await this.pool.execute('SELECT 1 FROM clientes WHERE cedula = ? AND id <> ?', [cedula, exceptId ?? 0]);
    return filas.length > 0;
  }
}
