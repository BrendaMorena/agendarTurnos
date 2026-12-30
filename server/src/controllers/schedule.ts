import { NextFunction, Request, Response } from 'express';
import { scheduleService } from '../services/schedule';

const getSingleQueryParam = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value;
  }
  return undefined;
};

export const getSchedule = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const schedule = await scheduleService.getSchedule();
    res.json(schedule);
  } catch (error: unknown) {
    next(error);
  }
};

export const updateSchedule = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const updated = await scheduleService.updateSchedule(req.body);
    res.json(updated);
  } catch (error: unknown) {
    next(error);
  }
};

export const getAvailableSlots = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const dateParam = getSingleQueryParam(req.query.date);
  const excludeAppointmentId = getSingleQueryParam(
    req.query.excludeAppointmentId,
  );

  try {
    const result = await scheduleService.getAvailableSlots(
      dateParam,
      excludeAppointmentId,
    );
    res.json(result);
  } catch (error: unknown) {
    next(error);
  }
};
