import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_SCHEDULE = [
  { dayOfWeek: 0, enabled: false, morningStart: null, morningEnd: null, afternoonStart: null, afternoonEnd: null },
  { dayOfWeek: 1, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 2, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 3, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 4, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 5, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 6, enabled: false, morningStart: null, morningEnd: null, afternoonStart: null, afternoonEnd: null },
];

const INITIAL_APPOINTMENTS = [
  {
    id: '1',
    patientName: 'Carlos Gómez',
    doctorName: 'Dr. Único',
    date: '2026-04-15T09:00:00.000Z',
    status: 'confirmed',
    reason: 'Control general',
    notes: null,
    createdAt: '2026-04-01T12:00:00.000Z',
  },
  {
    id: '2',
    patientName: 'Ana Rodríguez',
    doctorName: 'Dr. Único',
    date: '2026-04-15T10:30:00.000Z',
    status: 'pending',
    reason: 'Resultados de análisis',
    notes: null,
    createdAt: '2026-04-02T14:30:00.000Z',
  },
  {
    id: '3',
    patientName: 'Luis Fernández',
    doctorName: 'Dr. Único',
    date: '2026-04-16T11:00:00.000Z',
    status: 'cancelled',
    reason: null,
    notes: 'Cancelado por el paciente',
    createdAt: '2026-04-03T09:15:00.000Z',
  },
];

async function main() {
  for (const day of DEFAULT_SCHEDULE) {
    await prisma.doctorDaySchedule.upsert({
      where: { dayOfWeek: day.dayOfWeek },
      update: {},
      create: day,
    });
  }

  for (const appointment of INITIAL_APPOINTMENTS) {
    await prisma.appointment.upsert({
      where: { id: appointment.id },
      update: {},
      create: appointment,
    });
  }

  console.log('Seed completado: agenda semanal por defecto y turnos iniciales.');
}

main()
  .catch((error: unknown) => {
    console.error('Error ejecutando seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
