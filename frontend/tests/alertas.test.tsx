/**
 * recorre las alertas de busqueda desde las pantallas
 * guardar una busqueda y seguirla con su codigo y ver los cambios de precio
 * los servicios estan simulados
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as alertas from "../src/services/alertas";
import type { CambioPrecio } from "../src/types/api";
import { desdeFiltros, validarCriterios } from "../src/utils/criterios";
import { alerta, api, apiError, novedad, paged, property, renderApp, resetApi, signIn } from "./helpers";

vi.mock("../src/services/auth");
vi.mock("../src/services/properties");
vi.mock("../src/services/agencies");
vi.mock("../src/services/panel");
vi.mock("../src/services/alertas");

const servicio = vi.mocked(alertas);
const CODIGO = alerta().codigoSeguimiento;
const BAJA: CambioPrecio = { id: 1, precioAnterior: 150000, precioNuevo: 120000, monedaAnterior: "USD", moneda: "USD", fecha: "2026-02-01T12:00:00.000Z" };

beforeEach(() => {
  resetApi();
  api.properties.listTags.mockResolvedValue([{ id: 1, tag: "Pileta" }]);
  servicio.previsualizar.mockResolvedValue(3);
  servicio.createAlerta.mockResolvedValue(alerta());
  servicio.getAlerta.mockResolvedValue(alerta());
  servicio.updateCriterios.mockResolvedValue(alerta());
  servicio.changeAlertaStatus.mockResolvedValue(alerta());
});

/**
 * abre el inicio con unos filtros y la ventana para guardar la busqueda
 *
 * @param query filtros de la url
 * @returns el usuario simulado y la ventana
 */
const abrirModal = async (query: string) => {
  const user = userEvent.setup();
  renderApp(`/${query}`);
  await waitFor(() => expect(api.properties.listTags).toHaveBeenCalled());
  await user.click(await screen.findByRole("button", { name: "Guardar esta búsqueda" }));
  const modal = await screen.findByRole("dialog");
  await within(modal).findByLabelText("Nombre");
  return { user, modal };
};

describe("guardar una busqueda", () => {
  it("precarga los filtros aplicados y al guardar muestra el codigo y copia el link", async () => {
    const { user, modal } = await abrirModal("?operacion=VENTA&tipo=CASA&barrioZona=osten&minPrice=80000&ambientes=3");

    const chips = within(modal).getByRole("list", { name: "Criterios" });
    for (const texto of ["Venta", "Casa", "Ostende", "3 o más ambientes", "Desde USD 80.000"]) expect(within(chips).getByText(texto)).toBeInTheDocument();
    expect(await within(modal).findByText("Hoy hay 3 propiedades que coinciden")).toBeInTheDocument();

    await user.type(within(modal).getByLabelText("Nombre"), "Lucía");
    await user.type(within(modal).getByLabelText("Teléfono"), "2254 55-4321");
    await user.click(within(modal).getByRole("button", { name: "Guardar búsqueda" }));

    expect(await screen.findByText(CODIGO)).toBeInTheDocument();
    expect(servicio.createAlerta).toHaveBeenCalledWith({
      nombre: "Lucía",
      telefono: "2254 55-4321",
      operacion: "VENTA",
      tipo: "CASA",
      moneda: "USD",
      precioMin: 80000,
      precioMax: null,
      zonas: ["Ostende"],
      ambientesMin: 3,
      amenities: [],
    });
    await user.click(screen.getByRole("button", { name: "Copiar link" }));
    expect(await screen.findByRole("button", { name: "Link copiado" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/alertas/${CODIGO}`);
  });

  it("vuelve a contar las coincidencias cuando cambian los criterios", async () => {
    const { user, modal } = await abrirModal("?operacion=VENTA&tipo=CASA");
    await within(modal).findByText("Hoy hay 3 propiedades que coinciden");

    servicio.previsualizar.mockResolvedValue(1);
    await user.click(within(modal).getByRole("button", { name: "Cambiar criterios" }));
    await user.click(within(modal).getByRole("button", { name: "Centro" }));

    expect(await within(modal).findByText("Hoy hay 1 propiedad que coincide")).toBeInTheDocument();
    expect(servicio.previsualizar.mock.calls.at(-1)![0].zonas).toEqual(["Centro"]);
  });

  it("sin criterios suficientes o sin datos de contacto no manda nada", async () => {
    const { user, modal } = await abrirModal("");
    await user.click(within(modal).getByRole("button", { name: "Guardar búsqueda" }));

    expect(within(modal).getByText("Decinos tu nombre")).toBeInTheDocument();
    expect(within(modal).getByText("Ingresá un teléfono válido")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Elegí si buscás comprar o alquilar");
    expect(servicio.createAlerta).not.toHaveBeenCalled();
    expect(servicio.previsualizar).not.toHaveBeenCalled();
  });

  it("muestra en un aviso el error del servidor y conserva lo escrito", async () => {
    servicio.createAlerta.mockRejectedValue(apiError(409, "Ya tenés 5 alertas activas o pausadas"));
    const { user, modal } = await abrirModal("?operacion=VENTA&tipo=CASA");
    await user.type(within(modal).getByLabelText("Nombre"), "Lucía");
    await user.type(within(modal).getByLabelText("Teléfono"), "2254554321");
    await user.click(within(modal).getByRole("button", { name: "Guardar búsqueda" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Ya tenés 5 alertas activas o pausadas");
    expect(within(modal).getByLabelText("Nombre")).toHaveValue("Lucía");
  });
});

describe("criterios", () => {
  const base = desdeFiltros({ operacion: "VENTA", tipo: "CASA", barrioZona: "", minPrice: "", maxPrice: "", ambientes: "", q: "", orden: "", tags: [], page: 1 }, [], []);

  it.each([
    [{ operacion: "" as const }, "Elegí si buscás comprar o alquilar"],
    [{ tipo: "" as const }, "Elegí al menos un criterio además de la operación"],
    [{ precioMin: "0", moneda: "USD" as const }, "Los precios tienen que ser mayores a 0"],
    [{ precioMin: "100" }, "Elegí la moneda del rango de precio"],
    [{ precioMin: "200", precioMax: "100", moneda: "USD" as const }, "El precio máximo no puede ser menor al mínimo"],
    [{ zonas: ["a", "b", "c", "d", "e", "f"] }, "Podés elegir hasta 5 zonas"],
    [{}, null],
  ])("valida %j", (cambio, esperado) => {
    expect(validarCriterios({ ...base, ...cambio })).toBe(esperado);
  });
});

describe("pagina de la alerta", () => {
  it("separa las novedades por tipo y cuenta las que faltan ver", async () => {
    const user = userEvent.setup();
    servicio.getAlerta.mockImplementation(async (_codigo, { tipo }) =>
      alerta({
        sinVer: { total: 3, publicaciones: 2, bajas: 1 },
        novedades: paged([tipo === "BAJA_DE_PRECIO" ? novedad({ tipo, cambioPrecio: BAJA }) : novedad()]),
      }),
    );
    renderApp(`/alertas/${CODIGO}`);

    expect(await screen.findByText("3 sin ver")).toBeInTheDocument();
    expect(screen.getByText("Activa")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Casa con pileta en Ostende" })).toHaveAttribute("href", "/propiedades/2");

    await user.click(screen.getByRole("button", { name: "Bajas de precio (1)" }));
    const anterior = await screen.findByText("USD 150.000");
    expect(anterior.tagName).toBe("S");
    expect(screen.getByText("USD 120.000")).toBeInTheDocument();
    expect(screen.getByText(/^-20\s?%$/)).toBeInTheDocument();
    expect(window.location.search).toBe("?ver=bajas");
  });

  it("atenua las que ya no estan publicadas", async () => {
    servicio.getAlerta.mockResolvedValue(alerta({ novedades: paged([novedad({ disponible: false })]) }));
    renderApp(`/alertas/${CODIGO}`);
    expect(await screen.findByText("Ya no disponible")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar como vista" })).not.toBeInTheDocument();
  });

  it("marca una novedad o todas como vistas", async () => {
    const user = userEvent.setup();
    servicio.getAlerta.mockResolvedValue(alerta({ sinVer: { total: 1, publicaciones: 1, bajas: 0 }, novedades: paged([novedad({ id: 7 })]) }));
    renderApp(`/alertas/${CODIGO}`);

    await user.click(await screen.findByRole("button", { name: "Marcar como vista" }));
    expect(servicio.markVistas).toHaveBeenLastCalledWith(CODIGO, 7);
    await user.click(await screen.findByRole("button", { name: "Marcar todo como visto" }));
    expect(servicio.markVistas).toHaveBeenLastCalledWith(CODIGO);
  });

  it("sin novedades muestra el mensaje vacio y deja pausar", async () => {
    const user = userEvent.setup();
    renderApp(`/alertas/${CODIGO}`);
    expect(await screen.findByText("Todavía no hay novedades para esta búsqueda")).toBeInTheDocument();

    servicio.getAlerta.mockResolvedValue(alerta({ estado: "PAUSADA" }));
    await user.click(screen.getByRole("button", { name: "Pausar" }));
    expect(servicio.changeAlertaStatus).toHaveBeenCalledWith(CODIGO, "PAUSADA");
    expect(await screen.findByRole("button", { name: "Reactivar" })).toBeInTheDocument();
  });

  it("edita los criterios partiendo de los guardados", async () => {
    const user = userEvent.setup();
    renderApp(`/alertas/${CODIGO}`);
    await user.click(await screen.findByRole("button", { name: "Editar criterios" }));
    const modal = await screen.findByRole("dialog");
    await user.click(await within(modal).findByRole("button", { name: "Centro" }));
    await user.click(within(modal).getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(servicio.updateCriterios).toHaveBeenCalled());
    expect(servicio.updateCriterios.mock.calls[0][1]).toMatchObject({ operacion: "VENTA", precioMin: 80000, zonas: ["Ostende", "Centro"], amenities: [1] });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("pide confirmacion antes de eliminar y vuelve al inicio", async () => {
    const user = userEvent.setup();
    renderApp(`/alertas/${CODIGO}`);
    await user.click(await screen.findByRole("button", { name: "Eliminar" }));
    expect(servicio.deleteAlerta).not.toHaveBeenCalled();

    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Eliminar" }));
    expect(servicio.deleteAlerta).toHaveBeenCalledWith(CODIGO);
    await waitFor(() => expect(window.location.pathname).toBe("/"));
  });

  it("si el codigo no existe lo dice con claridad", async () => {
    servicio.getAlerta.mockRejectedValue(apiError(404, "No encontramos esa alerta"));
    renderApp("/alertas/nada");
    expect(await screen.findByText("No encontramos esa alerta")).toBeInTheDocument();
  });
});

describe("precios y coincidencias en las pantallas que ya existian", () => {
  it("la tarjeta avisa que bajo de precio", async () => {
    api.properties.listProperties.mockResolvedValue(paged([property({ bajoDePrecio: true })]));
    renderApp("/");
    expect(await screen.findByText("Bajó de precio")).toBeInTheDocument();
  });

  it("el detalle muestra el historial solo si hubo cambios", async () => {
    const { unmount } = renderApp("/propiedades/2");
    await screen.findByRole("heading", { name: "Casa con pileta en Ostende" });
    expect(screen.queryByText("Historial de precios")).not.toBeInTheDocument();
    unmount();

    api.properties.getPriceHistory.mockResolvedValue([BAJA, { ...BAJA, id: 2, precioAnterior: 100000, precioNuevo: 150000 }]);
    renderApp("/propiedades/2");
    expect(await screen.findByText("Historial de precios")).toBeInTheDocument();
    expect(screen.getByText(/^\+50\s?%$/)).toBeInTheDocument();
  });

  it("mis propiedades dice cuantas busquedas coinciden", async () => {
    signIn();
    api.panel.listMyProperties.mockResolvedValue(paged([property({ alertasCoincidentes: 1 }), property({ id: 3, alertasCoincidentes: 4 })]));
    renderApp("/panel/propiedades");
    expect(await screen.findByText("1 búsqueda guardada coincide")).toBeInTheDocument();
    expect(screen.getByText("4 búsquedas guardadas coinciden")).toBeInTheDocument();
  });
});
