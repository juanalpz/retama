import { useApi } from "../../hooks/useApi";
import { getPriceHistory } from "../../services/properties";
import type { Operacion } from "../../types/api";
import { formatDate } from "../../utils/dates";
import { formatPrice, porcentajeCambio } from "../../utils/format";
import { PrecioConBaja } from "./PrecioConBaja";

/**
 * lista de cambios de precio de una propiedad
 * no se dibuja si nunca cambio o si el pedido falla porque es un dato accesorio
 *
 * @param props id y operacion de la propiedad
 * @returns la seccion o null
 */
export const HistorialPrecios = ({ propertyId, operacion }: { propertyId: number; operacion: Operacion }) => {
  const { data } = useApi((signal) => getPriceHistory(propertyId, signal), [propertyId]);
  if (!data || data.length === 0) return null;

  return (
    <section aria-labelledby="precios-titulo" className="mt-10">
      <h2 id="precios-titulo" className="font-serif text-2xl text-ink">
        Historial de precios
      </h2>
      <ol className="mt-4 divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white px-4 shadow-card">
        {data.map((cambio) => {
          const mismaMoneda = cambio.moneda === cambio.monedaAnterior;
          return (
            <li key={cambio.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <span className="text-sm text-stone-600">{formatDate(cambio.fecha)}</span>
              {mismaMoneda && cambio.precioNuevo < cambio.precioAnterior ? (
                <PrecioConBaja cambio={cambio} operacion={operacion} />
              ) : (
                <span className="inline-flex flex-wrap items-center gap-x-2 text-sm text-stone-600">
                  {formatPrice(cambio.precioAnterior, cambio.monedaAnterior, operacion)} →
                  <span className="font-semibold text-ink">{formatPrice(cambio.precioNuevo, cambio.moneda, operacion)}</span>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium">{mismaMoneda ? porcentajeCambio(cambio) : "Cambio de moneda"}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
