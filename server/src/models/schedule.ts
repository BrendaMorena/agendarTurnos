import { DoctorDaySchedule, PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';
import { DaySchedule } from '../types/schedule';

export interface ScheduleRepository {
  getAll: () => Promise<DaySchedule[]>;
  saveAll: (days: readonly DaySchedule[]) => Promise<DaySchedule[]>;
}

export const DEFAULT_WEEKLY_SCHEDULE: readonly DaySchedule[] = [
  { dayOfWeek: 0, enabled: false, morningStart: null, morningEnd: null, afternoonStart: null, afternoonEnd: null },
  { dayOfWeek: 1, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 2, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 3, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 4, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 5, enabled: true, morningStart: '08:00', morningEnd: '13:00', afternoonStart: '17:00', afternoonEnd: '21:00' },
  { dayOfWeek: 6, enabled: false, morningStart: null, morningEnd: null, afternoonStart: null, afternoonEnd: null },
];

const toDomainDaySchedule = (record: DoctorDaySchedule): DaySchedule => ({
  dayOfWeek: record.dayOfWeek,
  enabled: record.enabled,
  morningStart: record.morningStart,
  morningEnd: record.morningEnd,
  afternoonStart: record.afternoonStart,
  afternoonEnd: record.afternoonEnd,
});

export function createPrismaScheduleRepository(
  client: PrismaClient = prisma,
): ScheduleRepository {
  const getAll = async (): Promise<DaySchedule[]> => {
    const records = await client.doctorDaySchedule.findMany({
      orderBy: { dayOfWeek: 'asc' },
    });

    if (records.length < 7) {
      await client.$transaction(
        DEFAULT_WEEKLY_SCHEDULE.map((day) =>
          client.doctorDaySchedule.upsert({
            where: { dayOfWeek: day.dayOfWeek },
            update: {},
            create: day,
          }),
        ),
      );
      const seeded = await client.doctorDaySchedule.findMany({
        orderBy: { dayOfWeek: 'asc' },
      });
      return seeded.map(toDomainDaySchedule);
    }

    return records.map(toDomainDaySchedule);
  };

  const saveAll = async (days: readonly DaySchedule[]): Promise<DaySchedule[]> => {
    await client.$transaction(
      days.map((day) =>
        client.doctorDaySchedule.upsert({
          where: { dayOfWeek: day.dayOfWeek },
          update: {
            enabled: day.enabled,
            morningStart: day.morningStart,
            morningEnd: day.morningEnd,
            afternoonStart: day.afternoonStart,
            afternoonEnd: day.afternoonEnd,
          },
          create: {
            dayOfWeek: day.dayOfWeek,
            enabled: day.enabled,
            morningStart: day.morningStart,
            morningEnd: day.morningEnd,
            afternoonStart: day.afternoonStart,
            afternoonEnd: day.afternoonEnd,
          },
        }),
      ),
    );

    const updated = await client.doctorDaySchedule.findMany({
      orderBy: { dayOfWeek: 'asc' },
    });
    return updated.map(toDomainDaySchedule);
  };

  return {
    getAll,
    saveAll,
  };
}

export function createInMemoryScheduleRepository(
  initialDays: readonly DaySchedule[] = DEFAULT_WEEKLY_SCHEDULE,
): ScheduleRepository {
  let days: DaySchedule[] = initialDays.map((day) => ({ ...day }));

  const getAll = async (): Promise<DaySchedule[]> => {
    return days
      .map((day) => ({ ...day }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  };

  const saveAll = async (nextDays: readonly DaySchedule[]): Promise<DaySchedule[]> => {
    days = nextDays
      .map((day) => ({ ...day }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    return getAll();
  };

  return {
    getAll,
    saveAll,
  };
}

export const scheduleRepository = createPrismaScheduleRepository();
