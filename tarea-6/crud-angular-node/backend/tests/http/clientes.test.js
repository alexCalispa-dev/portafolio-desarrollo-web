import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { clienteValido, crearApp, navegador } from '../helpers/app.js';

async function admin() {
  const { app, repositories } = crearApp();
  const b = await navegador(app);
  await b.login('admin@demo.com', 'Admin123!');
  return { app, b, repositories };
}

describe('CRUD de clientes', () => {
  it('lista vacía -> 200', async () => {
    const { b } = await admin();
    const r = await b.get('/api/clientes');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.data, []);
  });

  it('inserta (201 + Location), consulta, actualiza y da de baja/reactiva', async () => {
    const { b } = await admin();

    const creado = await b.post('/api/clientes', clienteValido);
    assert.equal(creado.status, 201);
    const id = creado.body.data.id;
    assert.equal(creado.body.data.estado, 1);
    assert.equal(creado.headers.location, `/api/clientes/${id}`);

    const lista = await b.get('/api/clientes');
    assert.equal(lista.body.data.length, 1);

    assert.equal((await b.get(`/api/clientes/${id}`)).body.data.cedula, clienteValido.cedula);

    const editado = await b.put(`/api/clientes/${id}`, { ...clienteValido, nombres: 'Editado' });
    assert.equal(editado.status, 200);
    assert.equal(editado.body.data.nombres, 'Editado');

    const borrado = await b.delete(`/api/clientes/${id}`);
    assert.equal(borrado.status, 204);
    assert.equal((await b.get(`/api/clientes/${id}`)).status, 404);
    assert.deepEqual((await b.get('/api/clientes')).body.data, []);

    const inactivos = await b.get('/api/clientes?incluirInactivos=true');
    assert.equal(inactivos.body.data[0].estado, 0);
    const reactivado = await b.put(`/api/clientes/${id}/estado`, { estado: 1 });
    assert.equal(reactivado.status, 200);
    assert.equal(reactivado.body.data.estado, 1);
    assert.equal((await b.get('/api/clientes')).body.data.length, 1);
  });

  it('400 con el detalle de los campos inválidos', async () => {
    const { b } = await admin();
    const r = await b.post('/api/clientes', { nombres: '', apellidos: '', cedula: '12', email: 'mal' });
    assert.equal(r.status, 400);
    assert.deepEqual(Object.keys(r.body.error.details.fields).sort(), ['apellidos', 'cedula', 'email', 'nombres']);
  });

  it('409 con la cédula repetida (también al editar otro cliente)', async () => {
    const { b } = await admin();
    await b.post('/api/clientes', clienteValido);
    const dup = await b.post('/api/clientes', clienteValido);
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'CONFLICT');

    const otro = await b.post('/api/clientes', { ...clienteValido, cedula: '0923456789' });
    const choque = await b.put(`/api/clientes/${otro.body.data.id}`, clienteValido);
    assert.equal(choque.status, 409);
  });

  it('404 con un id inexistente o que no es número', async () => {
    const { b } = await admin();
    assert.equal((await b.get('/api/clientes/9999')).status, 404);
    assert.equal((await b.get('/api/clientes/abc')).status, 404);
    assert.equal((await b.put('/api/clientes/9999', clienteValido)).status, 404);
  });

  it('no permite inyectar campos extra (el cliente solo guarda los suyos)', async () => {
    const { b } = await admin();
    const r = await b.post('/api/clientes', { ...clienteValido, id: 999, rol: 'admin', creado_en: 'x' });
    assert.equal(r.status, 201);
    assert.notEqual(r.body.data.id, 999);
    assert.equal('rol' in r.body.data, false);
  });
});

describe('Roles (403)', () => {
  it('un usuario normal puede listar y crear, pero NO eliminar', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    await b.login('usuario@demo.com', 'Usuario123!');

    assert.equal((await b.get('/api/clientes')).status, 200);
    const creado = await b.post('/api/clientes', clienteValido);
    assert.equal(creado.status, 201);

    const r = await b.delete(`/api/clientes/${creado.body.data.id}`);
    assert.equal(r.status, 403);
    assert.equal(r.body.error.code, 'FORBIDDEN');
    assert.equal((await b.get(`/api/clientes/${creado.body.data.id}`)).status, 200);   // sigue existiendo
  });

  it('un administrador distinto de ADMIN_EMAIL no puede usar funciones administrativas', async () => {
    const { app, repositories } = crearApp();
    repositories.usuarios.agregar({
      id: 3,
      nombre: 'Otro admin',
      email: 'otro-admin@demo.com',
      password: 'OtroAdmin123!',
      rol: 'admin',
    });
    const b = await navegador(app);
    await b.login('otro-admin@demo.com', 'OtroAdmin123!');
    const creado = await b.post('/api/clientes', clienteValido);

    assert.equal((await b.delete(`/api/clientes/${creado.body.data.id}`)).status, 403);
    assert.equal((await b.get('/api/clientes?incluirInactivos=true')).status, 403);
    assert.equal((await b.put(`/api/clientes/${creado.body.data.id}/estado`, { estado: 0 })).status, 403);
  });
});
