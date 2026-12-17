import { useState, type ReactNode } from "react";
import { useDebounce } from "@uidotdev/usehooks";
import { useApi } from "../../hooks/useApi";
import { previsualizar } from "../../services/alertas";
import type { Criterios, Tag } from "../../types/api";
import { toCriterios, validarCriterios, type CriteriosValues } from "../../utils/criterios";
import { AMBIENTES, Chip, TIPOS } from "../properties/PropertyFilters";
import { Input, Select } from "../ui/Field";
import { CriteriosChips } from "./CriteriosChips";

/**
 * cuantas propiedades publicadas coinciden hoy con unos criterios validos
 *
 * @param props criterios a contar
 * @returns el texto con la cantidad
 */
const CoincidenciasHoy = ({ values }: { values: CriteriosValues }) => {
  // espera a que se deje de escribir para no pedir en cada tecla
  const key = useDebounce(JSON.stringify(toCriterios(values)), 400);
  const { data, error } = useApi((signal) => previsualizar(JSON.parse(key) as Criterios, signal), [key]);

  if (error) return <p className="text-sm text-red-700">{error.message}</p>;
  return (
    <p aria-live="polite" className="text-sm text-stone-600">
      {data === null ? "Contando propiedades..." : data === 1 ? "Hoy hay 1 propiedad que coincide" : `Hoy hay ${data} propiedades que coinciden`}
    </p>
  );
};

/**
 * grupo de opciones con su titulo
 *
 * @param props titulo y controles
 * @returns el grupo
 */
const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <fieldset>
    <legend className="mb-1.5 text-xs font-medium tracking-wide text-stone-600">{titulo}</legend>
    <div className="flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

/**
 * agrega un valor a una lista o lo quita si ya estaba
 *
 * @param lista valores elegidos
 * @param valor valor a alternar
 * @returns la lista nueva
 */
const alternar = <T,>(lista: T[], valor: T): T[] => (lista.includes(valor) ? lista.filter((item) => item !== valor) : [...lista, valor]);

interface CriteriosEditorProps {
  values: CriteriosValues;
  zonas: string[];
  tags: Tag[];
  // muestra los controles desde el principio
  abierto?: boolean;
  onChange: (values: CriteriosValues) => void;
}

/**
 * resumen de los criterios con la cantidad de coincidencias y los controles para cambiarlos
 *
 * @param props criterios y opciones disponibles y aviso de cambios
 * @returns el editor
 */
export const CriteriosEditor = ({ values, zonas, tags, abierto = false, onChange }: CriteriosEditorProps) => {
  const error = validarCriterios(values);
  // si falta algo para poder guardar los controles arrancan a la vista
  const [open, setOpen] = useState(abierto || error !== null);
  /**
   * cambia solo algunos criterios
   *
   * @param cambio criterios a pisar
   * @returns nada
   */
  const set = (cambio: Partial<CriteriosValues>) => onChange({ ...values, ...cambio });
  /**
   * deja solo los digitos de un texto
   *
   * @param texto lo que se escribio
   * @returns el texto sin letras ni signos
   */
  const numero = (texto: string) => texto.replace(/\D/g, "");

  return (
    <div className="grid gap-4">
      <CriteriosChips values={values} tags={tags} />
      {error ? <p className="text-sm text-red-700">{error}</p> : <CoincidenciasHoy values={values} />}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="justify-self-start text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 transition-colors duration-200 hover:decoration-brand-700"
        >
          Cambiar criterios
        </button>
      )}

      {open && (
        <div className="grid gap-4 rounded-2xl border border-stone-200 p-4">
          <Grupo titulo="Operación">
            <Chip active={values.operacion === "VENTA"} onClick={() => set({ operacion: "VENTA" })}>
              Comprar
            </Chip>
            <Chip active={values.operacion === "ALQUILER"} onClick={() => set({ operacion: "ALQUILER" })}>
              Alquilar
            </Chip>
          </Grupo>

          <Grupo titulo="Tipo de propiedad">
            {TIPOS.map((tipo) => (
              <Chip key={tipo.value} active={values.tipo === tipo.value} onClick={() => set({ tipo: tipo.value as CriteriosValues["tipo"] })}>
                {tipo.label}
              </Chip>
            ))}
          </Grupo>

          <Grupo titulo="Zonas (hasta 5)">
            {zonas.map((zona) => (
              <Chip key={zona} active={values.zonas.includes(zona)} onClick={() => set({ zonas: alternar(values.zonas, zona) })}>
                {zona}
              </Chip>
            ))}
          </Grupo>

          <Grupo titulo="Ambientes, como mínimo">
            {AMBIENTES.map((n) => (
              <Chip key={n} active={values.ambientesMin === n} onClick={() => set({ ambientesMin: n })}>
                {n === "" ? "Todos" : n}
              </Chip>
            ))}
          </Grupo>

          <Grupo titulo="Precio">
            <Select aria-label="Moneda" value={values.moneda} onChange={(event) => set({ moneda: event.target.value as CriteriosValues["moneda"] })}>
              <option value="">Cualquier moneda</option>
              <option value="USD">USD</option>
              <option value="ARS">ARS</option>
            </Select>
            <div className="flex w-full gap-2">
              <Input aria-label="Desde" inputMode="numeric" placeholder="Desde" value={values.precioMin} onChange={(event) => set({ precioMin: numero(event.target.value) })} />
              <Input aria-label="Hasta" inputMode="numeric" placeholder="Hasta" value={values.precioMax} onChange={(event) => set({ precioMax: numero(event.target.value) })} />
            </div>
          </Grupo>

          {tags.length > 0 && (
            <Grupo titulo="Amenities">
              {tags.map((tag) => (
                <Chip key={tag.id} active={values.amenities.includes(tag.id)} onClick={() => set({ amenities: alternar(values.amenities, tag.id) })}>
                  {tag.tag}
                </Chip>
              ))}
            </Grupo>
          )}
        </div>
      )}
    </div>
  );
};
