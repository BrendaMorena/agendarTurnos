import {
  appointmentsRepository,
  AppointmentsRepository,
  createInMemoryAppointmentsRepository,
} from '../models/appointments';
import { createInMemoryScheduleRepository } from '../models/schedule';
import {
  createScheduleService,
  scheduleService,
  ScheduleService,
  ScheduleValidationError,
} from './schedule';
import { Appointment, AppointmentStatus } from '../types/appointment';

export interface CreateAppointmentInput {
  patientName: unknown;
  date: unknown;
  reason?: unknown;
  notes?: unknown;
}

export interface UpdateAppointmentInput {
  patientName?: unknown;
  date?: unknown;
  status?: unknown;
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

export class AppointmentNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppointmentNotFoundError';
  }
}

export const DEFAULT_DOCTOR_NAME = 'Dr. Único';
export const APPOINTMENT_DURATION_MINUTES = 30;
const APPOINTMENT_DURATION_MS = APPOINTMENT_DURATION_MINUTES * 60 * 1000;
const VALID_STATUSES: readonly AppointmentStatus[] = [
  'pending',
  'confirmed',
  'cancelled',
];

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

const parseValidIsoDate = (
  value: unknown,
  emptyErrorMessage: string,
): { iso: string; timestamp: number } => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppointmentValidationError(emptyErrorMessage);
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

const parseValidStatus = (value: unknown): AppointmentStatus => {
  if (typeof value !== 'string') {
    throw new AppointmentValidationError(
      'status debe ser pending, confirmed o cancelled',
    );
  }
  const matched = VALID_STATUSES.find((status) => status === value);
  if (!matched) {
    throw new AppointmentValidationError(
      'status debe ser pending, confirmed o cancelled',
    );
  }
  return matched;
};

export function createAppointmentsService(
  repository: AppointmentsRepository = createInMemoryAppointmentsRepository(),
  schedule: ScheduleService = createScheduleService(
    createInMemoryScheduleRepository(),
    repository,
  ),
) {
  let lastGeneratedId = 0;

  const validateScheduleSlot = async (timestamp: number): Promise<void> => {
    try {
      await schedule.assertWithinSchedule(timestamp);
    } catch (error: unknown) {
      if (error instanceof ScheduleValidationError) {
        throw new AppointmentValidationError(error.message);
      }
      throw error;
    }
  };

  const ensureNoOverlap = async (
    targetTimestamp: number,
    excludeId?: string,
  ): Promise<void> => {
    const existingAppointments = await repository.findAll();
    const hasOverlap = existingAppointments.some((existing) => {
      if (existing.id === excludeId || existing.status === 'cancelled') {
        return false;
      }
      const existingTimestamp = Date.parse(existing.date);
      return Math.abs(targetTimestamp - existingTimestamp) < APPOINTMENT_DURATION_MS;
    });

    if (hasOverlap) {
      throw new AppointmentConflictError(
        `Ya existe un turno activo dentro de los ${APPOINTMENT_DURATION_MINUTES} minutos de ese horario`,
      );
    }
  };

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

    const parsedDate = parseValidIsoDate(
      date,
      'patientName y date son obligatorios',
    );
    const reason = parseOptionalText(input.reason, 'reason');
    const notes = parseOptionalText(input.notes, 'notes');

    await validateScheduleSlot(parsedDate.timestamp);
    await ensureNoOverlap(parsedDate.timestamp);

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

  const updateAppointment = async (
    id: string,
    input: UpdateAppointmentInput,
  ): Promise<Appointment> => {
    const existing = await repository.findById(id);
    if (!existing) {
      throw new AppointmentNotFoundError('Turno no encontrado');
    }

    let nextPatientName = existing.patientName;
    if (input.patientName !== undefined) {
      if (typeof input.patientName !== 'string' || !input.patientName.trim()) {
        throw new AppointmentValidationError('patientName no puede estar vacío');
      }
      nextPatientName = input.patientName.trim();
    }

    let nextDateIso = existing.date;
    let nextTimestamp = Date.parse(existing.date);
    let dateChanged = false;
    if (input.date !== undefined) {
      const parsedDate = parseValidIsoDate(
        input.date,
        'date debe tener un formato de fecha válido',
      );
      nextDateIso = parsedDate.iso;
      nextTimestamp = parsedDate.timestamp;
      dateChanged = nextDateIso !== existing.date;
    }

    const nextStatus =
      input.status !== undefined
        ? parseValidStatus(input.status)
        : existing.status;

    const nextReason =
      input.reason !== undefined
        ? parseOptionalText(input.reason, 'reason')
        : existing.reason;

    const nextNotes =
      input.notes !== undefined
        ? parseOptionalText(input.notes, 'notes')
        : existing.notes;

    const reactivatingCancelled =
      existing.status === 'cancelled' && nextStatus !== 'cancelled';

    if (nextStatus !== 'cancelled' && (dateChanged || reactivatingCancelled)) {
      await validateScheduleSlot(nextTimestamp);
    }

    if (nextStatus !== 'cancelled') {
      await ensureNoOverlap(nextTimestamp, existing.id);
    }

    const updatedAppointment: Appointment = {
      id: existing.id,
      patientName: nextPatientName,
      doctorName: existing.doctorName,
      date: nextDateIso,
      status: nextStatus,
      ...(nextReason !== undefined ? { reason: nextReason } : {}),
      ...(nextNotes !== undefined ? { notes: nextNotes } : {}),
      createdAt: existing.createdAt,
    };

    return repository.update(existing.id, updatedAppointment);
  };

  const deleteAppointment = async (id: string): Promise<void> => {
    const existing = await repository.findById(id);
    if (!existing) {
      throw new AppointmentNotFoundError('Turno no encontrado');
    }
    await repository.remove(existing.id);
  };

  return {
    listAppointments,
    createAppointment,
    updateAppointment,
    deleteAppointment,
  };
}

export const appointmentsService = createAppointmentsService(
  appointmentsRepository,
  scheduleService,
);
