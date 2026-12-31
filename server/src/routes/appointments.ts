import { Router } from 'express';
import {
  createAppointment,
  deleteAppointment,
  getAppointments,
  updateAppointment,
} from '../controllers/appointments';
import { validateBody, validateParams } from '../middleware/validateSchema';
import {
  appointmentIdParamsSchema,
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../validators/appointments.schema';

export const appointmentsRouter = Router();

appointmentsRouter.get('/', getAppointments);
appointmentsRouter.post(
  '/',
  validateBody(createAppointmentSchema),
  createAppointment,
);
appointmentsRouter.patch(
  '/:id',
  validateParams(appointmentIdParamsSchema),
  validateBody(updateAppointmentSchema),
  updateAppointment,
);
appointmentsRouter.delete(
  '/:id',
  validateParams(appointmentIdParamsSchema),
  deleteAppointment,
);
