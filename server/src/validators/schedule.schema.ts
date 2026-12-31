import { z } from 'zod';

const TIME_PATTERN = /^([01]\d|2[0-4]):(00|30)$/;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const optionalTimeSchema = z
  .union([
    z.null(),
    z.literal(''),
    z.string().regex(
      TIME_PATTERN,
      'El horario debe tener formato HH:MM en intervalos de 30 minutos',
    ),
  ])
  .optional();

const dayScheduleSchema = z
  .object({
    dayOfWeek: z
      .number({ error: 'dayOfWeek debe ser un número entero entre 0 y 6' })
      .int('dayOfWeek debe ser un número entero entre 0 y 6')
      .min(0, 'dayOfWeek debe estar entre 0 y 6')
      .max(6, 'dayOfWeek debe estar entre 0 y 6'),
    enabled: z.boolean({ error: 'enabled debe ser booleano' }),
    morningStart: optionalTimeSchema,
    morningEnd: optionalTimeSchema,
    afternoonStart: optionalTimeSchema,
    afternoonEnd: optionalTimeSchema,
  })
  .strict();

export const weeklyScheduleSchema = z
  .array(dayScheduleSchema, {
    error: 'La agenda debe ser una lista de 7 días',
  })
  .length(7, 'La agenda debe incluir exactamente los 7 días de la semana (0 a 6)');

export const availableSlotsQuerySchema = z.object({
  date: z
    .string({ error: 'date es obligatorio con formato YYYY-MM-DD' })
    .trim()
    .regex(DATE_ONLY_PATTERN, 'date debe tener formato YYYY-MM-DD'),
  excludeAppointmentId: z.string().trim().min(1).optional(),
});
