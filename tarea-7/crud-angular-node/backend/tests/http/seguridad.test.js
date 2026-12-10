import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import request from 'supertest';

import { crearApp, navegador } from '../helpers/app.js';

describe('Cabeceras de seguridad y errores', () => {
  it('/api/health responde sin crear sesión', async () => {
    const { app } = crearApp();
    const r = await request(app).get('/api/health');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { status: 'ok' });
    assert.equal(r.headers['set-cookie'], undefined);
  });

  it('las respuestas llevan cabeceras de seguridad y no se guardan en caché', async () => {
    const { app } = crearApp();
    const r = await request(app).get('/api/auth/csrf');
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.equal(r.headers['cache-control'], 'no-store');
    assert.ok(r.headers['content-security-policy']);
    assert.equal(r.headers['x-powered-by'], undefined);
  });

  it('404 en JSON para rutas inexistentes', async () => {
    const { app } = crearApp();
    const r = await request(app).get('/api/nada');
    assert.equal(r.status, 404);
    assert.equal(r.body.error.code, 'NOT_FOUND');
  });

  it('405 con la cabecera Allow cuando el método no está permitido', async () => {
    const { app } = crearApp();
    const r = await request(app).patch('/api/clientes');
    assert.equal(r.status, 405);
    assert.equal(r.body.error.code, 'METHOD_NOT_ALLOWED');
    assert.equal(r.headers.allow, 'GET, POST');
  });

  it('413 si el cuerpo es demasiado grande', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.post('/api/auth/login', { email: 'a@a.com', password: 'x'.repeat(20_000) });
    assert.equal(r.status, 413);
  });

  it('un error inesperado devuelve 500 sin filtrar detalles', async () => {
    const { app, repositories } = crearApp();
    repositories.clientes.all = async () => {
      throw new Error('contraseña de la base: secreto123');
    };
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');

    const silencio = console.error;
    console.error = () => {};
    const r = await b.get('/api/clientes');
    console.error = silencio;

    assert.equal(r.status, 500);
    assert.equal(r.body.error.code, 'INTERNAL_ERROR');
    assert.doesNotMatch(JSON.stringify(r.body), /secreto123/);
  });

  it('con APP_DEBUG=true el 500 muestra el detalle (solo desarrollo)', async () => {
    const { app, repositories } = crearApp({ APP_DEBUG: 'true' });
    repositories.clientes.all = async () => {
      throw new Error('detalle visible');
    };
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');

    const silencio = console.error;
    console.error = () => {};
    const r = await b.get('/api/clientes');
    console.error = silencio;
    assert.equal(r.body.error.message, 'detalle visible');
  });
});

describe('CORS', () => {
  it('permite el origen configurado, con credenciales', async () => {
    const { app } = crearApp();
    const r = await request(app).options('/api/clientes').set('Origin', 'http://localhost:4200').set('Access-Control-Request-Method', 'POST');
    assert.equal(r.headers['access-control-allow-origin'], 'http://localhost:4200');
    assert.equal(r.headers['access-control-allow-credentials'], 'true');
  });

  it('NO da permisos a otro origen', async () => {
    const { app } = crearApp();
    const r = await request(app).options('/api/clientes').set('Origin', 'http://sitio-malo.com').set('Access-Control-Request-Method', 'POST');
    assert.equal(r.headers['access-control-allow-origin'], undefined);
  });

  it('sin CORS_ALLOWED_ORIGIN no se envían cabeceras CORS', async () => {
    const { app } = crearApp({ CORS_ALLOWED_ORIGIN: '' });
    const r = await request(app).get('/api/health').set('Origin', 'http://localhost:4200');
    assert.equal(r.headers['access-control-allow-origin'], undefined);
  });
});
