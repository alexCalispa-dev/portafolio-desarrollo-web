import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import request from 'supertest';

import { crearApp, esperar, navegador } from '../helpers/app.js';

const cookie = (respuesta, nombre) => (respuesta.headers['set-cookie'] ?? []).find((c) => c.startsWith(nombre + '='));
const valorCookie = (c) => decodeURIComponent(c.split(';')[0].split('=').slice(1).join('='));

describe('Cookies de sesión', () => {
  it('la cookie app_session es HttpOnly + SameSite=Strict y la XSRF-TOKEN es legible por JS', async () => {
    const { app } = crearApp();
    const r = await request(app).get('/api/auth/csrf');

    assert.equal(r.status, 200);
    const sesion = cookie(r, 'app_session');
    const xsrf = cookie(r, 'XSRF-TOKEN');
    assert.ok(sesion, 'falta la cookie de sesión con nombre propio');
    assert.match(sesion, /HttpOnly/i);
    assert.match(sesion, /SameSite=Strict/i);
    assert.ok(xsrf, 'falta la cookie XSRF-TOKEN');
    assert.doesNotMatch(xsrf, /HttpOnly/i);
    assert.equal(valorCookie(xsrf), r.body.csrfToken);
  });

  it('con COOKIE_SECURE=true ambas cookies llevan Secure y se envía HSTS', async () => {
    const { app } = crearApp({ COOKIE_SECURE: 'true', TRUST_PROXY: '1' });
    const r = await request(app).get('/api/auth/csrf').set('X-Forwarded-Proto', 'https');

    assert.match(cookie(r, 'app_session'), /Secure/i);
    assert.match(cookie(r, 'XSRF-TOKEN'), /Secure/i);
    assert.ok(r.headers['strict-transport-security']);
  });

  it('el nombre de la cookie de sesión es configurable', async () => {
    const { app } = crearApp({ SESSION_NAME: 'mi_sesion' });
    const r = await request(app).get('/api/auth/csrf');
    assert.ok(cookie(r, 'mi_sesion'));
  });

  it('el login regenera el ID de sesión y renueva el token CSRF (anti fijación de sesión)', async () => {
    const { app } = crearApp();
    const antes = await request(app).get('/api/auth/csrf');
    const sesionAntes = cookie(antes, 'app_session').split(';')[0];

    const login = await request(app)
      .post('/api/auth/login')
      .set('Cookie', [sesionAntes, `XSRF-TOKEN=${antes.body.csrfToken}`])
      .set('X-XSRF-TOKEN', antes.body.csrfToken)
      .send({ email: 'admin@demo.com', password: 'Admin123!' });

    assert.equal(login.status, 200);
    const sesionDespues = cookie(login, 'app_session').split(';')[0];
    assert.notEqual(sesionDespues, sesionAntes, 'el ID de sesión debe cambiar');
    assert.notEqual(login.body.csrfToken, antes.body.csrfToken, 'el token CSRF debe cambiar');

    // el ID viejo ya no sirve
    const conSesionVieja = await request(app).get('/api/clientes').set('Cookie', sesionAntes);
    assert.equal(conSesionVieja.status, 401);
  });

  it('una cookie de sesión inventada no da acceso', async () => {
    const { app } = crearApp();
    const r = await request(app).get('/api/clientes').set('Cookie', 'app_session=s%3Ainventada.firmafalsa');
    assert.equal(r.status, 401);
    assert.equal(r.body.error.code, 'UNAUTHENTICATED');
  });

  it('logout vacía la sesión y expira ambas cookies', async () => {
    const { app } = crearApp();
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');

    const salir = await b.post('/api/auth/logout');
    assert.equal(salir.status, 200);
    assert.match(cookie(salir, 'app_session'), /Expires=Thu, 01 Jan 1970/i);
    assert.match(cookie(salir, 'XSRF-TOKEN'), /Expires=Thu, 01 Jan 1970/i);

    const despues = await b.get('/api/clientes');
    assert.equal(despues.status, 401);
  });
});

describe('Expiración de la sesión', () => {
  it('por inactividad: 401 SESSION_EXPIRED y luego UNAUTHENTICATED', async () => {
    const { app } = crearApp({ SESSION_IDLE_MINUTES: '0.005' });   // 300 ms
    const b = await navegador(app);
    assert.equal((await b.login('admin@demo.com', 'Admin123!')).status, 200);
    assert.equal((await b.get('/api/auth/me')).status, 200);

    await esperar(450);
    const vencida = await b.get('/api/auth/me');
    assert.equal(vencida.status, 401);
    assert.equal(vencida.body.error.code, 'SESSION_EXPIRED');

    const siguiente = await b.get('/api/auth/me');
    assert.equal(siguiente.body.error.code, 'UNAUTHENTICATED');
  });

  it('por duración máxima, aunque el usuario siga activo', async () => {
    const { app } = crearApp({ SESSION_ABSOLUTE_MINUTES: '0.005' });
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');

    await esperar(200);
    assert.equal((await b.get('/api/auth/me')).status, 200);   // sigue activo
    await esperar(200);
    const vencida = await b.get('/api/auth/me');
    assert.equal(vencida.body.error.code, 'SESSION_EXPIRED');
  });

  it('una sesión activa se mantiene viva', async () => {
    const { app } = crearApp({ SESSION_IDLE_MINUTES: '0.01' });    // 600 ms
    const b = await navegador(app);
    await b.login('admin@demo.com', 'Admin123!');
    for (let i = 0; i < 3; i++) {
      await esperar(300);
      assert.equal((await b.get('/api/auth/me')).status, 200);
    }
  });
});
