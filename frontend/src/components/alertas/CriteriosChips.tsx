import type { Tag } from "../../types/api";
import { describirCriterios, type CriteriosValues } from "../../utils/criterios";

/**
 * resumen de los criterios de una busqueda en pastillas
 *
 * @param props criterios y amenities para mostrar sus nombres
 * @returns la lista de pastillas
 */
export const CriteriosChips = ({ values, tags }: { values: CriteriosValues; tags: Tag[] }) => (
  <ul className="flex flex-wrap gap-2" aria-label="Criterios">
    {describirCriterios(values, tags).map((texto) => (
      <li key={texto} className="rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700">
        {texto}
      </li>
    ))}
  </ul>
);
