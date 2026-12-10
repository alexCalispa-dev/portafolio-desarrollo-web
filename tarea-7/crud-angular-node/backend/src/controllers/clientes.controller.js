import { HttpError } from '../utils/http-error.js';

function leerId(parametro) {
  if (!/^\d+$/.test(parametro)) {
    throw new HttpError(404, 'NOT_FOUND', 'El cliente no existe');
  }
  return Number(parametro);
}

/** Capa HTTP del CRUD de clientes. */
export class ClientesController {
  /** @param {{ clientesService: object }} deps */
  constructor({ clientesService }) {
    this.service = clientesService;
  }

  /** GET /api/clientes */
  list = async (req, res) => {
    res.json({ data: await this.service.list(req.query.incluirInactivos === 'true') });
  };

  /** GET /api/clientes/:id */
  show = async (req, res) => {
    res.json({ data: await this.service.get(leerId(req.params.id)) });
  };

  /** POST /api/clientes */
  create = async (req, res) => {
    const cliente = await this.service.create(req.body);
    res.status(201).set('Location', `/api/clientes/${cliente.id}`).json({ data: cliente });
  };

  /** PUT /api/clientes/:id */
  update = async (req, res) => {
    res.json({ data: await this.service.update(leerId(req.params.id), req.body) });
  };

  /** DELETE /api/clientes/:id (solo la cuenta administradora principal; baja lógica) */
  remove = async (req, res) => {
    await this.service.delete(leerId(req.params.id));
    res.status(204).end();
  };

  /** PUT /api/clientes/:id/estado */
  setEstado = async (req, res) => {
    const cliente = await this.service.setEstado(leerId(req.params.id), req.body?.estado);
    res.json({ data: cliente });
  };
}
