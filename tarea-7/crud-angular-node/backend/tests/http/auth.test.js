import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { crearApp, navegador } from '../helpers/app.js';

describe('CSRF', () => {
  it('login SIN token CSRF -> 403 CSRF_INVALID', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.agente.post('/api/auth/login').send({ email: 'admin@demo.com', password: 'Admin123!' });
    assert.equal(r.status, 403);
    assert.equal(r.body.error.code, 'CSRF_INVALID');
  });

  it('login con token falso -> 403', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.agente.post('/api/auth/login').set('X-XSRF-TOKEN', 'falso').send({ email: 'admin@demo.com', password: 'Admin123!' });
    assert.equal(r.status, 403);
  });

  it('una mutación con sesión pero sin token -> 403', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');
    const r = await b.agente.post('/api/clientes').send({});
    assert.equal(r.status, 403);
    assert.equal(r.body.error.code, 'CSRF_INVALID');
  });

  it('el token de OTRA sesión no sirve', async () => {
    const { app } = crearApp();
    const a = await navegador(app);
    const otro = await navegador(app);
    const r = await a.agente.post('/api/auth/login').set('X-XSRF-TOKEN', otro.token).send({ email: 'admin@demo.com', password: 'Admin123!' });
    assert.equal(r.status, 403);
  });
});

describe('Login', () => {
  it('400 con datos inválidos y detalle por campo', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.post('/api/auth/login', { email: 'xx', password: '' });
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION_ERROR');
    assert.ok(r.body.error.details.fields.email);
    assert.ok(r.body.error.details.fields.password);
  });

  it('400 con JSON mal formado', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.agente.post('/api/auth/login').set('X-XSRF-TOKEN', b.token).set('Content-Type', 'application/json').send('{roto');
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'INVALID_JSON');
  });

  it('400 si el correo no es texto (ignora objetos y arreglos)', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.post('/api/auth/login', { email: { $ne: '' }, password: ['x'] });
    assert.equal(r.status, 400);
  });

  it('401 con credenciales incorrectas, siempre con el mismo mensaje', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const mala = await b.login('admin@demo.com', 'incorrecta');
    const noExiste = await b.login('nadie@demo.com', 'Clave123!');
    assert.equal(mala.status, 401);
    assert.equal(noExiste.status, 401);
    assert.equal(mala.body.error.message, noExiste.body.error.message);
  });

  it('200: devuelve el usuario y NO la contraseña ni el hash', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.login('admin@demo.com', 'Admin123!');
    assert.equal(r.status, 200);
    assert.equal(r.body.user.rol, 'admin');
    assert.doesNotMatch(JSON.stringify(r.body), /password|hash/i);
    assert.ok(r.body.csrfToken);
  });

  it('GET /api/auth/me devuelve el usuario con sesión', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    await b.login('usuario@demo.com', 'Usuario123!');
    const r = await b.get('/api/auth/me');
    assert.equal(r.status, 200);
    assert.equal(r.body.user.email, 'usuario@demo.com');
    assert.equal(r.body.user.esAdminPrincipal, false);
  });

  it('identifica la cuenta principal al recuperar una sesión existente', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');
    const r = await b.get('/api/auth/me');
    assert.equal(r.body.user.esAdminPrincipal, true);
  });

  it('429 al superar los intentos y con Retry-After; después ni la clave correcta entra', async () => {
    const { app } = crearApp({ LOGIN_MAX_ATTEMPTS: '3', LOGIN_LOCK_MINUTES: '15' });
    const b = await navegador(app);
    assert.equal((await b.login('admin@demo.com', 'a')).status, 401);
    assert.equal((await b.login('admin@demo.com', 'b')).status, 401);

    const bloqueado = await b.login('admin@demo.com', 'c');
    assert.equal(bloqueado.status, 429);
    assert.equal(bloqueado.body.error.code, 'TOO_MANY_ATTEMPTS');
    assert.equal(bloqueado.body.error.details.retryAfter, 900);
    assert.equal(bloqueado.headers['retry-after'], '900');

    assert.equal((await b.login('admin@demo.com', 'Admin123!')).status, 429);
    // otra cuenta no se ve afectada
    assert.equal((await b.login('usuario@demo.com', 'Usuario123!')).status, 200);
  });
});

describe('Rutas protegidas', () => {
  it('sin sesión: 401 UNAUTHENTICATED en clientes, me y logout', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    for (const r of [await b.get('/api/clientes'), await b.get('/api/clientes/1'), await b.get('/api/auth/me'), await b.post('/api/auth/logout')]) {
      assert.equal(r.status, 401);
      assert.equal(r.body.error.code, 'UNAUTHENTICATED');
    }
  });

  it('401 se evalúa antes que el CSRF (una sesión vencida no responde 403)', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    const r = await b.agente.post('/api/clientes').send({});
    assert.equal(r.status, 401);
  });
});
