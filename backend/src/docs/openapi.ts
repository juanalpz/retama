/**
 * documento openapi de los endpoints de alertas e historial de precios
 * se ve con swagger en la ruta docs de la api
 */

const CODIGO = '9f2c41d7a86be05313c7f4ea';

const criterios = {
  operacion: 'VENTA',
  tipo: 'CASA',
  moneda: 'USD',
  precioMin: 80000,
  precioMax: 150000,
  zonas: ['Ostende', 'Valeria del Mar'],
  ambientesMin: 3,
  amenities: [7],
};

const alerta = {
  codigoSeguimiento: CODIGO,
  nombre: 'Lucía',
  telefono: '****4321',
  estado: 'ACTIVA',
  criterios: { ...criterios, amenities: [{ id: 7, tag: 'Parrilla' }] },
  ultimaVisita: '2026-12-16T15:00:00.000Z',
  createdAt: '2026-12-10T15:00:00.000Z',
};

const cambioPrecio = { id: 3, precioAnterior: 140000, precioNuevo: 126000, monedaAnterior: 'USD', moneda: 'USD', fecha: '2026-12-16T14:00:00.000Z' };

const novedad = {
  id: 12,
  tipo: 'BAJA_DE_PRECIO',
  vista: false,
  disponible: true,
  fecha: '2026-12-16T14:00:00.000Z',
  propiedad: { id: 2, titulo: 'Casa con pileta en Ostende', operacion: 'VENTA', precio: 126000, moneda: 'USD', barrioZona: 'Ostende', foto: '/fotos/foto-02.jpg' },
  cambioPrecio,
};

/**
 * arma una respuesta con cuerpo json
 *
 * @param description cuando ocurre
 * @param example ejemplo del cuerpo
 * @param schema nombre del schema o uno escrito en el lugar
 * @returns la respuesta en formato openapi
 */
const json = (description: string, example: unknown, schema: string | object) => ({
  description,
  content: { 'application/json': { schema: typeof schema === 'string' ? { $ref: `#/components/schemas/${schema}` } : schema, example } },
});

/**
 * arma una respuesta de error
 *
 * @param description cuando ocurre
 * @param error mensaje de ejemplo
 * @param details errores por campo y es opcional
 * @returns la respuesta en formato openapi
 */
const error = (description: string, error: string, details?: { field: string; message: string }[]) =>
  json(description, details ? { error, details } : { error }, 'Error');

/**
 * arma el cuerpo de un pedido
 *
 * @param schema nombre del schema
 * @param example ejemplo del cuerpo
 * @returns el cuerpo en formato openapi
 */
const body = (schema: string, example: unknown) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${schema}` }, example } },
});

const invalido = error('Datos inválidos, o una zona o amenity que no existe', 'Datos inválidos', [
  { field: 'moneda', message: 'La moneda es obligatoria cuando hay un rango de precio' },
]);
const sinAlerta = error('No existe una alerta con ese código', 'No encontramos una alerta con ese código');

const codigo = { name: 'codigo', in: 'path', required: true, description: 'Código de seguimiento', schema: { type: 'string' }, example: CODIGO };
const idPropiedad = { name: 'id', in: 'path', required: true, description: 'Id de la propiedad', schema: { type: 'integer' }, example: 2 };

/**
 * arma los parametros de paginado
 *
 * @param porDefecto cantidad por pagina si no se pide ninguna
 * @returns los parametros en formato openapi
 */
const paginado = (porDefecto: number) => [
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', default: porDefecto, maximum: 50 } },
];

/**
 * arma un campo que puede venir vacio
 *
 * @param type tipo del campo
 * @param extra resto de sus reglas
 * @returns el campo en formato openapi
 */
const nullable = (type: string, extra: object = {}) => ({ type, nullable: true, ...extra });
const propiedadesCriterios = {
  operacion: { type: 'string', enum: ['VENTA', 'ALQUILER'] },
  tipo: nullable('string', { enum: ['CASA', 'DEPARTAMENTO', 'TERRENO', 'COMERCIAL', null] }),
  moneda: nullable('string', { enum: ['ARS', 'USD', null], description: 'Obligatoria si hay precio mínimo o máximo' }),
  precioMin: nullable('number', { exclusiveMinimum: true, minimum: 0 }),
  precioMax: nullable('number', { exclusiveMinimum: true, minimum: 0 }),
  zonas: { type: 'array', maxItems: 5, items: { type: 'string' }, description: 'Nombres de GET /zonas' },
  ambientesMin: nullable('integer', { minimum: 1 }),
  amenities: { type: 'array', items: { type: 'integer' }, description: 'Ids de GET /tags. La propiedad tiene que tener todas' },
};

const vistaAlerta = {
  codigoSeguimiento: { type: 'string' },
  nombre: { type: 'string' },
  telefono: { type: 'string', description: 'Solo los últimos 4 dígitos' },
  estado: { type: 'string', enum: ['ACTIVA', 'PAUSADA', 'VENCIDA'] },
  criterios: {
    type: 'object',
    properties: { ...propiedadesCriterios, amenities: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, tag: { type: 'string' } } } } },
  },
  ultimaVisita: { type: 'string', format: 'date-time', description: 'Visita anterior a la actual' },
  createdAt: { type: 'string', format: 'date-time' },
};

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Retama - Alertas de búsqueda e historial de precios',
    version: '1.0.0',
    description: 'El resto de los endpoints está en docs/api-documentation.md. Las alertas no piden sesión: alcanza con el código de seguimiento.',
  },
  servers: [{ url: '/api' }],
  tags: [{ name: 'Alertas' }, { name: 'Propiedades' }, { name: 'Vendedor' }],
  paths: {
    '/alertas/previsualizar': {
      post: {
        tags: ['Alertas'],
        summary: 'Contar cuántas propiedades publicadas coinciden hoy con unos criterios',
        requestBody: body('Criterios', criterios),
        responses: {
          200: json('Cantidad de propiedades', { coincidencias: 7 }, { type: 'object', properties: { coincidencias: { type: 'integer' } } }),
          400: invalido,
        },
      },
    },
    '/alertas': {
      post: {
        tags: ['Alertas'],
        summary: 'Guardar una búsqueda',
        requestBody: body('NuevaAlerta', { nombre: 'Lucía', telefono: '2254-11-4321', ...criterios }),
        responses: {
          201: json('Alerta creada, con su código de seguimiento', alerta, 'Alerta'),
          400: invalido,
          409: error('El teléfono ya tiene 5 alertas', 'Ese teléfono ya tiene 5 búsquedas guardadas. Eliminá alguna para guardar una nueva.'),
        },
      },
    },
    '/alertas/{codigo}': {
      get: {
        tags: ['Alertas'],
        summary: 'Ver una alerta con sus novedades y registrar la visita',
        parameters: [codigo, { name: 'tipo', in: 'query', schema: { type: 'string', enum: ['NUEVA_PUBLICACION', 'BAJA_DE_PRECIO'] } }, ...paginado(10)],
        responses: {
          200: json('Alerta con novedades', {
            ...alerta,
            sinVer: { total: 1, publicaciones: 0, bajas: 1 },
            novedades: { data: [novedad], total: 1, page: 1, limit: 10, totalPages: 1 },
          }, 'AlertaConNovedades'),
          400: error('El tipo de novedad no existe', 'El tipo debe ser uno de: NUEVA_PUBLICACION, BAJA_DE_PRECIO'),
          404: sinAlerta,
        },
      },
      put: {
        tags: ['Alertas'],
        summary: 'Reemplazar los criterios. No genera novedades hacia atrás',
        parameters: [codigo],
        requestBody: body('Criterios', criterios),
        responses: { 200: json('Alerta actualizada', alerta, 'Alerta'), 400: invalido, 404: sinAlerta },
      },
      delete: {
        tags: ['Alertas'],
        summary: 'Eliminar la alerta y sus novedades',
        parameters: [codigo],
        responses: { 204: { description: 'Eliminada' }, 404: sinAlerta },
      },
    },
    '/alertas/{codigo}/estado': {
      patch: {
        tags: ['Alertas'],
        summary: 'Pausar o reactivar',
        parameters: [codigo],
        requestBody: body('CambioEstado', { nuevoEstado: 'PAUSADA' }),
        responses: {
          200: json('Alerta actualizada', { ...alerta, estado: 'PAUSADA' }, 'Alerta'),
          400: error('El estado no existe', 'Datos inválidos', [{ field: 'nuevoEstado', message: 'El estado debe ser uno de: ACTIVA, PAUSADA' }]),
          404: sinAlerta,
          409: error('Transición inválida', 'Una alerta VENCIDA no puede pasar a PAUSADA'),
        },
      },
    },
    '/alertas/{codigo}/novedades/ver-todas': {
      patch: {
        tags: ['Alertas'],
        summary: 'Marcar todas las novedades como vistas',
        parameters: [codigo],
        responses: { 200: json('Cantidad sin ver que queda', { sinVer: 0 }, 'SinVer'), 404: sinAlerta },
      },
    },
    '/alertas/{codigo}/novedades/{id}/ver': {
      patch: {
        tags: ['Alertas'],
        summary: 'Marcar una novedad como vista',
        parameters: [codigo, { name: 'id', in: 'path', required: true, description: 'Id de la novedad', schema: { type: 'integer' }, example: 12 }],
        responses: {
          200: json('Cantidad sin ver que queda', { sinVer: 3 }, 'SinVer'),
          404: error('No existe la alerta, o la novedad no es de esa alerta', 'Novedad no encontrada'),
        },
      },
    },
    '/zonas': {
      get: {
        tags: ['Propiedades'],
        summary: 'Zonas que se pueden elegir en una alerta',
        responses: { 200: json('Nombres de las zonas', ['Cariló', 'Centro', 'Ostende'], { type: 'array', items: { type: 'string' } }) },
      },
    },
    '/properties/{id}/historial-precios': {
      get: {
        tags: ['Propiedades'],
        summary: 'Historial de precios de una propiedad publicada, del cambio más reciente al más viejo',
        parameters: [idPropiedad],
        responses: {
          200: json('Cambios de precio (vacío si nunca cambió)', [cambioPrecio], { type: 'array', items: { $ref: '#/components/schemas/CambioPrecio' } }),
          404: error('No existe o no está publicada', 'Propiedad no encontrada'),
        },
      },
    },
    '/properties': {
      get: {
        tags: ['Propiedades'],
        summary: 'Listado público. Cada propiedad trae bajoDePrecio',
        parameters: paginado(12),
        responses: {
          200: json('Propiedades publicadas (ejemplo recortado)', { data: [{ id: 2, titulo: 'Casa con pileta en Ostende', precio: 126000, bajoDePrecio: true }], total: 1, page: 1, limit: 12, totalPages: 1 }, { type: 'object' }),
        },
      },
    },
    '/vendedor/propiedades': {
      get: {
        tags: ['Vendedor'],
        summary: 'Propiedades del vendedor. Las publicadas traen alertasCoincidentes, solo la cantidad',
        security: [{ token: [] }],
        parameters: [{ name: 'estado', in: 'query', schema: { type: 'string' } }, ...paginado(12)],
        responses: {
          200: json('Propiedades (ejemplo recortado)', { data: [{ id: 2, titulo: 'Casa con pileta en Ostende', estado: 'PUBLICADA', alertasCoincidentes: 4 }], total: 1, page: 1, limit: 12, totalPages: 1 }, { type: 'object' }),
          401: error('Falta el token o no es válido', 'Token inválido o expirado'),
        },
      },
    },
    '/vendedor/propiedades/{id}': {
      put: {
        tags: ['Vendedor'],
        summary: 'Editar una propiedad. Un precio distinto queda en el historial y una baja avisa a las alertas',
        security: [{ token: [] }],
        parameters: [idPropiedad],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { precio: { type: 'number' }, moneda: { type: 'string', enum: ['ARS', 'USD'] } } }, example: { precio: 126000 } } } },
        responses: {
          200: json('Propiedad actualizada (ejemplo recortado)', { success: true, message: 'Propiedad actualizada exitosamente', propiedad: { id: 2, precio: 126000 } }, { type: 'object' }),
          400: error('Datos inválidos', 'Datos inválidos', [{ field: 'precio', message: 'El precio debe ser mayor a 0' }]),
          401: error('Falta el token o no es válido', 'Token inválido o expirado'),
          404: error('No existe o es de otro vendedor', 'Propiedad no encontrada'),
          409: error('Cerrada o con visitas confirmadas', 'No se puede editar la propiedad porque tiene visitas confirmadas pendientes'),
        },
      },
    },
  },
  components: {
    securitySchemes: { token: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Criterios: { type: 'object', required: ['operacion'], description: 'La operación y al menos un criterio más', properties: propiedadesCriterios },
      NuevaAlerta: {
        type: 'object',
        required: ['nombre', 'telefono', 'operacion'],
        properties: { nombre: { type: 'string', maxLength: 100 }, telefono: { type: 'string', description: 'Entre 6 y 20 dígitos' }, ...propiedadesCriterios },
      },
      CambioEstado: { type: 'object', required: ['nuevoEstado'], properties: { nuevoEstado: { type: 'string', enum: ['ACTIVA', 'PAUSADA'] } } },
      SinVer: { type: 'object', properties: { sinVer: { type: 'integer' } } },
      Alerta: { type: 'object', properties: vistaAlerta },
      AlertaConNovedades: {
        type: 'object',
        properties: {
          ...vistaAlerta,
          sinVer: { type: 'object', properties: { total: { type: 'integer' }, publicaciones: { type: 'integer' }, bajas: { type: 'integer' } } },
          novedades: {
            type: 'object',
            properties: {
              data: { type: 'array', items: { $ref: '#/components/schemas/Novedad' } },
              total: { type: 'integer' }, page: { type: 'integer' }, limit: { type: 'integer' }, totalPages: { type: 'integer' },
            },
          },
        },
      },
      Novedad: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          tipo: { type: 'string', enum: ['NUEVA_PUBLICACION', 'BAJA_DE_PRECIO'] },
          vista: { type: 'boolean' },
          disponible: { type: 'boolean', description: 'false si la propiedad ya no está publicada' },
          fecha: { type: 'string', format: 'date-time' },
          propiedad: { type: 'object' },
          cambioPrecio: { allOf: [{ $ref: '#/components/schemas/CambioPrecio' }], nullable: true },
        },
      },
      CambioPrecio: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, precioAnterior: { type: 'number' }, precioNuevo: { type: 'number' },
          monedaAnterior: { type: 'string' }, moneda: { type: 'string' }, fecha: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          details: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } },
        },
      },
    },
  },
};
