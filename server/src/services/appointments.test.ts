import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryAppointmentsRepository } from '../models/appointments';
import {
  AppointmentConflictError,
  AppointmentValidationError,
  createAppointmentsService,
} from './appointments';

describe('appointmentsService (arquitectura con repositorio y anti-sobreturno de 30 min)', () => {
  it('lista turnos ordenados ascendentemente por fecha y con médico único', async () => {
    const repository = createInMemoryAppointmentsRepository([
      {
        id: '2',
        patientName: 'Segundo',
        doctorName: 'Dr. Único',
        date: '2026-04-15T11:00:00.000Z',
        status: 'confirmed',
        createdAt: '2026-04-01T10:00:00.000Z',
      },
      {
        id: '1',
        patientName: 'Primero',
        doctorName: 'Dr. Único',
        date: '2026-04-15T09:00:00.000Z',
        status: 'confirmed',
        createdAt: '2026-04-01T09:00:00.000Z',
      },
    ]);
    const service = createAppointmentsService(repository);

    const list = await service.listAppointments();

    assert.equal(list.length, 2);
    assert.equal(list[0].id, '1');
    assert.equal(list[1].id, '2');
  });

  it('crea un turno válido con reason, notes, createdAt y médico único', async () => {
    const service = createAppointmentsService(createInMemoryAppointmentsRepository([]));

    const created = await service.createAppointment({
      patientName: '  Lucía Martínez  ',
      date: '2026-04-10T14:00:00.000Z',
      reason: 'Control anual',
      notes: 'Traer estudios previos',
    });

    assert.equal(typeof created.id, 'string');
    assert.ok(created.id.length > 0);
    assert.equal(created.patientName, 'Lucía Martínez');
    assert.equal(created.doctorName, 'Dr. Único');
    assert.equal(created.date, '2026-04-10T14:00:00.000Z');
    assert.equal(created.status, 'confirmed');
    assert.equal(created.reason, 'Control anual');
    assert.equal(created.notes, 'Traer estudios previos');
    assert.ok(!Number.isNaN(Date.parse(created.createdAt)));
  });

  it('rechaza datos inválidos (faltantes, solo espacios o fecha inválida) sin guardar', async () => {
    const service = createAppointmentsService(createInMemoryAppointmentsRepository([]));

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: '   ',
          date: '2026-04-10T14:00:00.000Z',
        }),
      AppointmentValidationError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Lucía Martínez',
          date: 'fecha-no-valida',
        }),
      (error: unknown) =>
        error instanceof AppointmentValidationError &&
        error.message === 'date debe tener un formato de fecha válido',
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Lucía Martínez',
          date: '2026-04-10T14:00:00.000Z',
          reason: 123,
        }),
      AppointmentValidationError,
    );

    assert.equal((await service.listAppointments()).length, 0);
  });

  it('bloquea sobreturnos en el mismo horario y dentro de la ventana de 30 minutos', async () => {
    const service = createAppointmentsService(createInMemoryAppointmentsRepository([]));
    await service.createAppointment({
      patientName: 'Paciente Base',
      date: '2026-04-10T10:00:00.000Z',
    });

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Choque Exacto',
          date: '2026-04-10T10:00:00.000Z',
        }),
      AppointmentConflictError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Choque Posterior',
          date: '2026-04-10T10:15:00.000Z',
        }),
      AppointmentConflictError,
    );

    await assert.rejects(
      () =>
        service.createAppointment({
          patientName: 'Choque Anterior',
          date: '2026-04-10T09:45:00.000Z',
        }),
      AppointmentConflictError,
    );

    assert.equal((await service.listAppointments()).length, 1);
  });

  it('caso límite: permite reservar exactamente 30 minutos después o sobre un turno cancelado', async () => {
    const repository = createInMemoryAppointmentsRepository([
      {
        id: '10',
        patientName: 'Turno Cancelado',
        doctorName: 'Dr. Único',
        date: '2026-04-10T10:00:00.000Z',
        status: 'cancelled',
        createdAt: '2026-04-01T10:00:00.000Z',
      },
    ]);
    const service = createAppointmentsService(repository);

    const rebooked = await service.createAppointment({
      patientName: 'Nuevo Paciente',
      date: '2026-04-10T10:00:00.000Z',
    });

    const nextSlot = await service.createAppointment({
      patientName: 'Turno Siguiente',
      date: '2026-04-10T10:30:00.000Z',
    });

    assert.notEqual(rebooked.id, nextSlot.id);
    assert.equal((await service.listAppointments()).length, 3);
  });

  it('caso límite: mutar el listado devuelto no corrompe el repositorio interno', async () => {
    const service = createAppointmentsService();
    const snapshot = await service.listAppointments();

    snapshot[0].patientName = 'Alterado';
    snapshot.pop();

    const freshList = await service.listAppointments();
    assert.equal(freshList.length, 3);
    assert.equal(freshList[0].patientName, 'Carlos Gómez');
  });
});
