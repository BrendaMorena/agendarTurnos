import { NextFunction, Request, Response } from 'express';
import { appointmentsService } from '../services/appointments';

const getRequestBody = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'object' && body !== null) {
    return body as Record<string, unknown>;
  }
  return {};
};

const getSingleParam = (value: string | string[] | undefined): string => {
  if (typeof value === 'string') {
    return value;
  }
  return '';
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
    next(error);
  }
};

export const updateAppointment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const id = getSingleParam(req.params.id);
  const body = getRequestBody(req.body);

  try {
    const updated = await appointmentsService.updateAppointment(id, {
      patientName: body.patientName,
      date: body.date,
      status: body.status,
      reason: body.reason,
      notes: body.notes,
    });
    res.json(updated);
  } catch (error: unknown) {
    next(error);
  }
};

export const deleteAppointment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const id = getSingleParam(req.params.id);

  try {
    await appointmentsService.deleteAppointment(id);
    res.status(204).send();
  } catch (error: unknown) {
    next(error);
  }
};
