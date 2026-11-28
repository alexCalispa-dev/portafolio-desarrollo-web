import bcrypt from 'bcryptjs';

/** Repositorio de usuarios en memoria (para pruebas, sin base de datos). */
export class FakeUsuariosRepository {
  constructor() {
    this.filas = new Map();
    this.agregar({ id: 1, nombre: 'Admin', email: 'admin@demo.com', password: 'Admin123!', rol: 'admin' });
    this.agregar({ id: 2, nombre: 'Usuario', email: 'usuario@demo.com', password: 'Usuario123!', rol: 'usuario' });
  }

  agregar({ id, nombre, email, password, rol }) {
    this.filas.set(email, {
      id, nombre, email, rol,
      password_hash: bcrypt.hashSync(password, 4),   // costo bajo: las pruebas corren rápido
      intentos_fallidos: 0,
      bloqueado_hasta: 0,
    });
  }

  async findByEmail(email) {
    const fila = this.filas.get(email);
    if (!fila) return null;
    const segundos = Math.max(0, Math.ceil((fila.bloqueado_hasta - Date.now()) / 1000));
    return { ...fila, segundos_bloqueo: segundos };
  }

  #porId(id) {
    return [...this.filas.values()].find((f) => f.id === id);
  }

  async registrarFallo(id, maxIntentos, minutosBloqueo) {
    const fila = this.#porId(id);
    fila.intentos_fallidos += 1;
    if (fila.intentos_fallidos < maxIntentos) return false;
    fila.intentos_fallidos = 0;
    fila.bloqueado_hasta = Date.now() + minutosBloqueo * 60_000;
    return true;
  }

  async reiniciarFallos(id) {
    const fila = this.#porId(id);
    fila.intentos_fallidos = 0;
    fila.bloqueado_hasta = 0;
  }
}

/** Repositorio de clientes en memoria. */
export class FakeClientesRepository {
  constructor() {
    this.filas = new Map();
    this.siguiente = 1;
  }

  async all() {
    return [...this.filas.values()].reverse();
  }

  async find(id) {
    return this.filas.get(id) ?? null;
  }

  async create(datos) {
    const fila = { id: this.siguiente++, ...datos, creado_en: '2026-01-01 00:00:00' };
    this.filas.set(fila.id, fila);
    return fila;
  }

  async update(id, datos) {
    this.filas.set(id, { ...this.filas.get(id), ...datos });
  }

  async delete(id) {
    this.filas.delete(id);
  }

  async existsByCedula(cedula, exceptId = null) {
    return [...this.filas.values()].some((c) => c.cedula === cedula && c.id !== exceptId);
  }
}
