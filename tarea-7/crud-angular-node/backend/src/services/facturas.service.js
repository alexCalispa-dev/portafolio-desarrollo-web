import { HttpError } from "../utils/http-error.js";

const MAX_CENTAVOS = 999_999_999_999;

/** Reglas de negocio de las facturas internas. */
export class FacturasService {
  constructor({ facturas }) {
    this.facturas = facturas;
  }

  list() {
    return this.facturas.all();
  }

  async get(id) {
    const factura = await this.facturas.find(id);
    if (!factura) throw new HttpError(404, "NOT_FOUND", "La factura no existe");
    return factura;
  }

  async create(entrada) {
    const datos = this.#validar(entrada);
    const factura = await this.facturas.create(datos);
    if (!factura)
      throw new HttpError(
        404,
        "NOT_FOUND",
        "El paciente no existe o está inactivo",
      );
    return factura;
  }

  #validar(entrada) {
    const e =
      entrada && typeof entrada === "object" && !Array.isArray(entrada)
        ? entrada
        : {};
    const fields = {};

    if (!Number.isSafeInteger(e.cliente_id) || e.cliente_id < 1) {
      fields.cliente_id = "Seleccione un paciente válido";
    }

    const concepto = typeof e.concepto === "string" ? e.concepto.trim() : "";
    if (!concepto) fields.concepto = "El concepto es obligatorio";
    else if (Array.from(concepto).length > 120)
      fields.concepto = "El concepto no puede superar 120 caracteres";

    if (
      !Number.isSafeInteger(e.cantidad) ||
      e.cantidad < 1 ||
      e.cantidad > 100_000
    ) {
      fields.cantidad = "La cantidad debe ser un entero entre 1 y 100000";
    }

    const precio = e.precio_unitario;
    const centavos =
      typeof precio === "number" && Number.isFinite(precio)
        ? Math.round(precio * 100)
        : NaN;
    if (
      Number.isNaN(centavos) ||
      precio < 0 ||
      centavos > 9_999_999_999 ||
      Math.abs(precio * 100 - centavos) > 1e-7
    ) {
      fields.precio_unitario =
        "El precio debe ser un monto válido en dólares con hasta dos decimales";
    }

    const totalCentavos = centavos * e.cantidad;
    if (!fields.cantidad && totalCentavos > MAX_CENTAVOS) {
      fields.cantidad = "El total supera el monto permitido";
    }

    if (Object.keys(fields).length) {
      throw new HttpError(400, "VALIDATION_ERROR", "Hay campos inválidos", {
        fields,
      });
    }

    return {
      cliente_id: e.cliente_id,
      concepto,
      cantidad: e.cantidad,
      precio_unitario: centavos / 100,
      subtotal: totalCentavos / 100,
    };
  }
}
