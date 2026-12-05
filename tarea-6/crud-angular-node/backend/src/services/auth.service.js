import bcrypt from 'bcryptjs';

import { HttpError } from '../utils/http-error.js';

/** Hash de una contraseña cualquiera. Se verifica cuando el correo no existe para tardar lo mismo
 *  y no revelar si el usuario existe. */
const HASH_FICTICIO = '$2b$10$kDyGHR.y.gw.Cvtqb9X8G.YWtghnv.tgcQrPP55LYQ/YI6a2P9L5W';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reglas del inicio de sesión: validación, contraseña y bloqueo por intentos fallidos. */
export class AuthService {
  /**
   * @param {{ usuarios: object, adminEmail?: string, maxIntentos?: number, minutosBloqueo?: number }} deps
   */
  constructor({ usuarios, adminEmail, maxIntentos = 5, minutosBloqueo = 15 }) {
    this.usuarios = usuarios;
    this.adminEmail = adminEmail?.toLowerCase();
    this.maxIntentos = maxIntentos;
    this.minutosBloqueo = minutosBloqueo;
  }

  /** @returns {Promise<{id:number,nombre:string,email:string,rol:string}>} */
  async login(email, password) {
    this.#validar(email, password);

    const usuario = await this.usuarios.findByEmail(email);

    // Cuenta bloqueada por demasiados intentos -> 429
    if (usuario && Number(usuario.segundos_bloqueo) > 0) {
      throw this.#bloqueado(Number(usuario.segundos_bloqueo));
    }

    const correcta = await bcrypt.compare(password, usuario?.password_hash ?? HASH_FICTICIO);

    if (!usuario || !correcta) {
      if (usuario && (await this.usuarios.registrarFallo(usuario.id, this.maxIntentos, this.minutosBloqueo))) {
        throw this.#bloqueado(this.minutosBloqueo * 60);
      }
      // Mismo mensaje para "no existe" y "contraseña incorrecta"
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos');
    }

    await this.usuarios.reiniciarFallos(usuario.id);
    return {
      id: Number(usuario.id),
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      esAdminPrincipal: this.isAdminPrincipal(usuario),
    };
  }

  isAdminPrincipal(usuario) {
    return (
      usuario?.rol === 'admin' &&
      typeof usuario.email === 'string' &&
      usuario.email.toLowerCase() === this.adminEmail
    );
  }

  #validar(email, password) {
    const fields = {};
    if (email === '') fields.email = 'El correo es obligatorio';
    else if (email.length > 100 || !EMAIL.test(email)) fields.email = 'Ingrese un correo válido';

    if (password === '') fields.password = 'La contraseña es obligatoria';
    else if (password.length > 200) fields.password = 'La contraseña es demasiado larga';

    if (Object.keys(fields).length) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Datos inválidos', { fields });
    }
  }

  #bloqueado(segundos) {
    return new HttpError(
      429,
      'TOO_MANY_ATTEMPTS',
      'Demasiados intentos fallidos. Intente nuevamente más tarde',
      { retryAfter: segundos },
      { 'Retry-After': String(segundos) },
    );
  }
}
