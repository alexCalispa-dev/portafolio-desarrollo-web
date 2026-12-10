const SECRETO_DE_EJEMPLO = 'cambie-este-valor-por-un-secreto-largo-y-aleatorio';

const numero = (valor, porDefecto) => (valor === undefined || valor === '' ? porDefecto : Number(valor));
const booleano = (valor, porDefecto = false) =>
  valor === undefined || valor === '' ? porDefecto : ['1', 'true', 'yes', 'on'].includes(String(valor).toLowerCase());

/**
 * Lee y VALIDA la configuración a partir de variables de entorno.
 * Si algo está mal, el servidor no arranca y dice exactamente qué corregir.
 * @param {Record<string,string|undefined>} env
 */
export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV ?? 'development';

  const config = {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    debug: booleano(env.APP_DEBUG, false),
    port: numero(env.PORT, 3000),
    db: {
      host: env.DB_HOST ?? '127.0.0.1',
      port: numero(env.DB_PORT, 3306),
      name: env.DB_NAME ?? 'crud_angular',
      user: env.DB_USER ?? 'root',
      password: env.DB_PASS ?? '',
    },
    autoMigrate: booleano(env.AUTO_MIGRATE, true),
    seedDemo: booleano(env.SEED_DEMO, true),
    session: {
      name: env.SESSION_NAME ?? 'app_session',
      secret: env.SESSION_SECRET,
      idleMs: Math.round(numero(env.SESSION_IDLE_MINUTES, 30) * 60_000),
      absoluteMs: Math.round(numero(env.SESSION_ABSOLUTE_MINUTES, 480) * 60_000),
    },
    cookie: {
      secure: booleano(env.COOKIE_SECURE, false),
      sameSite: String(env.COOKIE_SAMESITE ?? 'Strict').toLowerCase(),
    },
    trustProxy: numero(env.TRUST_PROXY, 0),
    corsOrigin: env.CORS_ALLOWED_ORIGIN || null,
    login: {
      maxAttempts: numero(env.LOGIN_MAX_ATTEMPTS, 5),
      lockMinutes: numero(env.LOGIN_LOCK_MINUTES, 15),
    },
    demo: {
      adminEmail: env.ADMIN_EMAIL?.trim(),
      adminPassword: env.ADMIN_PASSWORD,
      userEmail: env.USER_EMAIL,
      userPassword: env.USER_PASSWORD,
    },
  };

  const problemas = [];
  if (!config.session.secret) {
    problemas.push('Falta SESSION_SECRET en el archivo .env (clave para firmar la cookie de sesión).');
  } else if (config.isProduction && (config.session.secret === SECRETO_DE_EJEMPLO || config.session.secret.length < 32)) {
    problemas.push('En producción SESSION_SECRET debe ser propio, aleatorio y de al menos 32 caracteres.');
  }
  if (!config.demo.adminEmail) {
    problemas.push('Falta ADMIN_EMAIL en el archivo .env (correo de la cuenta administradora principal).');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.demo.adminEmail)) {
    problemas.push('ADMIN_EMAIL debe ser un correo válido para identificar la cuenta administradora principal.');
  }
  if (!['strict', 'lax', 'none'].includes(config.cookie.sameSite)) {
    problemas.push('COOKIE_SAMESITE debe ser Strict, Lax o None.');
  }
  if (config.cookie.sameSite === 'none' && !config.cookie.secure) {
    problemas.push('COOKIE_SAMESITE=None exige COOKIE_SECURE=true.');
  }
  if (!/^[A-Za-z0-9_]+$/.test(config.db.name)) {
    problemas.push('DB_NAME solo puede tener letras, números y guion bajo.');
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    problemas.push('PORT debe ser un número entre 1 y 65535.');
  }
  if (problemas.length) {
    throw new Error('Configuración inválida:\n - ' + problemas.join('\n - '));
  }
  return config;
}
