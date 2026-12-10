import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { up } from "../../src/db/seeds/002_facturas_demo.js";

describe("Semilla de facturas de demostración", () => {
  it("crea las dos facturas una sola vez para Ana Torres y Luis Mendoza", async () => {
    const pacientes = [
      {
        id: 1,
        nombres: "Ana",
        apellidos: "Torres",
        cedula: "1712345678",
        email: "ana.torres@mail.com",
        telefono: "0991234567",
        ciudad: "Quito",
      },
      {
        id: 2,
        nombres: "Luis",
        apellidos: "Mendoza",
        cedula: "0923456789",
        email: "luis.mendoza@mail.com",
        telefono: "0987654321",
        ciudad: "Guayaquil",
      },
    ];
    const facturas = [];
    let siguienteId = 1;
    const db = {
      async query(sql, parametros = []) {
        if (sql.includes("FROM clientes")) {
          return [
            pacientes.filter((paciente) => paciente.cedula === parametros[0]),
            [],
          ];
        }
        if (sql.includes("FROM facturas")) {
          return [
            facturas.filter(
              (factura) =>
                factura.cliente_id === parametros[0] &&
                factura.concepto === parametros[1] &&
                factura.cantidad === parametros[2] &&
                factura.precio_unitario === parametros[3],
            ),
            [],
          ];
        }
        if (sql.startsWith("INSERT INTO facturas")) {
          const factura = {
            id: siguienteId++,
            cliente_id: parametros[0],
            cliente_nombres: parametros[1],
            cliente_apellidos: parametros[2],
            cliente_cedula: parametros[3],
            cliente_email: parametros[4],
            cliente_telefono: parametros[5],
            cliente_ciudad: parametros[6],
            concepto: parametros[7],
            cantidad: parametros[8],
            precio_unitario: parametros[9],
            subtotal: parametros[10],
            referencia: null,
          };
          facturas.push(factura);
          return [{ insertId: factura.id }, []];
        }
        if (sql.startsWith("UPDATE facturas")) {
          const factura = facturas.find((fila) => fila.id === parametros[1]);
          factura.referencia = parametros[0];
          return [{ affectedRows: 1 }, []];
        }
        assert.fail(`Consulta no esperada: ${sql}`);
      },
    };

    await up(db);
    await up(db);

    assert.equal(facturas.length, 2);
    assert.deepEqual(
      facturas.map(({ cliente_nombres, cliente_apellidos, referencia }) => ({
        paciente: `${cliente_nombres} ${cliente_apellidos}`,
        referencia,
      })),
      [
        { paciente: "Ana Torres", referencia: "INT-000001" },
        { paciente: "Luis Mendoza", referencia: "INT-000002" },
      ],
    );
  });
});
