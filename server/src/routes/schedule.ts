import { Router } from 'express';
import {
  getAvailableSlots,
  getSchedule,
  updateSchedule,
} from '../controllers/schedule';

export const scheduleRouter = Router();

scheduleRouter.get('/', getSchedule);
scheduleRouter.put('/', updateSchedule);
scheduleRouter.get('/slots', getAvailableSlots);
