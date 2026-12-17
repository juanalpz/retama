/**
 * datos de prueba de las alertas de busqueda
 * suma propiedades para que los listados tengan varias paginas y propiedades preparadas para la demo
 * los codigos de seguimiento son fijos porque figuran en el guion de la demo
 */

import { EntityManager } from "typeorm";
import { Alerta } from "../entities/alerta.entity";
import { Tag } from "../entities/tag.entity";
import { coincide } from "../repositories/alerta.repository";
import { tipoToId } from "../utils/property-type.utils";
import type { PropiedadSeed } from "./seed";

// propiedades de juan que se usan durante la demo
const PROPIEDADES_DEMO: PropiedadSeed[] = [
  { titulo: "Casa con galería en Ostende", descripcion: "Casa de una planta con galería, parrilla y fondo libre. Lista para publicar.", tipo: "CASA", operacion: "VENTA", precio: 110000, moneda: "USD", direccion: "Estocolmo 512", zona: "Ostende", total: 420, cubierta: 115, ambientes: 4, dormitorios: 3, banios: 2, antiguedad: 9, tags: ["Parrilla", "Cochera"], historial: [], creada: 1 },
  { titulo: "Casa a cinco cuadras del mar", descripcion: "Casa en esquina con jardín al frente y cochera cubierta.", tipo: "CASA", operacion: "VENTA", precio: 140000, moneda: "USD", direccion: "Biarritz 1030", zona: "Ostende", total: 380, cubierta: 125, ambientes: 4, dormitorios: 3, banios: 2, antiguedad: 11, tags: ["Cochera"], historial: [["PUBLICADA", 20]], creada: 21 },
  { titulo: "Casa con altillo y deck", descripcion: "Casa de dos plantas con altillo, deck de madera y parrilla.", tipo: "CASA", operacion: "VENTA", precio: 158000, moneda: "USD", direccion: "Nuestras Malvinas 640", zona: "Ostende", total: 500, cubierta: 150, ambientes: 5, dormitorios: 3, banios: 2, antiguedad: 7, tags: ["Parrilla"], historial: [["PUBLICADA", 16]], creada: 17 },
  { titulo: "Depto 3 ambientes reciclado", descripcion: "Departamento reciclado a nuevo, con cocina integrada y balcón.", tipo: "DEPARTAMENTO", operacion: "VENTA", precio: 95000, moneda: "USD", direccion: "Simbad el Marino 85", zona: "Centro", total: 68, cubierta: 62, ambientes: 3, dormitorios: 2, banios: 1, antiguedad: 25, tags: ["Balcón"], historial: [["PUBLICADA", 50]], creada: 52, precios: [[98000, 45], [105000, 32], [99000, 12], [92000, 4]] },
  { titulo: "Casa de madera entre médanos", descripcion: "Casa de madera con vista a los médanos, reservada hace pocos días.", tipo: "CASA", operacion: "VENTA", precio: 132000, moneda: "USD", direccion: "Los Alerces 77", zona: "Valeria del Mar", total: 540, cubierta: 100, ambientes: 3, dormitorios: 2, banios: 1, antiguedad: 14, tags: ["Parrilla"], historial: [["PUBLICADA", 15], ["RESERVADA", 3]], creada: 16 },
];

const ZONAS = ["Centro", "Ostende", "Pinamar Norte", "Valeria del Mar", "Golf", "Mar de las Pampas", "Cariló"];
const CALLES = ["Los Pinos", "De la Sirena", "Las Acacias", "Del Besugo", "Los Ciervos", "Marco Polo", "De las Artes"];

// modelos que se repiten en cada zona
const MODELOS: Pick<PropiedadSeed, "titulo" | "tipo" | "operacion" | "precio" | "moneda" | "total" | "cubierta" | "ambientes" | "tags">[] = [
  { titulo: "Casa de 3 ambientes con jardín", tipo: "CASA", operacion: "VENTA", precio: 90000, moneda: "USD", total: 300, cubierta: 85, ambientes: 3, tags: ["Parrilla"] },
  { titulo: "Chalet de 5 ambientes con parque", tipo: "CASA", operacion: "VENTA", precio: 230000, moneda: "USD", total: 750, cubierta: 190, ambientes: 5, tags: ["Pileta", "Parrilla", "Cochera"] },
  { titulo: "Casa de 4 ambientes para todo el año", tipo: "CASA", operacion: "ALQUILER", precio: 850, moneda: "USD", total: 400, cubierta: 120, ambientes: 4, tags: ["Cochera", "Apto mascotas"] },
  { titulo: "Cabaña de 3 ambientes", tipo: "CASA", operacion: "ALQUILER", precio: 600, moneda: "USD", total: 350, cubierta: 70, ambientes: 3, tags: ["Parrilla", "Apto mascotas"] },
  { titulo: "Depto 2 ambientes con cochera", tipo: "DEPARTAMENTO", operacion: "VENTA", precio: 72000, moneda: "USD", total: 48, cubierta: 44, ambientes: 2, tags: ["Cochera"] },
  { titulo: "Depto 3 ambientes a estrenar", tipo: "DEPARTAMENTO", operacion: "VENTA", precio: 118000, moneda: "USD", total: 75, cubierta: 68, ambientes: 3, tags: ["Balcón", "Gimnasio", "Seguridad 24hs"] },
  { titulo: "Monoambiente amoblado", tipo: "DEPARTAMENTO", operacion: "ALQUILER", precio: 300, moneda: "USD", total: 30, cubierta: 28, ambientes: 1, tags: ["Seguridad 24hs"] },
  { titulo: "Depto 2 ambientes luminoso", tipo: "DEPARTAMENTO", operacion: "ALQUILER", precio: 420, moneda: "USD", total: 46, cubierta: 42, ambientes: 2, tags: ["Balcón"] },
  { titulo: "Depto 3 ambientes con parrilla", tipo: "DEPARTAMENTO", operacion: "ALQUILER", precio: 620000, moneda: "ARS", total: 80, cubierta: 70, ambientes: 3, tags: ["Parrilla", "Balcón"] },
  { titulo: "Local a la calle", tipo: "COMERCIAL", operacion: "VENTA", precio: 105000, moneda: "USD", total: 60, cubierta: 60, ambientes: 1, tags: ["Apto profesional"] },
  { titulo: "Local con vidriera", tipo: "COMERCIAL", operacion: "ALQUILER", precio: 780000, moneda: "ARS", total: 55, cubierta: 55, ambientes: 1, tags: [] },
  { titulo: "Oficina de 2 ambientes", tipo: "COMERCIAL", operacion: "ALQUILER", precio: 500000, moneda: "ARS", total: 42, cubierta: 42, ambientes: 2, tags: ["Apto profesional", "Seguridad 24hs"] },
  { titulo: "Lote en esquina", tipo: "TERRENO", operacion: "VENTA", precio: 55000, moneda: "USD", total: 600, tags: [] },
  { titulo: "Lote residencial", tipo: "TERRENO", operacion: "VENTA", precio: 78000, moneda: "USD", total: 900, tags: [] },
];

// una propiedad publicada de cada modelo en cada zona
// son mas viejas que las demas para quedar al final del listado
const PROPIEDADES_LISTADO: PropiedadSeed[] = MODELOS.flatMap((modelo, m) =>
  ZONAS.map((zona, z) => ({
    ...modelo,
    titulo: `${modelo.titulo} en ${zona}`,
    descripcion: `${modelo.titulo} en ${zona}, sobre calle tranquila y cerca de los comercios de la zona.`,
    // cada zona es un 5 por ciento mas cara que la anterior
    precio: Math.round((modelo.precio * (1 + z * 0.05)) / 10) * 10,
    direccion: `${CALLES[z]} ${100 + m * 35}`,
    zona,
    dormitorios: modelo.ambientes && modelo.ambientes > 1 ? modelo.ambientes - 1 : undefined,
    banios: modelo.cubierta ? 1 : undefined,
    historial: [["PUBLICADA", 44 + m * ZONAS.length + z]],
    creada: 45 + m * ZONAS.length + z,
    soloListado: true,
  })),
);

/**
 * propiedades que se suman a las de cada inmobiliaria
 *
 * @param email email del vendedor
 * @returns las de la demo para juan y las del listado repartidas entre los demas
 */
export const propiedadesExtra = (email: string): PropiedadSeed[] => {
  if (email === "juan@inmobiliaria.com") return PROPIEDADES_DEMO;
  return PROPIEDADES_LISTADO.filter((_, i) => (i % 2 === 0) === (email === "maria@urbana.com"));
};

interface AlertaSeed {
  codigo: string;
  nombre: string;
  telefono: string;
  operacion: string;
  tipo?: string;
  moneda?: string;
  precioMin?: number;
  precioMax?: number;
  zonas?: string[];
  ambientesMin?: number;
  amenities?: string[];
  estado?: string;
  // hace cuantos dias se creo y se abrio por ultima vez
  creada: number;
  visita: number;
}

const ALERTAS: AlertaSeed[] = [
  { codigo: "7c1e94d2a6b05f38e1d47a9c", nombre: "Lucía Fernández", telefono: "2254551001", operacion: "VENTA", moneda: "USD", creada: 70, visita: 10 },
  { codigo: "3f77daf85b677eff2c06dc4e", nombre: "Tomás Rivas", telefono: "2254551002", operacion: "VENTA", tipo: "CASA", moneda: "USD", precioMax: 150000, zonas: ["Ostende"], estado: "PAUSADA", creada: 60, visita: 12 },
  { codigo: "20f596e49ec28538b9239c99", nombre: "Elena Suárez", telefono: "2254551003", operacion: "ALQUILER", tipo: "DEPARTAMENTO", zonas: ["Centro", "Golf"], estado: "VENCIDA", creada: 150, visita: 95 },
  // telefono que ya llego al limite de alertas
  { codigo: "3eaf33536e1fec0d495c41c0", nombre: "Raúl Benítez", telefono: "2254551005", operacion: "ALQUILER", tipo: "CASA", creada: 30, visita: 5 },
  { codigo: "b84e0c6d71f2935aa0c4e817", nombre: "Raúl Benítez", telefono: "2254551005", operacion: "ALQUILER", tipo: "COMERCIAL", moneda: "ARS", creada: 30, visita: 5 },
  { codigo: "e5902bd4f86a17c3540d9be2", nombre: "Raúl Benítez", telefono: "2254551005", operacion: "ALQUILER", zonas: ["Cariló", "Mar de las Pampas"], creada: 29, visita: 5 },
  { codigo: "16d3f7a08c5be94271fa03d8", nombre: "Raúl Benítez", telefono: "2254551005", operacion: "ALQUILER", ambientesMin: 3, creada: 29, visita: 5 },
  { codigo: "c92a5e1b04d876f3e7b160ad", nombre: "Raúl Benítez", telefono: "2254551005", operacion: "ALQUILER", amenities: ["Apto mascotas"], creada: 28, visita: 5 },
];

/**
 * crea las alertas con las novedades que habrian recibido segun los datos cargados
 * usa la misma regla de coincidencia que la api y por eso primero las guarda activas
 *
 * @param manager conexion abierta
 * @param tags amenities por nombre
 * @param haceDias funcion que calcula una fecha hacia atras
 * @returns la cantidad de alertas creadas
 */
export const cargarAlertas = async (manager: EntityManager, tags: Map<string, Tag>, haceDias: (n: number) => Date): Promise<number> => {
  const guardadas = await manager.save(ALERTAS.map((a) => manager.create(Alerta, {
    codigoSeguimiento: a.codigo,
    nombre: a.nombre,
    telefono: a.telefono,
    operacion: a.operacion,
    idTipoPropiedad: a.tipo ? tipoToId(a.tipo) : null,
    moneda: a.moneda ?? null,
    precioMin: a.precioMin ?? null,
    precioMax: a.precioMax ?? null,
    zonas: a.zonas ?? [],
    ambientesMin: a.ambientesMin ?? null,
    amenities: (a.amenities ?? []).map((nombre) => tags.get(nombre)!),
    vigenteDesde: haceDias(a.creada),
    createdAt: haceDias(a.creada),
  })));

  // una novedad por cada primera publicacion y por cada baja posterior al alta
  await manager.query(`
    INSERT INTO novedades (tipo, id_alerta, id_propiedad, fecha_creacion)
    SELECT 'NUEVA_PUBLICACION', a.id_alerta, p.id_propiedad, e.fecha_cambio
    FROM propiedades_cambios_logs e
    JOIN propiedades p ON p.id_propiedad = e.id_propiedad
    JOIN alertas a ON ${coincide()} AND a.vigente_desde <= e.fecha_cambio
    WHERE e.estado_viejo = 'BORRADOR' AND e.estado_nuevo = 'PUBLICADA'
    ORDER BY e.fecha_cambio
  `);
  await manager.query(`
    INSERT INTO novedades (tipo, id_alerta, id_propiedad, id_historial_precio, fecha_creacion)
    SELECT 'BAJA_DE_PRECIO', a.id_alerta, p.id_propiedad, e.id_historial_precio, e.fecha_cambio
    FROM historial_precios e
    JOIN propiedades p ON p.id_propiedad = e.id_propiedad
    JOIN alertas a ON ${coincide("e.precio_nuevo")} AND a.vigente_desde <= e.fecha_cambio
    WHERE e.precio_nuevo < e.precio_anterior AND e.moneda = e.moneda_anterior
    ORDER BY e.fecha_cambio
  `);

  // recien aca cada alerta queda en su estado y con su ultima visita
  for (const [i, a] of ALERTAS.entries()) {
    await manager.update(Alerta, guardadas[i].id, { estado: a.estado ?? "ACTIVA", ultimaVisita: haceDias(a.visita) });
  }
  await manager.query("UPDATE novedades n SET vista = true FROM alertas a WHERE a.id_alerta = n.id_alerta AND n.fecha_creacion < a.ultima_visita");

  return ALERTAS.length;
};
