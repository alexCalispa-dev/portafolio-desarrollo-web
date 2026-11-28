import bcrypt from 'bcryptjs';

/**
 * Datos de DEMOSTRACIÓN. Se ejecutan una sola vez (queda registrado) y solo si SEED_DEMO=true.
 * Las contraseñas salen del .env, no del código.
 */
export async function up(db, config) {
  const { adminEmail, adminPassword, userEmail, userPassword } = config.demo;

  const usuarios = [
    ['Administrador', adminEmail, adminPassword, 'admin'],
    ['Usuario Demo', userEmail, userPassword, 'usuario'],
  ];
  for (const [nombre, email, password, rol] of usuarios) {
    if (email && password) {
      const hash = await bcrypt.hash(password, 10);
      await db.query('INSERT IGNORE INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)', [nombre, email, hash, rol]);
    }
  }

  const clientes = [
    ['Ana', 'Torres', '1712345678', 'ana.torres@mail.com', '0991234567', 'Quito'],
    ['Luis', 'Mendoza', '0923456789', 'luis.mendoza@mail.com', '0987654321', 'Guayaquil'],
    ['María', 'Pérez', '0102030405', 'maria.perez@mail.com', null, 'Cuenca'],
  ];
  for (const fila of clientes) {
    await db.query(
      'INSERT IGNORE INTO clientes (nombres, apellidos, cedula, email, telefono, ciudad) VALUES (?, ?, ?, ?, ?, ?)',
      fila,
    );
  }
}
