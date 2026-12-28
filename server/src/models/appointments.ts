import { Appointment as PrismaAppointment, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';
import { Appointment, AppointmentStatus } from '../types/appointment';

export interface AppointmentsRepository {
  findAll: () => Promise<Appointment[]>;
  create: (appointment: Appointment) => Promise<Appointment>;
}

const VALID_STATUSES: readonly AppointmentStatus[] = [
  'pending',
  'confirmed',
  'cancelled',
];

const parseAppointmentStatus = (value: string): AppointmentStatus => {
  const matched = VALID_STATUSES.find((status) => status === value);
  if (!matched) {
    throw new Error(`Estado de turno inválido en base de datos: ${value}`);
  }
  return matched;
};

const toDomainAppointment = (record: PrismaAppointment): Appointment => ({
  id: record.id,
  patientName: record.patientName,
  doctorName: record.doctorName,
  date: record.date,
  status: parseAppointmentStatus(record.status),
  ...(record.reason !== null ? { reason: record.reason } : {}),
  ...(record.notes !== null ? { notes: record.notes } : {}),
  createdAt: record.createdAt,
});

export function createPrismaAppointmentsRepository(
  client: PrismaClient = prisma,
): AppointmentsRepository {
  const findAll = async (): Promise<Appointment[]> => {
    const records = await client.appointment.findMany({
      orderBy: { date: 'asc' },
    });
    return records.map(toDomainAppointment);
  };

  const create = async (appointment: Appointment): Promise<Appointment> => {
    const created = await client.appointment.create({
      data: {
        id: appointment.id,
        patientName: appointment.patientName,
        doctorName: appointment.doctorName,
        date: appointment.date,
        status: appointment.status,
        reason: appointment.reason ?? null,
        notes: appointment.notes ?? null,
        createdAt: appointment.createdAt,
      },
    });
    return toDomainAppointment(created);
  };

  return {
    findAll,
    create,
  };
}

const INITIAL_MEMORY_APPOINTMENTS: readonly Appointment[] = [
  {
    id: '1',
    patientName: 'Carlos Gómez',
    doctorName: 'Dr. Único',
    date: '2026-04-15T09:00:00.000Z',
    status: 'confirmed',
    reason: 'Control general',
    createdAt: '2026-04-01T12:00:00.000Z',
  },
  {
    id: '2',
    patientName: 'Ana Rodríguez',
    doctorName: 'Dr. Único',
    date: '2026-04-15T10:30:00.000Z',
    status: 'pending',
    reason: 'Resultados de análisis',
    createdAt: '2026-04-02T14:30:00.000Z',
  },
  {
    id: '3',
    patientName: 'Luis Fernández',
    doctorName: 'Dr. Único',
    date: '2026-04-16T11:00:00.000Z',
    status: 'cancelled',
    notes: 'Cancelado por el paciente',
    createdAt: '2026-04-03T09:15:00.000Z',
  },
];

export function createInMemoryAppointmentsRepository(
  initialAppointments: readonly Appointment[] = INITIAL_MEMORY_APPOINTMENTS,
): AppointmentsRepository {
  const appointments: Appointment[] = initialAppointments.map((appointment) => ({
    ...appointment,
  }));

  const findAll = async (): Promise<Appointment[]> => {
    return appointments.map((appointment) => ({ ...appointment }));
  };

  const create = async (appointment: Appointment): Promise<Appointment> => {
    const record: Appointment = { ...appointment };
    appointments.push(record);
    return { ...record };
  };

  return {
    findAll,
    create,
  };
}

export const appointmentsRepository = createPrismaAppointmentsRepository();
