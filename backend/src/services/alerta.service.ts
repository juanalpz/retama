/**
 * reglas de negocio de las alertas de busqueda
 * alta y ciclo de vida del lado del interesado y generacion de novedades
 */

import { randomBytes } from "crypto";
import { AppDataSource } from "../config/data-source";
import { Alerta } from "../entities/alerta.entity";
import { HistorialPrecio } from "../entities/historial-precio.entity";
import { Novedad } from "../entities/novedad.entity";
import { alertaRepository, DIAS_VENCIMIENTO, EventoNovedad, TipoNovedad } from "../repositories/alerta.repository";
import { PaginatedResult, propertyRepository } from "../repositories/property.repository";
import { ALERTA_TRANSITIONS, CreateAlertaDTO, CriteriosDTO } from "../schemas/alerta.schema";
import { idToTipo, tipoToId } from "../utils/property-type.utils";
import { ServiceResult, fail } from "../utils/result.utils";
import { activityService } from "./activity.service";

// cantidad maxima de alertas sin eliminar de un mismo telefono
export const MAX_ALERTAS = 5;

const NO_ENCONTRADA = 'No encontramos una alerta con ese código';

// cambio de precio tal como se muestra al publico
export interface CambioPrecioDTO {
  id: number;
  precioAnterior: number;
  precioNuevo: number;
  monedaAnterior: string;
  moneda: string;
  fecha: Date;
}

// novedad con lo justo para dibujarla y llegar a la propiedad
export interface NovedadDTO {
  id: number;
  tipo: string;
  vista: boolean;
  // false si la propiedad ya no esta publicada
  disponible: boolean;
  fecha: Date;
  propiedad: {
    id: number;
    titulo: string;
    operacion: string;
    precio: number | null;
    moneda: string | null;
    barrioZona: string | null;
    foto: string | null;
  };
  cambioPrecio: CambioPrecioDTO | null;
}

// alerta tal como la ve quien tiene el codigo
export interface AlertaDTO {
  codigoSeguimiento: string;
  nombre: string;
  // solo los ultimos 4 digitos
  telefono: string;
  estado: string;
  criterios: {
    operacion: string;
    tipo: string | null;
    moneda: string | null;
    precioMin: number | null;
    precioMax: number | null;
    zonas: string[];
    ambientesMin: number | null;
    amenities: { id: number; tag: string }[];
  };
  ultimaVisita: Date;
  createdAt: Date;
}

/**
 * recorta un cambio de precio a lo que se publica
 *
 * @param cambio registro del historial
 * @returns el cambio sin datos internos
 */
export const toCambioPrecioDTO = (cambio: HistorialPrecio): CambioPrecioDTO => ({
  id: cambio.id,
  precioAnterior: cambio.precioAnterior,
  precioNuevo: cambio.precioNuevo,
  monedaAnterior: cambio.monedaAnterior,
  moneda: cambio.moneda,
  fecha: cambio.fechaCambio,
});

/**
 * arma la vista de una alerta sin exponer el telefono completo
 *
 * @param alerta alerta con sus amenities
 * @returns los datos que puede ver quien tiene el codigo
 */
const toAlertaDTO = (alerta: Alerta): AlertaDTO => ({
  codigoSeguimiento: alerta.codigoSeguimiento,
  nombre: alerta.nombre,
  telefono: `****${alerta.telefono.slice(-4)}`,
  estado: alerta.estado,
  criterios: {
    operacion: alerta.operacion,
    tipo: idToTipo(alerta.idTipoPropiedad),
    moneda: alerta.moneda,
    precioMin: alerta.precioMin,
    precioMax: alerta.precioMax,
    zonas: alerta.zonas,
    ambientesMin: alerta.ambientesMin,
    amenities: alerta.amenities.map(({ id, tag }) => ({ id, tag })),
  },
  ultimaVisita: alerta.ultimaVisita,
  createdAt: alerta.createdAt,
});

/**
 * arma la vista de una novedad
 *
 * @param novedad novedad con su propiedad y su cambio de precio
 * @returns los datos para mostrarla
 */
const toNovedadDTO = ({ property, historialPrecio, ...novedad }: Novedad): NovedadDTO => ({
  id: novedad.id,
  tipo: novedad.tipo,
  vista: novedad.vista,
  disponible: property.estado === 'PUBLICADA',
  fecha: novedad.fechaCreacion,
  propiedad: {
    id: property.id,
    titulo: property.titulo,
    operacion: property.operacion,
    precio: property.precio,
    moneda: property.moneda,
    barrioZona: property.barrioZona,
    foto: (property.fotos.find((foto) => foto.esPortada) ?? property.fotos[0])?.url ?? null,
  },
  cambioPrecio: historialPrecio ? toCambioPrecioDTO(historialPrecio) : null,
});

/**
 * reglas de las alertas y generacion de novedades
 */
class AlertaService {
  /**
   * cuenta las propiedades publicadas que hoy cumplen unos criterios
   * usa el mismo listado que la busqueda publica
   *
   * @param criterios criterios ya validados
   * @returns la cantidad de propiedades o un error 400 si una zona o amenity no existe
   */
  async previsualizar(criterios: CriteriosDTO): Promise<ServiceResult<{ coincidencias: number }>> {
    const datos = await this.resolverCriterios(criterios);
    if (!datos.success) return datos;

    const { total } = await propertyRepository.findFiltered({
      operacion: criterios.operacion,
      tipo: criterios.tipo ?? undefined,
      moneda: criterios.moneda ?? undefined,
      minPrice: criterios.precioMin ?? undefined,
      maxPrice: criterios.precioMax ?? undefined,
      zonas: criterios.zonas,
      ambientesMin: criterios.ambientesMin ?? undefined,
      tags: criterios.amenities.map(String),
      limit: 1,
    });
    return { success: true, coincidencias: total };
  }

  /**
   * guarda una busqueda
   * las propiedades que ya estaban publicadas no generan novedades
   *
   * @param data nombre y telefono y criterios ya validados
   * @returns la alerta con su codigo o un error 400 si un criterio no existe o 409 si el telefono llego al limite
   */
  async create({ nombre, telefono, ...criterios }: CreateAlertaDTO): Promise<ServiceResult<{ alerta: AlertaDTO }>> {
    const datos = await this.resolverCriterios(criterios);
    if (!datos.success) return datos;

    const alerta = await alertaRepository.createWithLimit({
      ...datos.criterios,
      nombre,
      telefono,
      // al azar para que un codigo no ayude a adivinar otro
      codigoSeguimiento: randomBytes(12).toString('hex'),
    }, MAX_ALERTAS);

    if (!alerta) {
      return fail(409, `Ese teléfono ya tiene ${MAX_ALERTAS} búsquedas guardadas. Eliminá alguna para guardar una nueva.`);
    }
    return { success: true, alerta: toAlertaDTO(alerta) };
  }

  /**
   * abre una alerta con sus novedades y registra la visita
   *
   * @param codigo codigo de seguimiento
   * @param tipo tipo de novedad por el que filtrar y es opcional
   * @param page numero de pagina
   * @param limit cantidad por pagina
   * @returns la alerta con sus novedades paginadas y la cantidad sin ver o un error 404 si no existe
   */
  async open(codigo: string, tipo: TipoNovedad | undefined, page: number, limit: number): Promise<ServiceResult<{
    alerta: AlertaDTO & { sinVer: { total: number; publicaciones: number; bajas: number }; novedades: PaginatedResult<NovedadDTO> };
  }>> {
    const alerta = await this.findVigente(codigo);
    if (!alerta) return fail(404, NO_ENCONTRADA);

    await alertaRepository.touch(alerta.id);
    const novedades = await alertaRepository.findNovedades(alerta.id, tipo, page, limit);
    const sinVer = await alertaRepository.countSinVer(alerta.id);

    return {
      success: true,
      alerta: {
        ...toAlertaDTO(alerta),
        sinVer: { total: sinVer.publicaciones + sinVer.bajas, ...sinVer },
        novedades: { ...novedades, data: novedades.data.map(toNovedadDTO) },
      },
    };
  }

  /**
   * reemplaza los criterios de una alerta sin generar novedades hacia atras
   *
   * @param codigo codigo de seguimiento
   * @param criterios criterios nuevos ya validados
   * @returns la alerta actualizada o un error 404 si no existe o 400 si un criterio no existe
   */
  async updateCriterios(codigo: string, criterios: CriteriosDTO): Promise<ServiceResult<{ alerta: AlertaDTO }>> {
    const alerta = await this.findVigente(codigo);
    if (!alerta) return fail(404, NO_ENCONTRADA);

    const datos = await this.resolverCriterios(criterios);
    if (!datos.success) return datos;

    await alertaRepository.renew(alerta.id);
    await alertaRepository.update(alerta.id, datos.criterios);
    return { success: true, alerta: toAlertaDTO({ ...alerta, ...datos.criterios } as Alerta) };
  }

  /**
   * pausa o reactiva una alerta
   * al reactivarla solo recibe lo que pase desde ese momento
   *
   * @param codigo codigo de seguimiento
   * @param estado estado al que se quiere pasar
   * @returns la alerta actualizada o un error 404 si no existe o 409 si la transicion no es valida
   */
  async changeStatus(codigo: string, estado: string): Promise<ServiceResult<{ alerta: AlertaDTO }>> {
    const alerta = await this.findVigente(codigo);
    if (!alerta) return fail(404, NO_ENCONTRADA);

    if (!ALERTA_TRANSITIONS[alerta.estado].includes(estado)) {
      return fail(409, `Una alerta ${alerta.estado} no puede pasar a ${estado}`);
    }

    if (estado === 'ACTIVA') {
      await alertaRepository.renew(alerta.id);
      await alertaRepository.touch(alerta.id);
    }
    await alertaRepository.update(alerta.id, { estado });
    return { success: true, alerta: toAlertaDTO({ ...alerta, estado } as Alerta) };
  }

  /**
   * elimina una alerta con todas sus novedades
   *
   * @param codigo codigo de seguimiento
   * @returns exito o un error 404 si no existe
   */
  async delete(codigo: string): Promise<ServiceResult> {
    const alerta = await alertaRepository.findByCodigo(codigo);
    if (!alerta) return fail(404, NO_ENCONTRADA);
    await alertaRepository.delete(alerta.id);
    return { success: true };
  }

  /**
   * marca como vistas una novedad o todas las de una alerta
   *
   * @param codigo codigo de seguimiento
   * @param novedad id de la novedad y si falta se marcan todas
   * @returns la cantidad sin ver que queda o un error 404 si la alerta o la novedad no existen
   */
  async markVistas(codigo: string, novedad?: number): Promise<ServiceResult<{ sinVer: number }>> {
    const alerta = await alertaRepository.findByCodigo(codigo);
    if (!alerta) return fail(404, NO_ENCONTRADA);

    const marcadas = await alertaRepository.markVistas(alerta.id, novedad);
    if (novedad && marcadas === 0) return fail(404, 'Novedad no encontrada');

    const { publicaciones, bajas } = await alertaRepository.countSinVer(alerta.id);
    return { success: true, sinVer: publicaciones + bajas };
  }

  /**
   * genera las novedades de un evento y le avisa al vendedor a cuantas alertas llego
   * todo va en una transaccion y si algo falla el evento queda pendiente para reintentar
   * nunca lanza el error para no romper la publicacion ni la edicion
   *
   * @param evento publicacion o baja de precio
   * @returns nada
   */
  async generarNovedades(evento: EventoNovedad): Promise<void> {
    try {
      await AppDataSource.transaction(async (manager) => {
        const origen = await alertaRepository.lockEvento(manager, evento);
        if (!origen) return;

        const cantidad = await alertaRepository.insertNovedades(manager, evento);
        if (cantidad > 0) {
          const busquedas = cantidad === 1 ? '1 búsqueda guardada' : `${cantidad} búsquedas guardadas`;
          const [tipo, mensaje] = evento.tipo === 'NUEVA_PUBLICACION'
            ? ['ALERTA_PUBLICACION', `Tu propiedad "${origen.titulo}" le llegó a ${busquedas}`]
            : ['ALERTA_BAJA', `La baja de precio de "${origen.titulo}" le llegó a ${busquedas}`];
          await activityService.notify(origen.vendedor, tipo, origen.propiedad, 'propiedad', mensaje, manager);
        }
        await alertaRepository.closeEvento(manager, evento);
      });
    } catch (error) {
      console.error('no se pudieron generar las novedades y se van a reintentar:', error);
    }
  }

  /**
   * vuelve a procesar los eventos que quedaron pendientes por un error
   * lo llama el servidor al iniciar y cada pocos minutos
   *
   * @returns nada
   */
  async reintentarPendientes(): Promise<void> {
    try {
      for (const evento of await alertaRepository.findEventosPendientes()) {
        await this.generarNovedades(evento);
      }
    } catch (error) {
      console.error('no se pudieron buscar las novedades pendientes:', error);
    }
  }

  /**
   * busca una alerta y si paso demasiado tiempo sin abrirse la vence
   *
   * @param codigo codigo de seguimiento
   * @returns la alerta con su estado al dia o null si no existe
   */
  private async findVigente(codigo: string): Promise<Alerta | null> {
    const alerta = await alertaRepository.findByCodigo(codigo);
    if (!alerta) return null;

    const limite = Date.now() - DIAS_VENCIMIENTO * 24 * 60 * 60 * 1000;
    if (alerta.estado === 'ACTIVA' && alerta.ultimaVisita.getTime() <= limite) {
      alerta.estado = 'VENCIDA';
      await alertaRepository.update(alerta.id, { estado: alerta.estado });
    }
    return alerta;
  }

  /**
   * verifica que las zonas y amenities existan y pasa los criterios a columnas
   *
   * @param criterios criterios ya validados por el schema
   * @returns los datos listos para guardar o un error 400 si alguno no existe
   */
  private async resolverCriterios(criterios: CriteriosDTO): Promise<ServiceResult<{ criterios: Partial<Alerta> }>> {
    const { tipo, amenities, ...resto } = criterios;

    const existentes = await propertyRepository.findZonas();
    const zonas = new Set<string>();
    for (const zona of criterios.zonas) {
      const existente = existentes.find((nombre) => nombre.toLowerCase() === zona.toLowerCase());
      if (!existente) return fail(400, `La zona "${zona}" no existe`);
      zonas.add(existente);
    }

    const ids = [...new Set(amenities)];
    const tags = ids.length > 0 ? await propertyRepository.findTagsByIds(ids) : [];
    if (tags.length < ids.length) return fail(400, 'Alguna de las amenities elegidas no existe');

    return {
      success: true,
      criterios: {
        operacion: resto.operacion,
        idTipoPropiedad: tipoToId(tipo),
        moneda: resto.moneda ?? null,
        precioMin: resto.precioMin ?? null,
        precioMax: resto.precioMax ?? null,
        zonas: [...zonas],
        ambientesMin: resto.ambientesMin ?? null,
        amenities: tags,
      },
    };
  }
}

export const alertaService = new AlertaService();
