import request from "supertest";

import { createApp } from "../../src/app.js";
import { loadConfig } from "../../src/config/env.js";
import { buildContainer } from "../../src/container.js";
import {
  FakeClientesRepository,
  FakeFacturasRepository,
  FakeUsuariosRepository,
} from "./fakes.js";

/** Aplicación completa (con sus capas reales) pero con repositorios en memoria. */
export function crearApp(entorno = {}) {
  const config = loadConfig({
    SESSION_SECRET: "secreto-de-pruebas-".repeat(3),
    ADMIN_EMAIL: "admin@demo.com",
    CORS_ALLOWED_ORIGIN: "http://localhost:4200",
    ...entorno,
  });
  const clientes = new FakeClientesRepository();
  const repositories = {
    usuarios: new FakeUsuariosRepository(),
    clientes,
    facturas: new FakeFacturasRepository(clientes),
  };
  const app = createApp({
    config,
    container: buildContainer({ config, repositories }),
  });
  return { app, config, repositories };
}

/**
 * Cliente HTTP que se comporta como el navegador: guarda las cookies y manda la cabecera
 * X-XSRF-TOKEN en los POST/PUT/DELETE (igual que hace Angular).
 */
export async function navegador(app, cabeceras = {}) {
  const agente = request.agent(app);
  const conCabeceras = (r) =>
    Object.entries(cabeceras).reduce((acc, [k, v]) => acc.set(k, v), r);
  let token = (await conCabeceras(agente.get("/api/auth/csrf"))).body.csrfToken;

  const api = {
    agente,
    get token() {
      return token;
    },
    get: (ruta) => conCabeceras(agente.get(ruta)),
    post: (ruta, cuerpo) =>
      conCabeceras(agente.post(ruta)).set("X-XSRF-TOKEN", token).send(cuerpo),
    put: (ruta, cuerpo) =>
      conCabeceras(agente.put(ruta)).set("X-XSRF-TOKEN", token).send(cuerpo),
    delete: (ruta) =>
      conCabeceras(agente.delete(ruta)).set("X-XSRF-TOKEN", token),
    async login(email, password) {
      const r = await api.post("/api/auth/login", { email, password });
      if (r.status === 200) token = r.body.csrfToken;
      return r;
    },
    async refrescarToken() {
      token = (await conCabeceras(agente.get("/api/auth/csrf"))).body.csrfToken;
    },
  };
  return api;
}

export const esperar = (ms) =>
  new Promise((resolver) => setTimeout(resolver, ms));

export const clienteValido = {
  nombres: "Ana",
  apellidos: "Torres",
  cedula: "1712345678",
  email: "ana@mail.com",
  telefono: "0991234567",
  ciudad: "Quito",
};
