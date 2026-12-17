/**
 * rutas publicas de las alertas de busqueda
 * el codigo de seguimiento de la ruta es lo unico que da acceso a una alerta
 */

import { Router } from "express";
import { alertaController } from "../controllers/alerta.controller";
import { validateSchema } from "../middlewares/validate.middleware";
import { changeAlertaStatusSchema, createAlertaSchema, criteriosSchema } from "../schemas/alerta.schema";

export const alertaRouter = Router();

// cuenta las propiedades que coinciden hoy con unos criterios
alertaRouter.post("/previsualizar", validateSchema(criteriosSchema), alertaController.previsualizar);

// guarda una busqueda
alertaRouter.post("/", validateSchema(createAlertaSchema), alertaController.create);

// muestra una alerta con sus novedades
alertaRouter.get("/:codigo", alertaController.getByCodigo);

// reemplaza los criterios
alertaRouter.put("/:codigo", validateSchema(criteriosSchema), alertaController.update);

// pausa o reactiva
alertaRouter.patch("/:codigo/estado", validateSchema(changeAlertaStatusSchema), alertaController.changeStatus);

// elimina la alerta y sus novedades
alertaRouter.delete("/:codigo", alertaController.delete);

// marca todas las novedades como vistas
alertaRouter.patch("/:codigo/novedades/ver-todas", alertaController.markAllVistas);

// marca una novedad como vista
alertaRouter.patch("/:codigo/novedades/:id/ver", alertaController.markVista);
