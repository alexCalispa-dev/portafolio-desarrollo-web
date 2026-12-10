import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FacturasService } from "../../src/services/facturas.service.js";
import { HttpError } from "../../src/utils/http-error.js";

const facturaRepo = {
  all: async () => [],
  find: async () => null,
  create: async (datos) => datos,
};

const entrada = {
  cliente_id: 1,
  concepto: " Consulta ",
  cantidad: 3,
  precio_unitario: 12.5,
};

describe("FacturasService", () => {
  it("valida el detalle y calcula el total en centavos", async () => {
    const factura = await new FacturasService({ facturas: facturaRepo }).create(
      entrada,
    );
    assert.equal(factura.concepto, "Consulta");
    assert.equal(factura.subtotal, 37.5);
  });

  it("rechaza conceptos, cantidades e importes inválidos", async () => {
    const service = new FacturasService({ facturas: facturaRepo });
    for (const cambios of [
      { concepto: " " },
      { cantidad: 0 },
      { cantidad: 1.5 },
      { precio_unitario: -1 },
      { precio_unitario: 1.234 },
    ]) {
      await assert.rejects(
        service.create({ ...entrada, ...cambios }),
        (error) => {
          assert.ok(error instanceof HttpError);
          assert.equal(error.status, 400);
          assert.equal(error.code, "VALIDATION_ERROR");
          return true;
        },
      );
    }
  });

  it("responde 404 si el paciente se desactiva antes de guardar", async () => {
    const facturas = { ...facturaRepo, create: async () => null };
    await assert.rejects(
      new FacturasService({ facturas }).create(entrada),
      (error) => {
        assert.equal(error.status, 404);
        return true;
      },
    );
  });
});
