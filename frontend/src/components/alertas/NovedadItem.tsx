import { Link } from "react-router-dom";
import type { Novedad } from "../../types/api";
import { timeAgo } from "../../utils/dates";
import { cx, formatPrice } from "../../utils/format";
import { Button } from "../ui/Button";
import { PrecioConBaja } from "./PrecioConBaja";

interface NovedadItemProps {
  novedad: Novedad;
  // hay otra accion en curso
  busy: boolean;
  onVer: (id: number) => void;
}

/**
 * novedad de una alerta con el link a la propiedad
 * se ve atenuada si la propiedad ya no esta publicada
 *
 * @param props novedad y accion para marcarla como vista
 * @returns el item de la lista
 */
export const NovedadItem = ({ novedad, busy, onVer }: NovedadItemProps) => {
  const { propiedad, cambioPrecio, disponible } = novedad;
  const sinVer = disponible && !novedad.vista;

  return (
    <li className="flex gap-4 p-4">
      <div className={cx("h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-stone-100", !disponible && "opacity-50")}>
        {propiedad.foto && <img src={propiedad.foto} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>

      <div className="min-w-0 flex-1">
        <div className={cx(!disponible && "opacity-60")}>
          <div className="flex items-start gap-2">
            {/* punto lleno igual que en la actividad del panel */}
            {sinVer && <span role="img" aria-label="Sin ver" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
            <Link to={`/propiedades/${propiedad.id}`} className="text-sm font-medium text-ink underline-offset-4 hover:underline">
              {propiedad.titulo}
            </Link>
          </div>
          <p className="mt-1">
            {cambioPrecio ? (
              <PrecioConBaja cambio={cambioPrecio} operacion={propiedad.operacion} />
            ) : (
              <span className="font-semibold text-brand-700">{formatPrice(propiedad.precio, propiedad.moneda, propiedad.operacion)}</span>
            )}
          </p>
          <p className="mt-1 text-xs text-stone-500">{[propiedad.barrioZona, timeAgo(novedad.fecha)].filter(Boolean).join(" · ")}</p>
        </div>

        {!disponible && <span className="mt-2 inline-flex h-6 items-center rounded-full bg-stone-200 px-2.5 text-xs font-medium text-stone-700">Ya no disponible</span>}
        {sinVer && (
          <Button variant="ghost" size="sm" className="-ml-3 mt-1" disabled={busy} onClick={() => onVer(novedad.id)}>
            Marcar como vista
          </Button>
        )}
      </div>
    </li>
  );
};
