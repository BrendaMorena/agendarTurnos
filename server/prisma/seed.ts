import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
  for (const appointment of INITIAL_APPOINTMENTS) {
    await prisma.appointment.upsert({
      where: { id: appointment.id },
      update: {},
      create: appointment,
    });
  }
  console.log(`Seed completado: ${INITIAL_APPOINTMENTS.length} turnos iniciales.`);
}

main()
  .catch((error: unknown) => {
    console.error('Error ejecutando seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
