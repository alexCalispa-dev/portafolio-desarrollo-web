/** Acceso a la tabla usuarios (solo SQL, sin reglas de negocio). */
export class UsuariosRepository {
  constructor(pool) {
    this.pool = pool;
  }

  /** @returns {Promise<object|null>} id, nombre, email, password_hash, rol, intentos_fallidos, segundos_bloqueo */
  async findByEmail(email) {
    const [filas] = await this.pool.execute(
      `SELECT id, nombre, email, password_hash, rol, intentos_fallidos,
              COALESCE(GREATEST(TIMESTAMPDIFF(SECOND, NOW(), bloqueado_hasta), 0), 0) AS segundos_bloqueo
       FROM usuarios WHERE email = ?`,
      [email],
    );
    return filas[0] ?? null;
  }

  /** Suma un intento fallido. Devuelve true si la cuenta quedó bloqueada. */
  async registrarFallo(id, maxIntentos, minutosBloqueo) {
    await this.pool.execute('UPDATE usuarios SET intentos_fallidos = intentos_fallidos + 1 WHERE id = ?', [id]);
    const [filas] = await this.pool.execute('SELECT intentos_fallidos FROM usuarios WHERE id = ?', [id]);
    if (Number(filas[0].intentos_fallidos) < maxIntentos) return false;

    await this.pool.execute(
      'UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE id = ?',
      [minutosBloqueo, id],
    );
    return true;
  }

  async reiniciarFallos(id) {
    await this.pool.execute('UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = ?', [id]);
  }
}
