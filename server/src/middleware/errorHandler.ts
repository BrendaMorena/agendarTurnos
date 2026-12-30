import { NextFunction, Request, Response } from 'express';
import {
  AppointmentConflictError,
  AppointmentNotFoundError,
  AppointmentValidationError,
} from '../services/appointments';
import { ScheduleValidationError } from '../services/schedule';

const isMalformedJsonError = (error: unknown): boolean => {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    (error as { status?: unknown }).status === 400
  );
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (
    error instanceof AppointmentValidationError ||
    error instanceof ScheduleValidationError
  ) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (error instanceof AppointmentNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }

  if (error instanceof AppointmentConflictError) {
    res.status(409).json({ error: error.message });
    return;
  }

  if (isMalformedJsonError(error)) {
    res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
};
