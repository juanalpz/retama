import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../../hooks/useApi";
import type { SearchState } from "../../hooks/usePropertySearchParams";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import { createAlerta } from "../../services/alertas";
import { listZonas } from "../../services/properties";
import type { ApiError, Tag } from "../../types/api";
import { desdeFiltros, toCriterios, validarCriterios } from "../../utils/criterios";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { ErrorState, LoadingState } from "../ui/States";
import { useToast } from "../ui/Toast";
import { CriteriosEditor } from "./CriteriosEditor";

interface GuardarBusquedaModalProps {
  // filtros aplicados en el listado
  filtros: SearchState;
  tags: Tag[];
  onClose: () => void;
}

/**
 * codigo y link de una alerta recien creada con un boton para copiar el link
 *
 * @param props codigo de seguimiento y aviso de cierre
 * @returns el contenido de la confirmacion
 */
const AlertaGuardada = ({ codigo, onClose }: { codigo: string; onClose: () => void }) => {
  const toast = useToast();
  const [copiado, setCopiado] = useState(false);
  const link = `${window.location.origin}/alertas/${codigo}`;

  /**
   * copia el link o avisa si el navegador no lo permite
   *
   * @returns una promesa que termina con la copia
   */
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      toast("error", "No pudimos copiar el link. Seleccionalo y copialo a mano.");
    }
  };

  return (
    <>
      <p className="text-sm text-stone-600">Guardá este link: es la única forma de volver a ver tus novedades.</p>
      <dl className="mt-4 rounded-2xl bg-stone-100 p-4 text-sm">
        <dt className="text-xs font-medium text-stone-600">Código de seguimiento</dt>
        <dd className="mt-0.5 font-medium text-ink">{codigo}</dd>
        <dt className="mt-3 text-xs font-medium text-stone-600">Página de tu alerta</dt>
        <dd className="mt-0.5">
          <Link to={`/alertas/${codigo}`} className="break-all text-brand-700 underline underline-offset-4">
            {link}
          </Link>
        </dd>
      </dl>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Listo
        </Button>
        <Button onClick={copiar}>{copiado ? "Link copiado" : "Copiar link"}</Button>
      </div>
    </>
  );
};

/**
 * formulario para guardar la busqueda con los criterios precargados
 *
 * @param props filtros y opciones disponibles y avisos de alta y de cierre
 * @returns el formulario
 */
const GuardarBusquedaForm = ({ filtros, tags, zonas, onSaved, onClose }: GuardarBusquedaModalProps & { zonas: string[]; onSaved: (codigo: string) => void }) => {
  const toast = useToast();
  const [values, setValues] = useState(() => desdeFiltros(filtros, zonas, tags));
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sending, runLocked] = useSubmitLock();

  /**
   * valida los datos y guarda la alerta
   *
   * @param event envio del formulario
   * @returns una promesa que termina con el pedido
   */
  const submit = async (event: FormEvent) => {
    event.preventDefault();

    const errores: Record<string, string> = {};
    if (!nombre.trim()) errores.nombre = "Decinos tu nombre";
    if (telefono.replace(/\D/g, "").length < 6) errores.telefono = "Ingresá un teléfono válido";
    setFields(errores);

    const problema = validarCriterios(values);
    if (problema) toast("error", problema);
    if (problema || Object.keys(errores).length > 0) return;

    await runLocked(async () => {
      try {
        const alerta = await createAlerta({ nombre: nombre.trim(), telefono: telefono.trim(), ...toCriterios(values) });
        onSaved(alerta.codigoSeguimiento);
      } catch (err) {
        const apiError = err as ApiError;
        setFields(apiError.fields);
        toast("error", apiError.message);
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {filtros.q && <p className="text-sm text-stone-600">El texto "{filtros.q}" no se guarda: la alerta usa solo los criterios de abajo.</p>}
      {filtros.barrioZona && values.zonas.length === 0 && <p className="text-sm text-stone-600">Elegí la zona de la lista para incluirla en la alerta.</p>}

      <CriteriosEditor values={values} zonas={zonas} tags={tags} onChange={setValues} />

      <Field label="Nombre" error={fields.nombre}>
        <Input value={nombre} onChange={(event) => setNombre(event.target.value)} invalid={Boolean(fields.nombre)} maxLength={100} autoComplete="name" />
      </Field>
      <Field label="Teléfono" error={fields.telefono}>
        <Input type="tel" value={telefono} onChange={(event) => setTelefono(event.target.value)} invalid={Boolean(fields.telefono)} maxLength={30} autoComplete="tel" />
      </Field>

      <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={sending}>
          Cancelar
        </Button>
        <Button type="submit" loading={sending}>
          {sending ? "Guardando..." : "Guardar búsqueda"}
        </Button>
      </div>
    </form>
  );
};

/**
 * ventana para guardar la busqueda actual como alerta
 * al terminar muestra el codigo y el link para volver
 *
 * @param props filtros aplicados y amenities y aviso de cierre
 * @returns la ventana
 */
export const GuardarBusquedaModal = (props: GuardarBusquedaModalProps) => {
  const { data: zonas, error, reload } = useApi(listZonas, []);
  const [codigo, setCodigo] = useState<string | null>(null);

  return (
    <Modal title={codigo ? "Búsqueda guardada" : "Guardar esta búsqueda"} onClose={props.onClose}>
      {codigo ? (
        <AlertaGuardada codigo={codigo} onClose={props.onClose} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : zonas ? (
        <GuardarBusquedaForm {...props} zonas={zonas} onSaved={setCodigo} />
      ) : (
        <LoadingState />
      )}
    </Modal>
  );
};
