import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_WEEKLY_SCHEDULE } from '../src/models/schedule';
import {
  appointmentIdParamsSchema,
  createAppointmentSchema,
  updateAppointmentSchema,
} from '../src/validators/appointments.schema';
import {
  availableSlotsQuerySchema,
  weeklyScheduleSchema,
} from '../src/validators/schedule.schema';

describe('Zod validators (appointments y schedule)', () => {
  it('acepta payloads válidos de creación y recorta espacios', () => {
    const result = createAppointmentSchema.safeParse({
      patientName: '  Ana Pérez  ',
      date: '2027-01-04T11:00:00.000Z',
      reason: '  Control  ',
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.patientName, 'Ana Pérez');
      assert.equal(result.data.reason, 'Control');
    }
  });

  it('rechaza campos extra (.strict), textos vacíos, fechas inválidas y longitudes excesivas', () => {
    const withExtra = createAppointmentSchema.safeParse({
      patientName: 'Ana Pérez',
      date: '2027-01-04T11:00:00.000Z',
      doctorName: 'Otro',
    });
    assert.equal(withExtra.success, false);

    const tooLong = createAppointmentSchema.safeParse({
      patientName: 'A'.repeat(121),
      date: '2027-01-04T11:00:00.000Z',
    });
    assert.equal(tooLong.success, false);

    const badDate = createAppointmentSchema.safeParse({
      patientName: 'Ana Pérez',
      date: 'no-es-fecha',
    });
    assert.equal(badDate.success, false);
  });

  it('rechaza PATCH vacío y estados inválidos, pero permite limpiar reason/notes con null', () => {
    assert.equal(updateAppointmentSchema.safeParse({}).success, false);
    assert.equal(
      updateAppointmentSchema.safeParse({ status: 'otro' }).success,
      false,
    );
    assert.equal(
      updateAppointmentSchema.safeParse({ reason: null, notes: null }).success,
      true,
    );
    assert.equal(appointmentIdParamsSchema.safeParse({ id: '   ' }).success, false);
  });

  it('valida la agenda semanal de 7 días y la query de slots disponibles', () => {
    assert.equal(
      weeklyScheduleSchema.safeParse(DEFAULT_WEEKLY_SCHEDULE).success,
      true,
    );
    assert.equal(
      weeklyScheduleSchema.safeParse(DEFAULT_WEEKLY_SCHEDULE.slice(0, 5)).success,
      false,
    );
    assert.equal(
      availableSlotsQuerySchema.safeParse({ date: '2027-01-04' }).success,
      true,
    );
    assert.equal(
      availableSlotsQuerySchema.safeParse({ date: '04/01/2027' }).success,
      false,
    );
  });
});
