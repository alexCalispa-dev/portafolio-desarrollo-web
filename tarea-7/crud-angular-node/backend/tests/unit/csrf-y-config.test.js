import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadConfig } from '../../src/config/env.js';
import { tokensMatch } from '../../src/security/csrf.js';

describe('tokensMatch (CSRF)', () => {
  it('tokens iguales coinciden', () => assert.equal(tokensMatch('abc123', 'abc123'), true));
  it('tokens distintos no coinciden', () => assert.equal(tokensMatch('abc123', 'otro00'), false));
  it('tokens de distinto largo no coinciden (y no lanza error)', () => assert.equal(tokensMatch('abc', 'abcd'), false));
  it('un token vacío o ausente nunca es válido', () => {
    assert.equal(tokensMatch('', ''), false);
    assert.equal(tokensMatch('abc', ''), false);
    assert.equal(tokensMatch(undefined, 'abc'), false);
    assert.equal(tokensMatch('abc', undefined), false);
  });
});

describe('loadConfig', () => {
  const base = {
    SESSION_SECRET: 'un-secreto-suficientemente-largo-para-las-pruebas',
    ADMIN_EMAIL: 'admin@demo.com',
  };

  it('aplica valores por defecto seguros', () => {
    const config = loadConfig(base);
    assert.equal(config.port, 3000);
    assert.equal(config.cookie.sameSite, 'strict');
    assert.equal(config.cookie.secure, false);
    assert.equal(config.session.idleMs, 30 * 60_000);
    assert.equal(config.login.maxAttempts, 5);
  });

  it('SESSION_SECRET es obligatorio (no hay secretos en el código)', () => {
    assert.throws(() => loadConfig({}), /SESSION_SECRET/);
  });

  it('ADMIN_EMAIL es obligatorio para identificar la cuenta administradora principal', () => {
    assert.throws(() => loadConfig({ SESSION_SECRET: base.SESSION_SECRET }), /ADMIN_EMAIL/);
    assert.throws(() => loadConfig({ ...base, ADMIN_EMAIL: 'correo-inválido' }), /ADMIN_EMAIL/);
  });

  it('en producción rechaza el secreto de ejemplo o uno corto', () => {
    assert.throws(() => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'cambie-este-valor-por-un-secreto-largo-y-aleatorio' }), /producción/);
    assert.throws(() => loadConfig({ NODE_ENV: 'production', SESSION_SECRET: 'corto' }), /producción/);
  });

  it('SameSite=None exige Secure', () => {
    assert.throws(() => loadConfig({ ...base, COOKIE_SAMESITE: 'None' }), /COOKIE_SECURE/);
    assert.doesNotThrow(() => loadConfig({ ...base, COOKIE_SAMESITE: 'None', COOKIE_SECURE: 'true' }));
  });

  it('rechaza valores inválidos', () => {
    assert.throws(() => loadConfig({ ...base, COOKIE_SAMESITE: 'xx' }), /COOKIE_SAMESITE/);
    assert.throws(() => loadConfig({ ...base, DB_NAME: 'mala;base' }), /DB_NAME/);
    assert.throws(() => loadConfig({ ...base, PORT: 'abc' }), /PORT/);
  });
});
