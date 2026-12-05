import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ClientesService } from '../../src/services/clientes.service.js';
import { HttpError } from '../../src/utils/http-error.js';
import { clienteValido } from '../helpers/app.js';
import { FakeClientesRepository } from '../helpers/fakes.js';

const crear = () => new ClientesService({ clientes: new FakeClientesRepository() });

const fallaCon = async (promesa, status, code) => {
  try {
    await promesa;
  } catch (error) {
    assert.ok(error instanceof HttpError);
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return error;
  }
  assert.fail(`no lanzó ${status} ${code}`);
};

describe('ClientesService', () => {
  it('crea un cliente válido y devuelve su id', async () => {
    const cliente = await crear().create(clienteValido);
    assert.equal(cliente.id, 1);
    assert.equal(cliente.nombres, 'Ana');
  });

  it('400 con el detalle de cada campo obligatorio', async () => {
    const error = await fallaCon(crear().create({}), 400, 'VALIDATION_ERROR');
    for (const campo of ['nombres', 'apellidos', 'cedula', 'email']) {
      assert.ok(error.details.fields[campo], `falta el error de ${campo}`);
    }
  });

  it('400 si el cuerpo no es un objeto', async () => {
    await fallaCon(crear().create(null), 400, 'VALIDATION_ERROR');
    await fallaCon(crear().create('texto'), 400, 'VALIDATION_ERROR');
  });

  it('400 si la cédula no tiene 10 dígitos', async () => {
    const error = await fallaCon(crear().create({ ...clienteValido, cedula: '123' }), 400, 'VALIDATION_ERROR');
    assert.ok(error.details.fields.cedula);
  });

  it('400 si el correo es inválido', async () => {
    const error = await fallaCon(crear().create({ ...clienteValido, email: 'xx' }), 400, 'VALIDATION_ERROR');
    assert.ok(error.details.fields.email);
  });

  it('400 si los nombres superan 50 caracteres', async () => {
    const error = await fallaCon(crear().create({ ...clienteValido, nombres: 'a'.repeat(51) }), 400, 'VALIDATION_ERROR');
    assert.ok(error.details.fields.nombres);
  });

  it('cuenta caracteres y no bytes (50 letras con tilde son válidas)', async () => {
    const cliente = await crear().create({ ...clienteValido, nombres: 'á'.repeat(50) });
    assert.equal(Array.from(cliente.nombres).length, 50);
  });

  it('el teléfono y la ciudad son opcionales', async () => {
    const cliente = await crear().create({ ...clienteValido, telefono: '', ciudad: '' });
    assert.equal(cliente.telefono, null);
    assert.equal(cliente.ciudad, null);
  });

  it('409 si la cédula ya existe', async () => {
    const servicio = crear();
    await servicio.create(clienteValido);
    const error = await fallaCon(servicio.create(clienteValido), 409, 'CONFLICT');
    assert.ok(error.details.fields.cedula);
  });

  it('409 si MySQL rechaza un duplicado por una carrera entre dos peticiones', async () => {
    const repositorio = new FakeClientesRepository();
    repositorio.create = async () => {
      throw Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' });
    };
    await fallaCon(new ClientesService({ clientes: repositorio }).create(clienteValido), 409, 'CONFLICT');
  });

  it('actualizar puede conservar su propia cédula', async () => {
    const servicio = crear();
    const cliente = await servicio.create(clienteValido);
    const actualizado = await servicio.update(cliente.id, { ...clienteValido, nombres: 'Ana María' });
    assert.equal(actualizado.nombres, 'Ana María');
  });

  it('404 al consultar, actualizar o eliminar un cliente inexistente', async () => {
    const servicio = crear();
    await fallaCon(servicio.get(99), 404, 'NOT_FOUND');
    await fallaCon(servicio.update(99, clienteValido), 404, 'NOT_FOUND');
    await fallaCon(servicio.delete(99), 404, 'NOT_FOUND');
  });

  it('marca un cliente inactivo sin borrarlo y permite reactivarlo', async () => {
    const servicio = crear();
    const cliente = await servicio.create(clienteValido);
    await servicio.delete(cliente.id);
    assert.equal((await servicio.list()).length, 0);
    assert.equal((await servicio.list(true))[0].estado, 0);
    await servicio.setEstado(cliente.id, 1);
    assert.equal((await servicio.list()).length, 1);
    assert.equal((await servicio.get(cliente.id)).estado, 1);
  });

  it('rechaza estados distintos de 0 o 1', async () => {
    const servicio = crear();
    const cliente = await servicio.create(clienteValido);
    await fallaCon(servicio.setEstado(cliente.id, 2), 400, 'VALIDATION_ERROR');
  });
});
