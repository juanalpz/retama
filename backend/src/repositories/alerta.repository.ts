/**
 * acceso a datos de las alertas y de sus novedades
 * aca vive la consulta que cruza alertas con propiedades
 */

import { EntityManager, Repository } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Alerta } from "../entities/alerta.entity";
import { Novedad } from "../entities/novedad.entity";
import { PaginatedResult } from "./property.repository";

// dias sin abrir una alerta despues de los cuales vence
export const DIAS_VENCIMIENTO = 90;

export type TipoNovedad = 'NUEVA_PUBLICACION' | 'BAJA_DE_PRECIO';

// hecho que puede generar novedades
// el id es el del historial de estados o el del historial de precios segun el tipo
export interface EventoNovedad {
  tipo: TipoNovedad;
  id: number;
}

// tabla y columna de donde sale cada tipo de evento
const ORIGEN: Record<TipoNovedad, { tabla: string; clave: string; precio: string; historial: string }> = {
  NUEVA_PUBLICACION: { tabla: 'propiedades_cambios_logs', clave: 'id_log', precio: 'p.precio', historial: 'NULL::int' },
  BAJA_DE_PRECIO: { tabla: 'historial_precios', clave: 'id_historial_precio', precio: 'e.precio_nuevo', historial: 'e.id_historial_precio' },
};

/**
 * arma la condicion sql que decide si la alerta a coincide con la propiedad p
 * un criterio vacio no filtra y una alerta vencida o pausada nunca coincide
 *
 * @param precio expresion sql del precio a comparar
 * @returns la condicion para usar en un join o en un where
 */
export const coincide = (precio = 'p.precio'): string => `
  a.estado = 'ACTIVA'
  AND a.ultima_visita > now() - INTERVAL '${DIAS_VENCIMIENTO} days'
  AND a.operacion = p.operacion
  AND (a.id_tipo_propiedad IS NULL OR a.id_tipo_propiedad = p.id_tipo_propiedad)
  AND (a.moneda IS NULL OR a.moneda = p.moneda)
  AND (a.precio_min IS NULL OR ${precio} >= a.precio_min)
  AND (a.precio_max IS NULL OR ${precio} <= a.precio_max)
  AND (cardinality(a.zonas) = 0 OR LOWER(p.barrio_zona) IN (SELECT LOWER(z) FROM unnest(a.zonas) z))
  AND (a.ambientes_min IS NULL OR p.ambientes >= a.ambientes_min)
  AND NOT EXISTS (
    SELECT 1 FROM alertas_tags alt
    WHERE alt.id_alerta = a.id_alerta
      AND alt.id_tag NOT IN (SELECT pt.id_tag FROM propiedades_tags pt WHERE pt.id_propiedad = p.id_propiedad)
  )`;

/**
 * consultas de las alertas y de sus novedades
 */
class AlertaRepository {
  /**
   * @returns el repositorio de typeorm de alertas
   */
  private get repository(): Repository<Alerta> {
    return AppDataSource.getRepository(Alerta);
  }

  /**
   * @returns el repositorio de typeorm de novedades
   */
  private get novedadRepository(): Repository<Novedad> {
    return AppDataSource.getRepository(Novedad);
  }

  /**
   * guarda una alerta si el telefono no llego al limite
   * bloquea el telefono durante el alta para que dos pedidos juntos no lo superen
   *
   * @param data datos de la alerta
   * @param limite cantidad maxima de alertas por telefono
   * @returns la alerta guardada o null si el telefono ya llego al limite
   */
  createWithLimit(data: Partial<Alerta>, limite: number): Promise<Alerta | null> {
    return AppDataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [data.telefono]);
      const cantidad = await manager.countBy(Alerta, { telefono: data.telefono });
      if (cantidad >= limite) return null;
      return manager.save(manager.create(Alerta, data));
    });
  }

  /**
   * busca una alerta por su codigo de seguimiento
   *
   * @param codigo codigo de seguimiento
   * @returns la alerta con sus amenities o null si no existe
   */
  findByCodigo(codigo: string): Promise<Alerta | null> {
    return this.repository.findOne({ where: { codigoSeguimiento: codigo }, relations: { amenities: true } });
  }

  /**
   * cambia solo los datos indicados de una alerta
   *
   * @param id id de la alerta
   * @param data campos a modificar
   * @returns nada
   */
  async update(id: number, data: Partial<Alerta>): Promise<void> {
    await this.repository.save({ id, ...data });
  }

  /**
   * registra que el interesado abrio la alerta
   *
   * @param id id de la alerta
   * @returns nada
   */
  async touch(id: number): Promise<void> {
    await this.repository.update(id, { ultimaVisita: () => 'now()' });
  }

  /**
   * hace que la alerta reciba solo lo que pase de ahora en adelante
   *
   * @param id id de la alerta
   * @returns nada
   */
  async renew(id: number): Promise<void> {
    await this.repository.update(id, { vigenteDesde: () => 'now()' });
  }

  /**
   * borra una alerta y la base borra sus novedades en cascada
   *
   * @param id id de la alerta
   * @returns nada
   */
  async delete(id: number): Promise<void> {
    await this.repository.delete(id);
  }

  /**
   * novedades de una alerta con la mas reciente primero
   *
   * @param id id de la alerta
   * @param tipo tipo de novedad por el que filtrar y es opcional
   * @param page numero de pagina
   * @param limit cantidad por pagina
   * @returns un resultado paginado con la propiedad y el cambio de precio de cada novedad
   */
  async findNovedades(id: number, tipo: TipoNovedad | undefined, page: number, limit: number): Promise<PaginatedResult<Novedad>> {
    const query = this.novedadRepository.createQueryBuilder('novedad')
      .innerJoinAndSelect('novedad.property', 'property')
      .leftJoinAndSelect('property.fotos', 'fotos')
      .leftJoinAndSelect('novedad.historialPrecio', 'historial')
      .where('novedad.id_alerta = :id', { id });

    if (tipo) query.andWhere('novedad.tipo = :tipo', { tipo });

    const [data, total] = await query
      .orderBy('novedad.fechaCreacion', 'DESC')
      .addOrderBy('novedad.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /**
   * cuenta las novedades sin ver de propiedades que siguen publicadas
   *
   * @param id id de la alerta
   * @returns la cantidad de publicaciones nuevas y de bajas de precio sin ver
   */
  async countSinVer(id: number): Promise<{ publicaciones: number; bajas: number }> {
    const [fila] = await AppDataSource.query(
      `SELECT COUNT(*) FILTER (WHERE n.tipo = 'NUEVA_PUBLICACION')::int AS publicaciones,
              COUNT(*) FILTER (WHERE n.tipo = 'BAJA_DE_PRECIO')::int AS bajas
       FROM novedades n
       JOIN propiedades p ON p.id_propiedad = n.id_propiedad
       WHERE n.id_alerta = $1 AND NOT n.vista AND p.estado = 'PUBLICADA'`, [id]);
    return fila;
  }

  /**
   * marca como vistas una novedad o todas las de una alerta
   *
   * @param id id de la alerta
   * @param novedad id de la novedad y si falta se marcan todas
   * @returns la cantidad de novedades encontradas
   */
  async markVistas(id: number, novedad?: number): Promise<number> {
    const result = await this.novedadRepository.update(
      { alerta: { id }, ...(novedad ? { id: novedad } : {}) },
      { vista: true }
    );
    return result.affected ?? 0;
  }

  /**
   * cuenta las alertas activas que coinciden con cada propiedad publicada
   *
   * @param ids ids de las propiedades
   * @returns un mapa de id de propiedad a cantidad que no incluye las que no tienen ninguna
   */
  async countCoincidentes(ids: number[]): Promise<Map<number, number>> {
    const filas: { id: number; cantidad: number }[] = await AppDataSource.query(
      `SELECT p.id_propiedad AS id, COUNT(*)::int AS cantidad
       FROM propiedades p JOIN alertas a ON ${coincide()}
       WHERE p.id_propiedad = ANY($1) AND p.estado = 'PUBLICADA'
       GROUP BY p.id_propiedad`, [ids]);
    return new Map(filas.map((fila) => [fila.id, fila.cantidad]));
  }

  /**
   * bloquea un evento pendiente para que nadie mas lo procese a la vez
   *
   * @param manager transaccion en curso
   * @param evento evento a procesar
   * @returns la propiedad del evento con su vendedor o null si ya no esta pendiente
   */
  async lockEvento(manager: EntityManager, evento: EventoNovedad): Promise<{ propiedad: number; titulo: string; vendedor: number } | null> {
    const { tabla, clave } = ORIGEN[evento.tipo];
    const filas = await manager.query(
      `SELECT p.id_propiedad AS propiedad, p.titulo, i.id_usuario AS vendedor
       FROM ${tabla} e
       JOIN propiedades p ON p.id_propiedad = e.id_propiedad
       JOIN inmobiliarias i ON i.id_inmobiliaria = p.id_inmobiliaria
       WHERE e.${clave} = $1 AND e.novedades_pendientes
       FOR UPDATE OF e`, [evento.id]);
    return filas[0] ?? null;
  }

  /**
   * crea las novedades de un evento con una sola consulta
   * las que ya existen se ignoran asi que se puede repetir sin duplicar
   *
   * @param manager transaccion en curso
   * @param evento evento a procesar
   * @returns la cantidad de alertas que recibieron la novedad
   */
  async insertNovedades(manager: EntityManager, evento: EventoNovedad): Promise<number> {
    const { tabla, clave, precio, historial } = ORIGEN[evento.tipo];
    const filas = await manager.query(
      `INSERT INTO novedades (tipo, id_alerta, id_propiedad, id_historial_precio)
       SELECT $2, a.id_alerta, p.id_propiedad, ${historial}
       FROM ${tabla} e
       JOIN propiedades p ON p.id_propiedad = e.id_propiedad AND p.estado = 'PUBLICADA'
       JOIN alertas a ON ${coincide(precio)} AND a.vigente_desde <= e.fecha_cambio
       WHERE e.${clave} = $1
       ON CONFLICT DO NOTHING
       RETURNING id_novedad`, [evento.id, evento.tipo]);
    return filas.length;
  }

  /**
   * marca un evento como procesado
   *
   * @param manager transaccion en curso
   * @param evento evento ya procesado
   * @returns nada
   */
  async closeEvento(manager: EntityManager, evento: EventoNovedad): Promise<void> {
    const { tabla, clave } = ORIGEN[evento.tipo];
    await manager.query(`UPDATE ${tabla} SET novedades_pendientes = false WHERE ${clave} = $1`, [evento.id]);
  }

  /**
   * busca los eventos cuyas novedades no se llegaron a generar
   *
   * @returns los eventos pendientes de los dos tipos
   */
  findEventosPendientes(): Promise<EventoNovedad[]> {
    return AppDataSource.query(Object.entries(ORIGEN)
      .map(([tipo, { tabla, clave }]) => `SELECT '${tipo}' AS tipo, ${clave} AS id FROM ${tabla} WHERE novedades_pendientes`)
      .join(' UNION ALL '));
  }
}

export const alertaRepository = new AlertaRepository();
