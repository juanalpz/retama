import { useState } from "react";
import { useApi } from "../../hooks/useApi";
import { useSubmitLock } from "../../hooks/useSubmitLock";
import { useTags } from "../../hooks/useTags";
import { updateCriterios } from "../../services/alertas";
import { listZonas } from "../../services/properties";
import type { Alerta, ApiError } from "../../types/api";
import { desdeAlerta, toCriterios, validarCriterios } from "../../utils/criterios";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { useToast } from "../ui/Toast";
import { CriteriosEditor } from "./CriteriosEditor";

/**
 * ventana para cambiar los criterios de una alerta
 *
 * @param props alerta a editar y avisos de guardado y de cierre
 * @returns la ventana
 */
export const EditarCriteriosModal = ({ alerta, onSaved, onClose }: { alerta: Alerta; onSaved: () => void; onClose: () => void }) => {
  const toast = useToast();
  const tags = useTags();
  const { data: zonas } = useApi(listZonas, []);
  const [values, setValues] = useState(() => desdeAlerta(alerta.criterios));
  const [sending, runLocked] = useSubmitLock();

  /**
   * guarda los criterios y avisa como salio
   *
   * @returns una promesa que termina con el pedido
   */
  const guardar = () =>
    runLocked(async () => {
      try {
        await updateCriterios(alerta.codigoSeguimiento, toCriterios(values));
        toast("success", "Guardamos los criterios. Las próximas novedades ya los tienen en cuenta.");
        onSaved();
      } catch (err) {
        toast("error", (err as ApiError).message);
      }
    });

  return (
    <Modal title="Editar criterios" onClose={onClose}>
      <CriteriosEditor values={values} zonas={zonas ?? values.zonas} tags={tags} abierto onChange={setValues} />
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={sending}>
          Cancelar
        </Button>
        <Button onClick={guardar} loading={sending} disabled={validarCriterios(values) !== null}>
          {sending ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </Modal>
  );
};
