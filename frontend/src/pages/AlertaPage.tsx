import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertaEstadoBadge } from "../components/alertas/AlertaEstadoBadge";
import { CriteriosChips } from "../components/alertas/CriteriosChips";
import { EditarCriteriosModal } from "../components/alertas/EditarCriteriosModal";
import { NovedadItem } from "../components/alertas/NovedadItem";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Modal";
import { Pagination } from "../components/ui/Pagination";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { useToast } from "../components/ui/Toast";
import { useApi } from "../hooks/useApi";
import { useSubmitLock } from "../hooks/useSubmitLock";
import { changeAlertaStatus, deleteAlerta, getAlerta, markVistas } from "../services/alertas";
import type { ApiError } from "../types/api";
import { desdeAlerta } from "../utils/criterios";
import { cx } from "../utils/format";

/**
 * pagina de una alerta con sus criterios y sus novedades y las acciones sobre ella
 * la solapa y la pagina viven en la url
 *
 * @returns la pagina
 */
export const AlertaPage = () => {
  const { codigo = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const ver = params.get("ver") === "bajas" ? "bajas" : "publicaciones";
  const tipo = ver === "bajas" ? "BAJA_DE_PRECIO" : "NUEVA_PUBLICACION";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const navigate = useNavigate();
  const toast = useToast();
  const { data: alerta, loading, error, reload } = useApi((signal) => getAlerta(codigo, { tipo, page }, signal), [codigo, tipo, page]);
  const [busy, runLocked] = useSubmitLock();
  const [dialogo, setDialogo] = useState<"editar" | "eliminar" | null>(null);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        {error.status === 404 ? (
          <EmptyState
            title="No encontramos esa alerta"
            description="Revisá que el código esté completo. Si la eliminaste, podés guardar la búsqueda de nuevo."
            action={
              <Link to="/" className="text-sm font-medium text-brand-700 underline underline-offset-4">
                Ver todas las propiedades
              </Link>
            }
          />
        ) : (
          <ErrorState message={error.message} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!alerta) return <LoadingState message="Cargando tu alerta..." />;

  const { sinVer, novedades } = alerta;

  /**
   * ejecuta una accion a la vez y muestra el error si falla
   *
   * @param action pedido a la api
   * @param despues que hacer si sale bien y por defecto recarga la alerta
   * @returns una promesa que termina con la accion
   */
  const run = (action: () => Promise<unknown>, despues: () => void = reload) =>
    runLocked(async () => {
      try {
        await action();
        despues();
      } catch (err) {
        toast("error", (err as ApiError).message);
      }
    });

  /**
   * elimina la alerta y vuelve al inicio
   *
   * @returns una promesa que termina con el pedido
   */
  const eliminar = () =>
    run(
      () => deleteAlerta(codigo),
      () => {
        toast("success", "Eliminamos tu alerta");
        navigate("/");
      },
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl tracking-tight text-ink">Mi alerta</h1>
        <AlertaEstadoBadge estado={alerta.estado} />
      </div>
      <p className="mt-1 text-sm text-stone-600">
        {alerta.nombre} · teléfono {alerta.telefono}
      </p>

      <div className="mt-5">
        <CriteriosChips values={desdeAlerta(alerta.criterios)} tags={alerta.criterios.amenities} />
      </div>

      {alerta.estado !== "ACTIVA" && (
        <p className="mt-5 rounded-xl bg-stone-200 px-3.5 py-2.5 text-sm text-stone-700">
          {alerta.estado === "VENCIDA" ? "Esta alerta venció porque pasaron 90 días sin abrirla." : "Esta alerta está en pausa."} Reactivala para volver a recibir novedades.
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => setDialogo("editar")}>
          Editar criterios
        </Button>
        {alerta.estado === "ACTIVA" ? (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => run(() => changeAlertaStatus(codigo, "PAUSADA"))}>
            Pausar
          </Button>
        ) : (
          <Button size="sm" disabled={busy} onClick={() => run(() => changeAlertaStatus(codigo, "ACTIVA"))}>
            Reactivar
          </Button>
        )}
        <Button variant="danger" size="sm" disabled={busy} onClick={() => setDialogo("eliminar")}>
          Eliminar
        </Button>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl text-ink">Novedades</h2>
        <div className="flex items-center gap-3">
          <p aria-live="polite" className="text-sm text-stone-600">
            {sinVer.total === 0 ? "Estás al día" : `${sinVer.total} sin ver`}
          </p>
          {sinVer.total > 0 && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => run(() => markVistas(codigo))}>
              Marcar todo como visto
            </Button>
          )}
        </div>
      </div>

      <div role="group" aria-label="Tipo de novedad" className="mt-4 flex gap-1 rounded-2xl bg-stone-200 p-1">
        {(["publicaciones", "bajas"] as const).map((solapa) => (
          <button
            key={solapa}
            type="button"
            aria-pressed={ver === solapa}
            onClick={() => setParams({ ver: solapa })}
            className={cx("min-h-9 flex-1 rounded-xl px-2 py-1 text-sm transition-colors duration-200", ver === solapa ? "bg-brand-700 font-medium text-white" : "text-stone-700 hover:text-ink")}
          >
            {solapa === "bajas" ? "Bajas de precio" : "Nuevas publicaciones"}
            {sinVer[solapa] > 0 && ` (${sinVer[solapa]})`}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {novedades.data.length === 0 ? (
          <EmptyState title="Todavía no hay novedades para esta búsqueda" />
        ) : (
          <>
            <ul className={cx("divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white shadow-card", loading && "opacity-60")} aria-busy={loading}>
              {novedades.data.map((novedad) => (
                <NovedadItem key={novedad.id} novedad={novedad} busy={busy} onVer={(id) => run(() => markVistas(codigo, id))} />
              ))}
            </ul>
            <div className="mt-6">
              <Pagination page={novedades.page} totalPages={novedades.totalPages} onChange={(next) => setParams({ ver, page: String(next) })} />
            </div>
          </>
        )}
      </div>

      {dialogo === "editar" && (
        <EditarCriteriosModal
          alerta={alerta}
          onClose={() => setDialogo(null)}
          onSaved={() => {
            setDialogo(null);
            reload();
          }}
        />
      )}
      {dialogo === "eliminar" && (
        <ConfirmDialog
          title="¿Eliminar la alerta?"
          description="Se borra junto con sus novedades y el link deja de funcionar."
          confirmLabel="Eliminar"
          danger
          loading={busy}
          onConfirm={eliminar}
          onCancel={() => setDialogo(null)}
        />
      )}
    </div>
  );
};
