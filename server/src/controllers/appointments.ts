import { NextFunction, Request, Response } from 'express';
import {
  AppointmentConflictError,
  appointmentsService,
  AppointmentValidationError,
} from '../services/appointments';

const getRequestBody = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'object' && body !== null) {
    return body as Record<string, unknown>;
  }
  return {};
};

export const getAppointments = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const appointments = await appointmentsService.listAppointments();
    res.json(appointments);
  } catch (error: unknown) {
    next(error);
  }
};

export const createAppointment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const body = getRequestBody(req.body);

  try {
    const newAppointment = await appointmentsService.createAppointment({
      patientName: body.patientName,
      date: body.date,
      reason: body.reason,
      notes: body.notes,
    });
    res.status(201).json(newAppointment);
  } catch (error: unknown) {
    if (error instanceof AppointmentValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (error instanceof AppointmentConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    next(error);
  }
};
