/**
 * llamadas a la api de las alertas de busqueda
 * no usan sesion porque el codigo de seguimiento alcanza
 */

import type { Alerta, AlertaConNovedades, Criterios, EstadoAlerta, TipoNovedad } from "../types/api";
import { http } from "./http";

/**
 * cuenta las propiedades publicadas que hoy cumplen unos criterios
 *
 * @param criterios criterios a probar
 * @param signal permite cancelar el pedido y es opcional
 * @returns la cantidad de propiedades
 */
export const previsualizar = async (criterios: Criterios, signal?: AbortSignal): Promise<number> => {
  const response = await http.post<{ coincidencias: number }>("/alertas/previsualizar", criterios, { signal });
  return response.data.coincidencias;
};

/**
 * guarda una busqueda
 *
 * @param data nombre y telefono del interesado y los criterios
 * @returns la alerta con su codigo de seguimiento
 */
export const createAlerta = async (data: Criterios & { nombre: string; telefono: string }): Promise<Alerta> => {
  const response = await http.post<Alerta>("/alertas", data);
  return response.data;
};

/**
 * abre una alerta con una pagina de sus novedades
 *
 * @param codigo codigo de seguimiento
 * @param params tipo de novedad y pagina
 * @param signal permite cancelar el pedido y es opcional
 * @returns la alerta con sus novedades y la cantidad sin ver
 */
export const getAlerta = async (codigo: string, params: { tipo: TipoNovedad; page: number }, signal?: AbortSignal): Promise<AlertaConNovedades> => {
  const response = await http.get<AlertaConNovedades>(`/alertas/${encodeURIComponent(codigo)}`, { params: { ...params, limit: 10 }, signal });
  return response.data;
};

/**
 * reemplaza los criterios de una alerta
 *
 * @param codigo codigo de seguimiento
 * @param criterios criterios nuevos
 * @returns la alerta actualizada
 */
export const updateCriterios = async (codigo: string, criterios: Criterios): Promise<Alerta> => {
  const response = await http.put<Alerta>(`/alertas/${codigo}`, criterios);
  return response.data;
};

/**
 * pausa o reactiva una alerta
 *
 * @param codigo codigo de seguimiento
 * @param nuevo estado al que se quiere pasar
 * @returns la alerta actualizada
 */
export const changeAlertaStatus = async (codigo: string, nuevo: EstadoAlerta): Promise<Alerta> => {
  const response = await http.patch<Alerta>(`/alertas/${codigo}/estado`, { nuevoEstado: nuevo });
  return response.data;
};

/**
 * elimina una alerta con sus novedades
 *
 * @param codigo codigo de seguimiento
 * @returns nada
 */
export const deleteAlerta = async (codigo: string): Promise<void> => {
  await http.delete(`/alertas/${codigo}`);
};

/**
 * marca como vista una novedad o todas
 *
 * @param codigo codigo de seguimiento
 * @param id id de la novedad y si falta se marcan todas
 * @returns nada
 */
export const markVistas = async (codigo: string, id?: number): Promise<void> => {
  await http.patch(`/alertas/${codigo}/novedades/${id === undefined ? "ver-todas" : `${id}/ver`}`);
};
