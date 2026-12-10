import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clienteValido, crearApp, navegador } from "../helpers/app.js";

const entradaFactura = (clienteId, cambios = {}) => ({
  cliente_id: clienteId,
  concepto: "Consulta general",
  cantidad: 2,
  precio_unitario: 25.5,
  ...cambios,
});

async function adminConPaciente() {
  const { app } = crearApp();
  const b = await navegador(app);
  await b.login("admin@demo.com", "Admin123!");
  const paciente = await b.post("/api/clientes", clienteValido);
  return { b, paciente: paciente.body.data };
}

describe("Facturación interna", () => {
  it("guarda y lista una factura con copia de los datos del paciente y total calculado", async () => {
    const { b, paciente } = await adminConPaciente();
    const creada = await b.post("/api/facturas", entradaFactura(paciente.id));

    assert.equal(creada.status, 201);
    assert.equal(
      creada.headers.location,
      `/api/facturas/${creada.body.data.id}`,
    );
    assert.equal(creada.body.data.referencia, "INT-000001");
    assert.equal(creada.body.data.cliente_nombres, paciente.nombres);
    assert.equal(creada.body.data.concepto, "Consulta general");
    assert.equal(creada.body.data.subtotal, 51);

    const lista = await b.get("/api/facturas");
    assert.equal(lista.status, 200);
    assert.deepEqual(lista.body.data, [creada.body.data]);
    assert.deepEqual(
      (await b.get(`/api/facturas/${creada.body.data.id}`)).body.data,
      creada.body.data,
    );
  });

  it("rechaza importes con más de dos decimales y datos inválidos", async () => {
    const { b, paciente } = await adminConPaciente();
    const r = await b.post(
      "/api/facturas",
      entradaFactura(paciente.id, { precio_unitario: 12.345 }),
    );

    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, "VALIDATION_ERROR");
    assert.ok(r.body.error.details.fields.precio_unitario);
  });

  it("no permite facturar pacientes inexistentes o inactivos", async () => {
    const { b, paciente } = await adminConPaciente();
    await b.delete(`/api/clientes/${paciente.id}`);

    const r = await b.post("/api/facturas", entradaFactura(paciente.id));
    assert.equal(r.status, 404);
  });

  it("requiere autenticación y limita la consulta y emisión al administrador principal", async () => {
    const { app } = crearApp();
    const anonimo = await navegador(app);
    assert.equal((await anonimo.get("/api/facturas")).status, 401);

    const usuario = await navegador(app);
    await usuario.login("usuario@demo.com", "Usuario123!");
    assert.equal((await usuario.get("/api/facturas")).status, 403);
    assert.equal(
      (await usuario.post("/api/facturas", entradaFactura(1))).status,
      403,
    );
  });
});
