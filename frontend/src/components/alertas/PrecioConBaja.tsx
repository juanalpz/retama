import type { CambioPrecio, Operacion } from "../../types/api";
import { formatPrice, porcentajeCambio } from "../../utils/format";

/**
 * baja de precio con el valor anterior tachado y el porcentaje que bajo
 *
 * @param props cambio de precio y operacion de la propiedad
 * @returns los dos precios y el porcentaje
 */
export const PrecioConBaja = ({ cambio, operacion }: { cambio: CambioPrecio; operacion: Operacion }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <s className="text-sm text-stone-500">{formatPrice(cambio.precioAnterior, cambio.monedaAnterior, operacion)}</s>
    <span className="font-semibold text-brand-700">{formatPrice(cambio.precioNuevo, cambio.moneda, operacion)}</span>
    <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">{porcentajeCambio(cambio)}</span>
  </span>
);
