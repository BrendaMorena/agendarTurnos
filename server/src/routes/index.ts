import { Router } from 'express';
import { appointmentsRouter } from './appointments';
import { scheduleRouter } from './schedule';

export const router = Router();

router.use('/appointments', appointmentsRouter);
router.use('/schedule', scheduleRouter);
