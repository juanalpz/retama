/**
 * controlador de las alertas de busqueda
 * no pide sesion porque cada alerta se identifica con su codigo de seguimiento
 */

import type { Request, Response } from "express";
import { alertaService } from "../services/alerta.service";
import { toId } from "../utils/id.utils";
import { parsePagination } from "../utils/pagination.utils";

/**
 * entrada y salida http de las alertas
 */
class AlertaController {
  /**
   * responde cuantas propiedades publicadas coinciden hoy con unos criterios
   *
   * @param request criterios ya validados en el body
   * @param response respuesta http
   * @returns 200 con la cantidad o 400 si una zona o amenity no existe
   */
  async previsualizar(request: Request, response: Response): Promise<void> {
    const result = await alertaService.previsualizar(request.body);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json({ coincidencias: result.coincidencias });
  }

  /**
   * guarda una busqueda
   *
   * @param request nombre y telefono y criterios ya validados en el body
   * @param response respuesta http
   * @returns 201 con la alerta y su codigo o 400 si un criterio no existe o 409 si el telefono llego al limite
   */
  async create(request: Request, response: Response): Promise<void> {
    const result = await alertaService.create(request.body);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.status(201).json(result.alerta);
  }

  /**
   * muestra una alerta con sus novedades paginadas y registra la visita
   *
   * @param request codigo en la ruta y tipo y pagina y limite en la query
   * @param response respuesta http
   * @returns 200 con la alerta o 400 si el tipo no existe o 404 si no existe el codigo
   */
  async getByCodigo(request: Request<{ codigo: string }>, response: Response): Promise<void> {
    const { tipo } = request.query;
    if (tipo !== undefined && tipo !== 'NUEVA_PUBLICACION' && tipo !== 'BAJA_DE_PRECIO') {
      response.status(400).json({ error: 'El tipo debe ser uno de: NUEVA_PUBLICACION, BAJA_DE_PRECIO' });
      return;
    }

    const { page, limit } = parsePagination(request.query, 10);
    const result = await alertaService.open(request.params.codigo, tipo, page, limit);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json(result.alerta);
  }

  /**
   * reemplaza los criterios de una alerta
   *
   * @param request codigo en la ruta y criterios ya validados en el body
   * @param response respuesta http
   * @returns 200 con la alerta o 400 si un criterio no existe o 404 si no existe el codigo
   */
  async update(request: Request<{ codigo: string }>, response: Response): Promise<void> {
    const result = await alertaService.updateCriterios(request.params.codigo, request.body);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json(result.alerta);
  }

  /**
   * pausa o reactiva una alerta
   *
   * @param request codigo en la ruta y estado nuevo en el body
   * @param response respuesta http
   * @returns 200 con la alerta o 404 si no existe el codigo o 409 si la transicion no es valida
   */
  async changeStatus(request: Request<{ codigo: string }>, response: Response): Promise<void> {
    const result = await alertaService.changeStatus(request.params.codigo, request.body.nuevoEstado);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json(result.alerta);
  }

  /**
   * elimina una alerta con sus novedades
   *
   * @param request codigo en la ruta
   * @param response respuesta http
   * @returns 204 sin contenido o 404 si no existe el codigo
   */
  async delete(request: Request<{ codigo: string }>, response: Response): Promise<void> {
    const result = await alertaService.delete(request.params.codigo);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.status(204).end();
  }

  /**
   * marca como vistas todas las novedades de una alerta
   *
   * @param request codigo en la ruta
   * @param response respuesta http
   * @returns 200 con la cantidad sin ver que queda o 404 si no existe el codigo
   */
  async markAllVistas(request: Request<{ codigo: string }>, response: Response): Promise<void> {
    const result = await alertaService.markVistas(request.params.codigo);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json({ sinVer: result.sinVer });
  }

  /**
   * marca como vista una sola novedad
   *
   * @param request codigo de la alerta e id de la novedad en la ruta
   * @param response respuesta http
   * @returns 200 con la cantidad sin ver que queda o 404 si no existe el codigo o la novedad
   */
  async markVista(request: Request<{ codigo: string; id: string }>, response: Response): Promise<void> {
    const id = toId(request.params.id);
    if (isNaN(id)) {
      response.status(404).json({ error: 'Novedad no encontrada' });
      return;
    }

    const result = await alertaService.markVistas(request.params.codigo, id);
    if (!result.success) {
      response.status(result.status).json({ error: result.message });
      return;
    }
    response.json({ sinVer: result.sinVer });
  }
}

export const alertaController = new AlertaController();
