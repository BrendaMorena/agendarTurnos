import { z } from 'zod';

const validIsoDateSchema = z
  .string({ error: 'date debe ser texto con fecha válida' })
  .trim()
  .min(1, 'date es obligatorio')
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'date debe tener un formato de fecha válido',
  });

export const appointmentIdParamsSchema = z.object({
  id: z.string({ error: 'El id del turno es obligatorio' }).trim().min(1, 'El id del turno es obligatorio'),
});

export const createAppointmentSchema = z
  .object({
    patientName: z
      .string({ error: 'patientName es obligatorio' })
      .trim()
      .min(1, 'patientName no puede estar vacío')
      .max(120, 'patientName no puede superar los 120 caracteres'),
    date: validIsoDateSchema,
    reason: z
      .string({ error: 'reason debe ser texto' })
      .trim()
      .max(250, 'reason no puede superar los 250 caracteres')
      .nullable()
      .optional(),
    notes: z
      .string({ error: 'notes debe ser texto' })
      .trim()
      .max(1000, 'notes no puede superar los 1000 caracteres')
      .nullable()
      .optional(),
  })
  .strict();

export const updateAppointmentSchema = z
  .object({
    patientName: z
      .string({ error: 'patientName debe ser texto' })
      .trim()
      .min(1, 'patientName no puede estar vacío')
      .max(120, 'patientName no puede superar los 120 caracteres')
      .optional(),
    date: validIsoDateSchema.optional(),
    status: z
      .enum(['pending', 'confirmed', 'cancelled'], {
        error: 'status debe ser pending, confirmed o cancelled',
      })
      .optional(),
    reason: z
      .string({ error: 'reason debe ser texto' })
      .trim()
      .max(250, 'reason no puede superar los 250 caracteres')
      .nullable()
      .optional(),
    notes: z
      .string({ error: 'notes debe ser texto' })
      .trim()
      .max(1000, 'notes no puede superar los 1000 caracteres')
      .nullable()
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });
