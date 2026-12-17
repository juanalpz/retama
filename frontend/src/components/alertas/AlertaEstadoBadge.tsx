import type { EstadoAlerta } from "../../types/api";
import { ALERTA_STATUS_LABELS } from "../../utils/status";
import { StatusBadge } from "../ui/Misc";

/**
 * etiqueta con el estado de una alerta
 *
 * @param props estado de la alerta
 * @returns la etiqueta
 */
export const AlertaEstadoBadge = ({ estado }: { estado: EstadoAlerta }) => <StatusBadge status={estado} label={ALERTA_STATUS_LABELS[estado]} />;
