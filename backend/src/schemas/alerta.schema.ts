/**
 * validaciones de las alertas de busqueda y definicion de su maquina de estados
 */

import { z } from 'zod';
import { TIPOS_PROPIEDAD } from '../utils/property-type.utils';
import { enteroPositivoOpcional, tiposMoneda, tiposOperacion } from './property.schema';

export const MAX_ZONAS = 5;

// cambios de estado que puede pedir el interesado
// el paso de activa a vencida lo hace el sistema
export const ALERTA_TRANSITIONS: Record<string, string[]> = {
  ACTIVA: ['PAUSADA'],
  PAUSADA: ['ACTIVA'],
  VENCIDA: ['ACTIVA'],
};

/**
 * arma la validacion de un limite de precio que puede no venir
 *
 * @param nombre nombre del campo para los mensajes de error
 * @returns el schema de zod para ese campo
 */
const precioOpcional = (nombre: string) =>
  z.number({ error: `${nombre} debe ser un número` }).positive(`${nombre} debe ser mayor a 0`).nullish();

const camposCriterios = {
  operacion: z.enum(tiposOperacion, { error: `La operación es obligatoria y debe ser una de: ${tiposOperacion.join(', ')}` }),
  tipo: z.enum(TIPOS_PROPIEDAD, { error: `El tipo de propiedad debe ser uno de: ${TIPOS_PROPIEDAD.join(', ')}` }).nullish(),
  moneda: z.enum(tiposMoneda, { error: `La moneda debe ser una de: ${tiposMoneda.join(', ')}` }).nullish(),
  precioMin: precioOpcional('El precio mínimo'),
  precioMax: precioOpcional('El precio máximo'),
  zonas: z.array(z.string().trim().min(1, 'La zona no puede estar vacía')).max(MAX_ZONAS, `Se pueden elegir hasta ${MAX_ZONAS} zonas`).default([]),
  ambientesMin: enteroPositivoOpcional('Los ambientes'),
  amenities: z.array(z.number().int().positive()).default([]),
};

/**
 * aplica las reglas que miran mas de un criterio a la vez
 *
 * @param data criterios ya validados campo por campo
 * @param ctx contexto de zod donde se agregan los errores
 * @returns nada
 */
const reglasCriterios = (data: z.infer<z.ZodObject<typeof camposCriterios>>, ctx: z.RefinementCtx): void => {
  const hayPrecio = data.precioMin != null || data.precioMax != null;
  const hayOtroCriterio = hayPrecio || data.tipo || data.moneda || data.ambientesMin || data.zonas.length > 0 || data.amenities.length > 0;

  if (!hayOtroCriterio) {
    ctx.addIssue({ code: 'custom', path: [], message: 'Elegí al menos un criterio además de la operación' });
  }
  if (hayPrecio && !data.moneda) {
    ctx.addIssue({ code: 'custom', path: ['moneda'], message: 'La moneda es obligatoria cuando hay un rango de precio' });
  }
  if (data.precioMin != null && data.precioMax != null && data.precioMin > data.precioMax) {
    ctx.addIssue({ code: 'custom', path: ['precioMax'], message: 'El precio máximo no puede ser menor al mínimo' });
  }
};

// criterios solos para previsualizar y para editar una alerta
export const criteriosSchema = z.object(camposCriterios).strict().superRefine(reglasCriterios);

// alta de una alerta con los datos del interesado y los criterios
export const createAlertaSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'El nombre no puede exceder los 100 caracteres'),
  // se guardan solo los digitos para poder contar las alertas de un mismo telefono
  telefono: z.string().transform((value) => value.replace(/\D/g, '')).pipe(
    z.string().min(6, 'El teléfono es obligatorio (mínimo 6 dígitos)').max(20, 'El teléfono no puede exceder los 20 dígitos')
  ),
  ...camposCriterios,
}).strict().superRefine(reglasCriterios);

// cambio de estado que pide el interesado para pausar o reactivar
export const changeAlertaStatusSchema = z.object({
  nuevoEstado: z.string().trim().toUpperCase().pipe(
    z.enum(['ACTIVA', 'PAUSADA'], { error: 'El estado debe ser uno de: ACTIVA, PAUSADA' })
  ),
}).strict();

export type CriteriosDTO = z.infer<typeof criteriosSchema>;
export type CreateAlertaDTO = z.infer<typeof createAlertaSchema>;
