import { Appointment as PrismaAppointment, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';
import { Appointment, AppointmentStatus } from '../types/appointment';

export interface AppointmentsRepository {
  findAll: () => Promise<Appointment[]>;
  findById: (id: string) => Promise<Appointment | null>;
  create: (appointment: Appointment) => Promise<Appointment>;
  update: (id: string, appointment: Appointment) => Promise<Appointment>;
  remove: (id: string) => Promise<void>;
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

  const findById = async (id: string): Promise<Appointment | null> => {
    const record = await client.appointment.findUnique({ where: { id } });
    return record ? toDomainAppointment(record) : null;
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

  const update = async (
    id: string,
    appointment: Appointment,
  ): Promise<Appointment> => {
    const updated = await client.appointment.update({
      where: { id },
      data: {
        patientName: appointment.patientName,
        doctorName: appointment.doctorName,
        date: appointment.date,
        status: appointment.status,
        reason: appointment.reason ?? null,
        notes: appointment.notes ?? null,
      },
    });
    return toDomainAppointment(updated);
  };

  const remove = async (id: string): Promise<void> => {
    await client.appointment.delete({ where: { id } });
  };

  return {
    findAll,
    findById,
    create,
    update,
    remove,
  };
}

export function createInMemoryAppointmentsRepository(
  initialAppointments: readonly Appointment[] = [],
): AppointmentsRepository {
  const appointments: Appointment[] = initialAppointments.map((appointment) => ({
    ...appointment,
  }));

  const findAll = async (): Promise<Appointment[]> => {
    return appointments.map((appointment) => ({ ...appointment }));
  };

  const findById = async (id: string): Promise<Appointment | null> => {
    const found = appointments.find((appointment) => appointment.id === id);
    return found ? { ...found } : null;
  };

  const create = async (appointment: Appointment): Promise<Appointment> => {
    const record: Appointment = { ...appointment };
    appointments.push(record);
    return { ...record };
  };

  const update = async (
    id: string,
    appointment: Appointment,
  ): Promise<Appointment> => {
    const index = appointments.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`Turno no encontrado: ${id}`);
    }
    const record: Appointment = { ...appointment, id };
    appointments[index] = record;
    return { ...record };
  };

  const remove = async (id: string): Promise<void> => {
    const index = appointments.findIndex((item) => item.id === id);
    if (index !== -1) {
      appointments.splice(index, 1);
    }
  };

  return {
    findAll,
    findById,
    create,
    update,
    remove,
  };
}

export const appointmentsRepository = createPrismaAppointmentsRepository();
