import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryAppointmentsRepository } from '../src/models/appointments';
import {
  createInMemoryScheduleRepository,
  DEFAULT_WEEKLY_SCHEDULE,
} from '../src/models/schedule';
import { createScheduleService, ScheduleValidationError } from '../src/services/schedule';

const localIso = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string => new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();

describe('scheduleService (agenda editable y horarios disponibles)', () => {
  it('genera slots cada 30 min para lunes-viernes (08:00-12:30 y 17:00-20:30) excluyendo pasados y ocupados', async () => {
    const fixedNow = () => new Date(2026, 4, 11, 9, 15, 0, 0).getTime();
    const appointmentsRepo = createInMemoryAppointmentsRepository([
      {
        id: 'a1',
        patientName: 'Ocupado 10:00',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 10, 0),
        status: 'confirmed',
        createdAt: localIso(2026, 5, 1, 10, 0),
      },
      {
        id: 'a2',
        patientName: 'Cancelado 10:30',
        doctorName: 'Dr. Único',
        date: localIso(2026, 5, 11, 10, 30),
        status: 'cancelled',
        createdAt: localIso(2026, 5, 1, 10, 0),
      },
    ]);
    const service = createScheduleService(
      createInMemoryScheduleRepository(),
      appointmentsRepo,
      fixedNow,
    );

    const result = await service.getAvailableSlots('2026-05-11');
    const times = result.slots.map((slot) => slot.time);

    assert.equal(result.enabled, true);
    assert.equal(times[0], '09:30');
    assert.ok(!times.includes('10:00'));
    assert.ok(times.includes('10:30'));
    assert.ok(times.includes('12:30'));
    assert.ok(!times.includes('13:00'));
    assert.ok(times.includes('17:00'));
    assert.ok(times.includes('20:30'));
    assert.ok(!times.includes('21:00'));

    const editingResult = await service.getAvailableSlots('2026-05-11', 'a1');
    assert.ok(editingResult.slots.some((slot) => slot.time === '10:00'));
  });

  it('devuelve enabled: false y lista vacía para días sin atención (sábado/domingo)', async () => {
    const fixedNow = () => new Date(2026, 4, 1, 8, 0, 0, 0).getTime();
    const service = createScheduleService(
      createInMemoryScheduleRepository(),
      createInMemoryAppointmentsRepository(),
      fixedNow,
    );

    const saturday = await service.getAvailableSlots('2026-05-16');
    assert.equal(saturday.enabled, false);
    assert.deepEqual(saturday.slots, []);
  });

  it('permite editar la agenda semanal y aplica los nuevos horarios inmediatamente', async () => {
    const fixedNow = () => new Date(2026, 4, 1, 8, 0, 0, 0).getTime();
    const service = createScheduleService(
      createInMemoryScheduleRepository(),
      createInMemoryAppointmentsRepository(),
      fixedNow,
    );

    const updatedInput = DEFAULT_WEEKLY_SCHEDULE.map((day) =>
      day.dayOfWeek === 6
        ? {
            dayOfWeek: 6,
            enabled: true,
            morningStart: '09:00',
            morningEnd: '11:00',
            afternoonStart: null,
            afternoonEnd: null,
          }
        : day,
    );

    const saved = await service.updateSchedule(updatedInput);
    assert.equal(saved.find((d) => d.dayOfWeek === 6)?.enabled, true);

    const saturday = await service.getAvailableSlots('2026-05-16');
    assert.equal(saturday.enabled, true);
    assert.deepEqual(
      saturday.slots.map((s) => s.time),
      ['09:00', '09:30', '10:00', '10:30'],
    );
  });

  it('rechaza configuraciones de agenda inválidas (franja invertida, superpuesta, día activo sin franjas o minutos no múltiplos de 30)', async () => {
    const service = createScheduleService();

    await assert.rejects(
      () =>
        service.updateSchedule(
          DEFAULT_WEEKLY_SCHEDULE.map((d) =>
            d.dayOfWeek === 1
              ? { ...d, enabled: true, morningStart: null, morningEnd: null, afternoonStart: null, afternoonEnd: null }
              : d,
          ),
        ),
      ScheduleValidationError,
    );

    await assert.rejects(
      () =>
        service.updateSchedule(
          DEFAULT_WEEKLY_SCHEDULE.map((d) =>
            d.dayOfWeek === 1 ? { ...d, morningStart: '13:00', morningEnd: '08:00' } : d,
          ),
        ),
      ScheduleValidationError,
    );

    await assert.rejects(
      () =>
        service.updateSchedule(
          DEFAULT_WEEKLY_SCHEDULE.map((d) =>
            d.dayOfWeek === 1 ? { ...d, morningEnd: '18:00', afternoonStart: '17:00' } : d,
          ),
        ),
      ScheduleValidationError,
    );

    await assert.rejects(
      () =>
        service.updateSchedule(
          DEFAULT_WEEKLY_SCHEDULE.map((d) =>
            d.dayOfWeek === 1 ? { ...d, morningStart: '08:15' } : d,
          ),
        ),
      ScheduleValidationError,
    );
  });

  it('rechaza fechas inválidas en getAvailableSlots', async () => {
    const service = createScheduleService();

    await assert.rejects(
      () => service.getAvailableSlots('2026-02-31'),
      ScheduleValidationError,
    );
    await assert.rejects(
      () => service.getAvailableSlots('invalid'),
      ScheduleValidationError,
    );
  });
});
