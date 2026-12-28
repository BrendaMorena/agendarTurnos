import {
  appointmentsRepository,
  AppointmentsRepository,
  createInMemoryAppointmentsRepository,
} from '../models/appointments';
import { Appointment } from '../types/appointment';

export interface CreateAppointmentInput {
  patientName: unknown;
  date: unknown;
  reason?: unknown;
  notes?: unknown;
}

export class AppointmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppointmentValidationError';
  }
}

export class AppointmentConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppointmentConflictError';
  }
}

export const DEFAULT_DOCTOR_NAME = 'Dr. Único';
export const APPOINTMENT_DURATION_MINUTES = 30;
const APPOINTMENT_DURATION_MS = APPOINTMENT_DURATION_MINUTES * 60 * 1000;

const parseOptionalText = (
  value: unknown,
  fieldName: string,
): string | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new AppointmentValidationError(`${fieldName} debe ser texto`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const parseValidIsoDate = (value: unknown): { iso: string; timestamp: number } => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppointmentValidationError('patientName y date son obligatorios');
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    throw new AppointmentValidationError('date debe tener un formato de fecha válido');
  }
  return {
    iso: new Date(timestamp).toISOString(),
    timestamp,
  };
};

export function createAppointmentsService(
  repository: AppointmentsRepository = createInMemoryAppointmentsRepository(),
) {
  let lastGeneratedId = 0;

  const listAppointments = async (): Promise<Appointment[]> => {
    const items = await repository.findAll();
    return items.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  };

  const createAppointment = async (
    input: CreateAppointmentInput,
  ): Promise<Appointment> => {
    const { patientName, date } = input;

    if (typeof patientName !== 'string' || !patientName.trim()) {
      throw new AppointmentValidationError('patientName y date son obligatorios');
    }

    const parsedDate = parseValidIsoDate(date);
    const reason = parseOptionalText(input.reason, 'reason');
    const notes = parseOptionalText(input.notes, 'notes');

    const existingAppointments = await repository.findAll();
    const hasOverlap = existingAppointments.some((existing) => {
      if (existing.status === 'cancelled') {
        return false;
      }
      const existingTimestamp = Date.parse(existing.date);
      return Math.abs(parsedDate.timestamp - existingTimestamp) < APPOINTMENT_DURATION_MS;
    });

    if (hasOverlap) {
      throw new AppointmentConflictError(
        `Ya existe un turno activo dentro de los ${APPOINTMENT_DURATION_MINUTES} minutos de ese horario`,
      );
    }

    lastGeneratedId = Math.max(Date.now(), lastGeneratedId + 1);

    const newAppointment: Appointment = {
      id: String(lastGeneratedId),
      patientName: patientName.trim(),
      doctorName: DEFAULT_DOCTOR_NAME,
      date: parsedDate.iso,
      status: 'confirmed',
      ...(reason !== undefined ? { reason } : {}),
      ...(notes !== undefined ? { notes } : {}),
      createdAt: new Date().toISOString(),
    };

    return repository.create(newAppointment);
  };

  return {
    listAppointments,
    createAppointment,
  };
}

export const appointmentsService = createAppointmentsService(appointmentsRepository);
