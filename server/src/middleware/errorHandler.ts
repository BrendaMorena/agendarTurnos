import { NextFunction, Request, Response } from 'express';
import {
  AppointmentConflictError,
  AppointmentNotFoundError,
  AppointmentValidationError,
} from '../services/appointments';
import { ScheduleValidationError } from '../services/schedule';
import { SchemaValidationError } from './validateSchema';

const PRISMA_ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  P2002: { status: 409, message: 'Ya existe un registro con esos datos únicos' },
  P2003: { status: 409, message: 'La operación afecta registros relacionados' },
  P2025: { status: 404, message: 'Registro no encontrado' },
  P2034: { status: 409, message: 'Hubo otro cambio simultáneo. Reintentar.' },
};

const getPrismaErrorCode = (error: unknown): string | null => {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') {
      return code;
    }
  }
  return null;
};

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
  next: NextFunction,
): void => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof SchemaValidationError) {
    res.status(400).json({
      error: error.message,
      details: error.details,
    });
    return;
  }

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

  const prismaCode = getPrismaErrorCode(error);
  if (prismaCode && PRISMA_ERROR_MESSAGES[prismaCode]) {
    const mapped = PRISMA_ERROR_MESSAGES[prismaCode];
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
};
