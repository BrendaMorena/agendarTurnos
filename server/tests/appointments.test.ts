import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryAppointmentsRepository } from '../src/models/appointments';
import { createInMemoryScheduleRepository } from '../src/models/schedule';
import {
  AppointmentConflictError,
  AppointmentNotFoundError,
  AppointmentValidationError,
  createAppointmentsService,
} from '../src/services/appointments';
import { createScheduleService } from '../src/services/schedule';

const localIso = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string => new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();

// Viernes 01/05/2026 a las 08:00 hora local (referencia fija para tests deterministas)
const FIXED_NOW = () => new Date(2026, 4, 1, 8, 0, 0, 0).getTime();

const buildService = (
  initialAppointments: Parameters<typeof createInMemoryAppointmentsRepository>[0] = [],
) => {
  const appointmentsRepo = createInMemoryAppointmentsRepository(initialAppointments);
  const scheduleService = createScheduleService(
    createInMemoryScheduleRepository(),
    appointmentsRepo,
    FIXED_NOW,
  );
  return createAppointmentsService(appointmentsRepo, scheduleService);
};

describe('appointmentsService (repositorio, agenda editable y anti-sobreturno de 30 min)', () => {
  it('lista turnos ordenados ascendentemente por fecha y con médico único', async () => {
    const service = buildService([
      {
        id: '2',
        patientName: 'Segundo',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 11, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
      {
        id: '1',
        patientName: 'Primero',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 9, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
    ]);

    const list = await service.listAppointments();

    assert.equal(list.length, 2);
    assert.equal(list[0].id, '1');
    assert.equal(list[1].id, '2');
  });

  it('crea un turno válido dentro de franja horaria con reason, notes, createdAt y médico único', async () => {
    const service = buildService([]);

    const targetIso = localIso(2026, 5, 11, 10, 0);
    const created = await service.createAppointment({
      patientName: '  Lucía Martínez  ',
      date: targetIso,
      reason: 'Control anual',
      notes: 'Traer estudios previos',
    });

    assert.equal(typeof created.id, 'string');
    assert.ok(created.id.length > 0);
    assert.equal(created.patientName, 'Lucía Martínez');
    assert.equal(created.doctorName, 'Dr. Único');
    assert.equal(created.date, targetIso);
    assert.equal(created.status, 'confirmed');
    assert.equal(created.reason, 'Control anual');
    assert.equal(created.notes, 'Traer estudios previos');
    assert.ok(!Number.isNaN(Date.parse(created.createdAt)));
  });

  it('rechaza datos inválidos, fechas pasadas, días sin atención y horarios fuera de franja o intervalo', async () => {
    const service = buildService([]);

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: '   ',
          date: localIso(2026, 5, 11, 10, 0),
        }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Lucía Martínez',
          date: 'fecha-no-valida',
        }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Pasado',
          date: localIso(2026, 4, 20, 10, 0),
        }),
      (error: unknown) =>
        error instanceof AppointmentValidationError &&
        error.message.includes('pasados'),
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Sábado',
          date: localIso(2026, 5, 16, 10, 0),
        }),
      (error: unknown) =>
        error instanceof AppointmentValidationError &&
        error.message.includes('no atiende'),
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Fuera de franja',
          date: localIso(2026, 5, 11, 14, 0),
        }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Borde cierre',
          date: localIso(2026, 5, 11, 13, 0),
        }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'No múltiplo',
          date: localIso(2026, 5, 11, 10, 15),
        }),
      AppointmentValidationError,
    );

    assert.equal((await service.listAppointments()).length, 0);
  });

  it('bloquea sobreturnos en el mismo horario y permite reservar 30 min después o sobre un turno cancelado', async () => {
    const service = buildService([
      {
        id: '10',
        patientName: 'Turno Cancelado',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 10, 0),
        status: 'cancelled',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
    ]);

    const first = await service.createAppointment({
      patientName: 'Nuevo Paciente',
      date: localIso(2026, 5, 11, 10, 0),
    });

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Choque Exacto',
          date: localIso(2026, 5, 11, 10, 0),
        }),
      AppointmentConflictError,
    );

    const nextSlot = await service.createAppointment({
      patientName: 'Turno Siguiente',
      date: localIso(2026, 5, 11, 10, 30),
    });
    const lastMorning = await service.createAppointment({
      patientName: 'Último Mañana',
      date: localIso(2026, 5, 11, 12, 30),
    });
    const lastAfternoon = await service.createAppointment({
      patientName: 'Último Tarde',
      date: localIso(2026, 5, 11, 20, 30),
    });

    assert.notEqual(first.id, nextSlot.id);
    assert.equal(lastMorning.status, 'confirmed');
    assert.equal(lastAfternoon.status, 'confirmed');
    assert.equal((await service.listAppointments()).length, 5);
  });

  it('edita datos, reprograma dentro de agenda y permite limpiar reason/notes', async () => {
    const service = buildService([
      {
        id: '1',
        patientName: 'Carlos Gómez',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 9, 0),
        status: 'confirmed',
        reason: 'Control',
        notes: 'Nota vieja',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
    ]);

    const updated = await service.updateAppointment('1', {
      patientName: '  Carlos A. Gómez  ',
      date: localIso(2026, 5, 11, 9, 30),
      status: 'pending',
      reason: '',
      notes: null,
    });

    assert.equal(updated.patientName, 'Carlos A. Gómez');
    assert.equal(updated.date, localIso(2026, 5, 11, 9, 30));
    assert.equal(updated.status, 'pending');
    assert.equal(updated.reason, undefined);
    assert.equal(updated.notes, undefined);
  });

  it('rechaza edición por 404, 400 (estado, pasado o fuera de agenda) y 409 (solapamiento o reactivación)', async () => {
    const service = buildService([
      {
        id: '1',
        patientName: 'Activo 10:00',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 10, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
      {
        id: '2',
        patientName: 'Activo 11:00',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 11, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
      {
        id: '3',
        patientName: 'Cancelado 10:00',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 10, 0),
        status: 'cancelled',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
    ]);

    await assert.rejects(
      () => service.updateAppointment('999', { status: 'cancelled' }),
      AppointmentNotFoundError,
    );

    await assert.rejects(
      () => service.updateAppointment('1', { status: 'invalid-status' }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () => service.updateAppointment('2', { date: localIso(2026, 4, 15, 10, 0) }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () => service.updateAppointment('2', { date: localIso(2026, 5, 17, 10, 0) }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () => service.updateAppointment('2', { date: localIso(2026, 5, 11, 10, 0) }),
      AppointmentConflictError,
    );

    await assert.rejects(
      () => service.updateAppointment('3', { status: 'confirmed' }),
      AppointmentConflictError,
    );
  });

  it('elimina un turno existente y lanza 404 si el id no existe', async () => {
    const service = buildService([
      {
        id: '1',
        patientName: 'Carlos Gómez',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 9, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 8, 0),
      },
    ]);

    await service.deleteAppointment('1');
    assert.equal((await service.listAppointments()).length, 0);

    await assert.rejects(
      () => service.deleteAppointment('1'),
      AppointmentNotFoundError,
    );
  });
});
