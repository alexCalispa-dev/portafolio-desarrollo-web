import bcrypt from "bcryptjs";

/** Repositorio de usuarios en memoria (para pruebas, sin base de datos). */
export class FakeUsuariosRepository {
  constructor() {
    this.filas = new Map();
    this.agregar({
      id: 1,
      nombre: "Admin",
      email: "admin@demo.com",
      password: "Admin123!",
      rol: "admin",
    });
    this.agregar({
      id: 2,
      nombre: "Usuario",
      email: "usuario@demo.com",
      password: "Usuario123!",
      rol: "usuario",
    });
  }

  agregar({ id, nombre, email, password, rol }) {
    this.filas.set(email, {
      id,
      nombre,
      email,
      rol,
      password_hash: bcrypt.hashSync(password, 4), // costo bajo: las pruebas corren rápido
      intentos_fallidos: 0,
      bloqueado_hasta: 0,
    });
  }

  async findByEmail(email) {
    const fila = this.filas.get(email);
    if (!fila) return null;
    const segundos = Math.max(
      0,
      Math.ceil((fila.bloqueado_hasta - Date.now()) / 1000),
    );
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

  async all(includeInactive = false) {
    const filas = [...this.filas.values()].filter(
      (cliente) => includeInactive || cliente.estado === 1,
    );
    return filas.reverse();
  }

  async find(id) {
    const cliente = this.filas.get(id);
    return cliente?.estado === 1 ? cliente : null;
  }

  async findIncludingInactive(id) {
    return this.filas.get(id) ?? null;
  }

  async create(datos) {
    const fila = {
      id: this.siguiente++,
      ...datos,
      estado: 1,
      creado_en: "2026-01-01 00:00:00",
    };
    this.filas.set(fila.id, fila);
    return fila;
  }

  async update(id, datos) {
    this.filas.set(id, { ...this.filas.get(id), ...datos });
  }

  async softDelete(id) {
    const cliente = this.filas.get(id);
    if (cliente) this.filas.set(id, { ...cliente, estado: 0 });
  }

  async setEstado(id, estado) {
    const cliente = this.filas.get(id);
    if (!cliente) return null;
    const actualizado = { ...cliente, estado };
    this.filas.set(id, actualizado);
    return actualizado;
  }

  async existsByCedula(cedula, exceptId = null) {
    return [...this.filas.values()].some(
      (c) => c.cedula === cedula && c.id !== exceptId,
    );
  }
}

/** Repositorio de facturas en memoria para las pruebas de API. */
export class FakeFacturasRepository {
  constructor(clientes) {
    this.clientes = clientes;
    this.filas = new Map();
    this.siguiente = 1;
  }

  async all() {
    return [...this.filas.values()].sort((a, b) => b.id - a.id).slice(0, 50);
  }

  async find(id) {
    return this.filas.get(id) ?? null;
  }

  async create(datos) {
    const cliente = await this.clientes.find(datos.cliente_id);
    if (!cliente) return null;

    const id = this.siguiente++;
    const factura = {
      id,
      referencia: `INT-${String(id).padStart(6, "0")}`,
      cliente_id: cliente.id,
      cliente_nombres: cliente.nombres,
      cliente_apellidos: cliente.apellidos,
      cliente_cedula: cliente.cedula,
      cliente_email: cliente.email,
      cliente_telefono: cliente.telefono,
      cliente_ciudad: cliente.ciudad,
      concepto: datos.concepto,
      cantidad: datos.cantidad,
      precio_unitario: datos.precio_unitario,
      subtotal: datos.subtotal,
      creado_en: "2026-12-10 10:00:00",
    };
    this.filas.set(id, factura);
    return factura;
  }
}
