import dotenv from 'dotenv';

import { loadConfig } from '../config/env.js';
import { migrate, rollback, status } from './migrate.js';

dotenv.config({ quiet: true });

const [comando = 'up', ...opciones] = process.argv.slice(2);

try {
  const config = loadConfig();

  if (comando === 'up') {
    const aplicadas = await migrate(config, console.log);
    console.log(aplicadas.length ? `Listo: ${aplicadas.length} aplicada(s).` : 'La base de datos ya estaba al día.');
  } else if (comando === 'status') {
    for (const m of await status(config)) {
      console.log(`${m.aplicada ? '[x]' : '[ ]'} ${m.nombre}`);
    }
  } else if (comando === 'down') {
    if (!opciones.includes('--yes')) {
      console.log('ATENCIÓN: esto BORRA las tablas de la última migración y sus datos.');
      console.log('Si está seguro, ejecute:  npm run migrate:down -- --yes');
      process.exit(1);
    }
    const revertida = await rollback(config, console.log);
    console.log(revertida ? 'Listo.' : 'No hay migraciones para revertir.');
  } else {
    console.log('Uso: npm run migrate | npm run migrate:status | npm run migrate:down -- --yes');
    process.exit(1);
  }
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
