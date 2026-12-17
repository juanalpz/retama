/**
 * logica de los criterios de una alerta separada de los componentes
 */

import type { SearchState } from "../hooks/usePropertySearchParams";
import type { Alerta, Criterios, Moneda, Operacion, Tag, TipoPropiedad } from "../types/api";
import { OPERACION_LABELS, TIPO_LABELS, formatPrice } from "./format";

export const MAX_ZONAS = 5;

// valores del formulario con los numeros como texto porque asi los maneja un input
export interface CriteriosValues {
  operacion: Operacion | "";
  tipo: TipoPropiedad | "";
  moneda: Moneda | "";
  precioMin: string;
  precioMax: string;
  zonas: string[];
  ambientesMin: string;
  amenities: number[];
}

/**
 * toma los filtros aplicados en el listado como criterios de una alerta
 * el listado no filtra por moneda asi que un rango de precio arranca en dolares
 *
 * @param filtros filtros de la url
 * @param zonas zonas que existen
 * @param tags amenities que existen
 * @returns los criterios para precargar el formulario
 */
export const desdeFiltros = (filtros: SearchState, zonas: string[], tags: Tag[]): CriteriosValues => {
  const zona = filtros.barrioZona.toLowerCase();
  return {
    operacion: filtros.operacion in OPERACION_LABELS ? (filtros.operacion as Operacion) : "",
    tipo: filtros.tipo in TIPO_LABELS ? (filtros.tipo as TipoPropiedad) : "",
    moneda: filtros.minPrice || filtros.maxPrice ? "USD" : "",
    precioMin: filtros.minPrice,
    precioMax: filtros.maxPrice,
    // el filtro de zona es un texto libre que puede abarcar varias zonas
    zonas: zona ? zonas.filter((nombre) => nombre.toLowerCase().includes(zona)).slice(0, MAX_ZONAS) : [],
    ambientesMin: filtros.ambientes,
    amenities: tags.filter((tag) => filtros.tags.includes(tag.tag)).map((tag) => tag.id),
  };
};

/**
 * pasa los criterios guardados a los valores del formulario
 *
 * @param criterios criterios de la alerta
 * @returns los valores para mostrarlos o editarlos
 */
export const desdeAlerta = (criterios: Alerta["criterios"]): CriteriosValues => ({
  operacion: criterios.operacion,
  tipo: criterios.tipo ?? "",
  moneda: criterios.moneda ?? "",
  precioMin: criterios.precioMin?.toString() ?? "",
  precioMax: criterios.precioMax?.toString() ?? "",
  zonas: criterios.zonas,
  ambientesMin: criterios.ambientesMin?.toString() ?? "",
  amenities: criterios.amenities.map((tag) => tag.id),
});

/**
 * valida los criterios con las mismas reglas que el backend
 *
 * @param values valores del formulario
 * @returns el primer problema encontrado o null si esta todo bien
 */
export const validarCriterios = (values: CriteriosValues): string | null => {
  const precios = [values.precioMin, values.precioMax].filter(Boolean).map(Number);

  if (!values.operacion) return "Elegí si buscás comprar o alquilar";
  if (precios.some((precio) => !(precio > 0))) return "Los precios tienen que ser mayores a 0";
  if (precios.length > 0 && !values.moneda) return "Elegí la moneda del rango de precio";
  if (precios.length === 2 && precios[0] > precios[1]) return "El precio máximo no puede ser menor al mínimo";
  if (values.zonas.length > MAX_ZONAS) return `Podés elegir hasta ${MAX_ZONAS} zonas`;
  if (!values.tipo && !values.moneda && !values.ambientesMin && values.zonas.length === 0 && values.amenities.length === 0) {
    return "Elegí al menos un criterio además de la operación";
  }
  return null;
};

/**
 * convierte los valores del formulario al cuerpo que espera la api
 *
 * @param values valores ya validados
 * @returns los criterios
 */
export const toCriterios = (values: CriteriosValues): Criterios => ({
  operacion: values.operacion as Operacion,
  tipo: values.tipo || null,
  moneda: values.moneda || null,
  precioMin: values.precioMin ? Number(values.precioMin) : null,
  precioMax: values.precioMax ? Number(values.precioMax) : null,
  zonas: values.zonas,
  ambientesMin: values.ambientesMin ? Number(values.ambientesMin) : null,
  amenities: values.amenities,
});

/**
 * describe el precio elegido
 *
 * @param values criterios a describir
 * @returns el rango o la moneda sola o un texto vacio
 */
const describirPrecio = ({ moneda, precioMin, precioMax }: CriteriosValues): string => {
  if (!moneda) return "";
  const [min, max] = [precioMin, precioMax].map((precio) => (precio ? formatPrice(Number(precio), moneda) : ""));
  if (min && max) return `${min} a ${max}`;
  if (min) return `Desde ${min}`;
  return max ? `Hasta ${max}` : `En ${moneda}`;
};

/**
 * describe los criterios en textos cortos
 *
 * @param values criterios a describir
 * @param tags amenities para buscar los nombres
 * @returns un texto por cada criterio elegido
 */
export const describirCriterios = (values: CriteriosValues, tags: Tag[]): string[] =>
  [
    values.operacion && OPERACION_LABELS[values.operacion],
    values.tipo && TIPO_LABELS[values.tipo],
    ...values.zonas,
    values.ambientesMin && `${values.ambientesMin} o más ambientes`,
    describirPrecio(values),
    ...tags.filter((tag) => values.amenities.includes(tag.id)).map((tag) => tag.tag),
  ].filter(Boolean);
