import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

import { connectDatabase, connectServer } from './pool.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const CARPETAS = {
  schema: path.join(aqui, 'migrations'),
  seed: path.join(aqui, 'seeds'),
};

async function listar(carpeta) {
  const archivos = await readdir(carpeta);
  return archivos.filter((f) => f.endsWith('.js')).sort();
}

async function cargar(carpeta, archivo) {
  return import(pathToFileURL(path.join(carpeta, archivo)).href);
}

/** Abre la base (creándola si no existe) y asegura la tabla que registra las migraciones. */
async function abrir(config) {
  const servidor = await connectServer(config);
  await servidor.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` CHARACTER SET utf8mb4`);
  await servidor.end();

  const db = await connectDatabase(config);
  await db.query(`CREATE TABLE IF NOT EXISTS migraciones (
    nombre      VARCHAR(100) PRIMARY KEY,
    aplicada_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);
  return db;
}

async function yaAplicadas(db) {
  const [filas] = await db.query('SELECT nombre FROM migraciones');
  return new Set(filas.map((f) => f.nombre));
}

/**
 * Aplica SOLO lo que falta (cada archivo se ejecuta una única vez y queda registrado).
 *  - migrations/: estructura de la base de datos
 *  - seeds/: datos de demostración (solo si SEED_DEMO=true)
 * Es seguro ejecutarla las veces que sea: nunca borra datos.
 */
export async function migrate(config, log = () => {}) {
  const db = await abrir(config);
  const aplicadas = [];
  try {
    const hechas = await yaAplicadas(db);
    const grupos = [['schema', ''], ...(config.seedDemo ? [['seed', 'seed:']] : [])];

    for (const [tipo, prefijo] of grupos) {
      for (const archivo of await listar(CARPETAS[tipo])) {
        const nombre = prefijo + archivo.replace(/\.js$/, '');
        if (hechas.has(nombre)) continue;

        const modulo = await cargar(CARPETAS[tipo], archivo);
        await modulo.up(db, config);
        await db.query('INSERT INTO migraciones (nombre) VALUES (?)', [nombre]);
        aplicadas.push(nombre);
        log(`  aplicada: ${nombre}`);
      }
    }
  } finally {
    await db.end();
  }
  return aplicadas;
}

/** Lista cada migración y si ya se aplicó. */
export async function status(config) {
  const db = await abrir(config);
  try {
    const hechas = await yaAplicadas(db);
    const resultado = [];
    for (const [tipo, prefijo] of [['schema', ''], ['seed', 'seed:']]) {
      for (const archivo of await listar(CARPETAS[tipo])) {
        const nombre = prefijo + archivo.replace(/\.js$/, '');
        resultado.push({ nombre, aplicada: hechas.has(nombre) });
      }
    }
    return resultado;
  } finally {
    await db.end();
  }
}

/** Revierte la ÚLTIMA migración de estructura (borra sus tablas y los datos que tengan). */
export async function rollback(config, log = () => {}) {
  const db = await abrir(config);
  try {
    const hechas = await yaAplicadas(db);
    const archivos = (await listar(CARPETAS.schema)).filter((a) => hechas.has(a.replace(/\.js$/, '')));
    const ultimo = archivos.at(-1);
    if (!ultimo) return null;

    const modulo = await cargar(CARPETAS.schema, ultimo);
    await modulo.down(db, config);
    const nombre = ultimo.replace(/\.js$/, '');
    await db.query('DELETE FROM migraciones WHERE nombre = ?', [nombre]);
    // los datos de demostración dependían de esas tablas: se vuelven a poder aplicar
    await db.query("DELETE FROM migraciones WHERE nombre LIKE 'seed:%'");
    log(`  revertida: ${nombre}`);
    return nombre;
  } finally {
    await db.end();
  }
}
