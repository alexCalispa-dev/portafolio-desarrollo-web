import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AuthService } from '../../src/services/auth.service.js';
import { HttpError } from '../../src/utils/http-error.js';
import { FakeUsuariosRepository } from '../helpers/fakes.js';

const crear = (opciones = {}) => {
  const usuarios = new FakeUsuariosRepository();
  return { usuarios, servicio: new AuthService({ usuarios, adminEmail: 'admin@demo.com', ...opciones }) };
};

const fallaCon = async (promesa, status, code) => {
  try {
    await promesa;
  } catch (error) {
    assert.ok(error instanceof HttpError, `esperaba HttpError y fue ${error}`);
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return error;
  }
  assert.fail(`no lanzó ${status} ${code}`);
};

describe('AuthService', () => {
  it('400 si el correo es inválido', async () => {
    const error = await fallaCon(crear().servicio.login('no-es-correo', 'x'), 400, 'VALIDATION_ERROR');
    assert.ok(error.details.fields.email);
  });

  it('400 si falta la contraseña', async () => {
    const error = await fallaCon(crear().servicio.login('admin@demo.com', ''), 400, 'VALIDATION_ERROR');
    assert.ok(error.details.fields.password);
  });

  it('401 si el usuario no existe', async () => {
    await fallaCon(crear().servicio.login('nadie@demo.com', 'Clave123!'), 401, 'INVALID_CREDENTIALS');
  });

  it('401 si la contraseña es incorrecta', async () => {
    await fallaCon(crear().servicio.login('admin@demo.com', 'mala'), 401, 'INVALID_CREDENTIALS');
  });

  it('el mensaje no revela si el usuario existe', async () => {
    const { servicio } = crear();
    const a = await fallaCon(servicio.login('nadie@demo.com', 'x'), 401, 'INVALID_CREDENTIALS');
    const b = await fallaCon(servicio.login('admin@demo.com', 'x'), 401, 'INVALID_CREDENTIALS');
    assert.equal(a.message, b.message);
  });

  it('login correcto devuelve el usuario SIN el hash', async () => {
    const usuario = await crear().servicio.login('admin@demo.com', 'Admin123!');
    assert.equal(usuario.email, 'admin@demo.com');
    assert.equal(usuario.rol, 'admin');
    assert.equal(usuario.esAdminPrincipal, true);
    assert.equal('password_hash' in usuario, false);
  });

  it('429 al llegar al máximo de intentos fallidos', async () => {
    const { servicio } = crear({ maxIntentos: 3, minutosBloqueo: 15 });
    await fallaCon(servicio.login('admin@demo.com', 'a'), 401, 'INVALID_CREDENTIALS');
    await fallaCon(servicio.login('admin@demo.com', 'b'), 401, 'INVALID_CREDENTIALS');
    const error = await fallaCon(servicio.login('admin@demo.com', 'c'), 429, 'TOO_MANY_ATTEMPTS');
    assert.equal(error.details.retryAfter, 900);
    assert.equal(error.headers['Retry-After'], '900');
  });

  it('cuenta bloqueada: ni con la contraseña correcta entra', async () => {
    const { servicio } = crear({ maxIntentos: 1 });
    await fallaCon(servicio.login('admin@demo.com', 'mala'), 429, 'TOO_MANY_ATTEMPTS');
    await fallaCon(servicio.login('admin@demo.com', 'Admin123!'), 429, 'TOO_MANY_ATTEMPTS');
  });

  it('un login correcto reinicia los intentos fallidos', async () => {
    const { servicio, usuarios } = crear({ maxIntentos: 3 });
    await fallaCon(servicio.login('admin@demo.com', 'mala'), 401, 'INVALID_CREDENTIALS');
    await servicio.login('admin@demo.com', 'Admin123!');
    assert.equal(usuarios.filas.get('admin@demo.com').intentos_fallidos, 0);
  });
});
