import { Router } from 'express';
import {
  getAvailableSlots,
  getSchedule,
  updateSchedule,
} from '../controllers/schedule';
import { validateBody, validateQuery } from '../middleware/validateSchema';
import {
  availableSlotsQuerySchema,
  weeklyScheduleSchema,
} from '../validators/schedule.schema';

export const scheduleRouter = Router();

scheduleRouter.get('/', getSchedule);
scheduleRouter.put('/', validateBody(weeklyScheduleSchema), updateSchedule);
scheduleRouter.get(
  '/slots',
  validateQuery(availableSlotsQuerySchema),
  getAvailableSlots,
);
