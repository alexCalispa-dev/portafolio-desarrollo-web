import { HttpError } from '../utils/http-error.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const largo = (texto) => Array.from(texto).length;   // cuenta caracteres, no bytes

/** Reglas de negocio del CRUD de clientes. */
export class ClientesService {
  /** @param {{ clientes: object }} deps */
  constructor({ clientes }) {
    this.clientes = clientes;
  }

  list(includeInactive = false) {
    return this.clientes.all(includeInactive);
  }

  async get(id) {
    const cliente = await this.clientes.find(id);
    if (!cliente) throw new HttpError(404, 'NOT_FOUND', 'El cliente no existe');
    return cliente;
  }

  async create(entrada) {
    const datos = this.#validar(entrada);
    await this.#verificarCedula(datos.cedula, null);
    try {
      return await this.clientes.create(datos);
    } catch (error) {
      throw this.#traducirDuplicado(error);
    }
  }

  async update(id, entrada) {
    await this.get(id);
    const datos = this.#validar(entrada);
    await this.#verificarCedula(datos.cedula, id);
    try {
      await this.clientes.update(id, datos);
    } catch (error) {
      throw this.#traducirDuplicado(error);
    }
    return this.get(id);
  }

  async delete(id) {
    await this.get(id);
    await this.clientes.softDelete(id);
  }

  async setEstado(id, estado) {
    if (estado !== 0 && estado !== 1) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'El estado debe ser 0 (inactivo) o 1 (activo)', {
        fields: { estado: 'El estado debe ser 0 (inactivo) o 1 (activo)' },
      });
    }
    if (!(await this.clientes.findIncludingInactive(id))) {
      throw new HttpError(404, 'NOT_FOUND', 'El cliente no existe');
    }
    return this.clientes.setEstado(id, estado);
  }

  async #verificarCedula(cedula, exceptId) {
    if (await this.clientes.existsByCedula(cedula, exceptId)) {
      throw this.#conflicto();
    }
  }

  #conflicto() {
    const mensaje = 'Ya existe un cliente con esa cédula';
    return new HttpError(409, 'CONFLICT', mensaje, { fields: { cedula: mensaje } });
  }

  /** Si dos peticiones inserían la misma cédula a la vez, MySQL lo rechaza: también es 409. */
  #traducirDuplicado(error) {
    return error?.code === 'ER_DUP_ENTRY' ? this.#conflicto() : error;
  }

  /** Valida y limpia los datos. Responde 400 con el detalle de cada campo inválido. */
  #validar(entrada) {
    const e = entrada && typeof entrada === 'object' ? entrada : {};
    const texto = (clave) => (['string', 'number'].includes(typeof e[clave]) ? String(e[clave]).trim() : '');

    const nombres = texto('nombres');
    const apellidos = texto('apellidos');
    const cedula = texto('cedula');
    const email = texto('email');
    const telefono = texto('telefono');
    const ciudad = texto('ciudad');

    const fields = {};

    if (nombres === '') fields.nombres = 'Los nombres son obligatorios';
    else if (largo(nombres) > 50) fields.nombres = 'Los nombres no pueden tener más de 50 caracteres';

    if (apellidos === '') fields.apellidos = 'Los apellidos son obligatorios';
    else if (largo(apellidos) > 50) fields.apellidos = 'Los apellidos no pueden tener más de 50 caracteres';

    if (cedula === '') fields.cedula = 'La cédula es obligatoria';
    else if (!/^\d{10}$/.test(cedula)) fields.cedula = 'La cédula debe tener 10 dígitos';

    if (email === '') fields.email = 'El correo es obligatorio';
    else if (largo(email) > 100 || !EMAIL.test(email)) fields.email = 'Ingrese un correo válido';

    if (telefono !== '' && !/^\d{8,10}$/.test(telefono)) fields.telefono = 'El teléfono debe tener entre 8 y 10 dígitos';

    if (largo(ciudad) > 50) fields.ciudad = 'La ciudad no puede tener más de 50 caracteres';

    if (Object.keys(fields).length) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Hay campos inválidos', { fields });
    }

    return { nombres, apellidos, cedula, email, telefono: telefono || null, ciudad: ciudad || null };
  }
}
