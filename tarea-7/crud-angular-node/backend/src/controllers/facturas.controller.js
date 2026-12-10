import { HttpError } from "../utils/http-error.js";

function leerId(parametro) {
  if (!/^[1-9]\d*$/.test(parametro)) {
    throw new HttpError(404, "NOT_FOUND", "La factura no existe");
  }
  const id = Number(parametro);
  if (!Number.isSafeInteger(id))
    throw new HttpError(404, "NOT_FOUND", "La factura no existe");
  return id;
}

/** Capa HTTP de facturación. */
export class FacturasController {
  constructor({ facturasService }) {
    this.service = facturasService;
  }

  list = async (_req, res) => {
    res.json({ data: await this.service.list() });
  };

  show = async (req, res) => {
    res.json({ data: await this.service.get(leerId(req.params.id)) });
  };

  create = async (req, res) => {
    const factura = await this.service.create(req.body);
    res
      .status(201)
      .set("Location", `/api/facturas/${factura.id}`)
      .json({ data: factura });
  };
}
