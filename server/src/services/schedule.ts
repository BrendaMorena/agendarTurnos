import {
  appointmentsRepository,
  AppointmentsRepository,
  createInMemoryAppointmentsRepository,
} from '../models/appointments';
import {
  createInMemoryScheduleRepository,
  scheduleRepository,
  ScheduleRepository,
} from '../models/schedule';
import {
  AvailableSlot,
  AvailableSlotsResult,
  DaySchedule,
} from '../types/schedule';

export const SLOT_DURATION_MINUTES = 30;
const SLOT_DURATION_MS = SLOT_DURATION_MINUTES * 60 * 1000;

export class ScheduleValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScheduleValidationError';
  }
}

const TIME_PATTERN = /^([01]\d|2[0-4]):(00|30)$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseTimeToMinutes = (
  value: unknown,
  fieldName: string,
  allowEndOfDay: boolean,
): number | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value !== 'string' || !TIME_PATTERN.test(value)) {
    throw new ScheduleValidationError(
      `${fieldName} debe tener formato HH:MM en intervalos de 30 minutos`,
    );
  }
  const [hoursStr, minutesStr] = value.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (hours === 24 && (!allowEndOfDay || minutes !== 0)) {
    throw new ScheduleValidationError(
      `${fieldName} debe tener un horario válido`,
    );
  }
  return hours * 60 + minutes;
};

const formatMinutesToTime = (totalMinutes: number): string => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const parseDateOnly = (
  dateStr: unknown,
): { year: number; month: number; day: number; normalized: string } => {
  if (typeof dateStr !== 'string') {
    throw new ScheduleValidationError('date es obligatorio con formato YYYY-MM-DD');
  }
  const match = DATE_ONLY_PATTERN.exec(dateStr.trim());
  if (!match) {
    throw new ScheduleValidationError('date debe tener formato YYYY-MM-DD');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    throw new ScheduleValidationError('date no corresponde a una fecha válida');
  }
  return { year, month, day, normalized: dateStr.trim() };
};

const validateDayRange = (
  startRaw: unknown,
  endRaw: unknown,
  label: string,
): { start: string | null; end: string | null; startMinutes: number | null; endMinutes: number | null } => {
  const startMinutes = parseTimeToMinutes(startRaw, `${label} inicio`, false);
  const endMinutes = parseTimeToMinutes(endRaw, `${label} fin`, true);

  if (startMinutes === null && endMinutes === null) {
    return { start: null, end: null, startMinutes: null, endMinutes: null };
  }
  if (startMinutes === null || endMinutes === null) {
    throw new ScheduleValidationError(
      `La franja de ${label} debe tener tanto horario de inicio como de fin`,
    );
  }
  if (startMinutes >= endMinutes) {
    throw new ScheduleValidationError(
      `En la franja de ${label}, el inicio debe ser anterior al fin`,
    );
  }
  return {
    start: formatMinutesToTime(startMinutes),
    end: formatMinutesToTime(endMinutes),
    startMinutes,
    endMinutes,
  };
};

const validateWeeklyScheduleInput = (input: unknown): DaySchedule[] => {
  if (!Array.isArray(input) || input.length !== 7) {
    throw new ScheduleValidationError(
      'La agenda debe incluir exactamente los 7 días de la semana (0 a 6)',
    );
  }

  const seenDays = new Set<number>();
  const validated: DaySchedule[] = [];

  for (const rawItem of input) {
    if (typeof rawItem !== 'object' || rawItem === null) {
      throw new ScheduleValidationError('Cada día de la agenda debe ser un objeto válido');
    }
    const item = rawItem as Record<string, unknown>;
    const dayOfWeek = item.dayOfWeek;

    if (
      typeof dayOfWeek !== 'number' ||
      !Number.isInteger(dayOfWeek) ||
      dayOfWeek < 0 ||
      dayOfWeek > 6 ||
      seenDays.has(dayOfWeek)
    ) {
      throw new ScheduleValidationError(
        'dayOfWeek debe ser un entero único entre 0 (domingo) y 6 (sábado)',
      );
    }
    seenDays.add(dayOfWeek);

    if (typeof item.enabled !== 'boolean') {
      throw new ScheduleValidationError('enabled debe ser booleano');
    }

    const morning = validateDayRange(item.morningStart, item.morningEnd, 'mañana');
    const afternoon = validateDayRange(
      item.afternoonStart,
      item.afternoonEnd,
      'tarde',
    );

    if (
      morning.endMinutes !== null &&
      afternoon.startMinutes !== null &&
      morning.endMinutes > afternoon.startMinutes
    ) {
      throw new ScheduleValidationError(
        'La franja de mañana no puede superponerse con la franja de tarde',
      );
    }

    if (
      item.enabled &&
      morning.startMinutes === null &&
      afternoon.startMinutes === null
    ) {
      throw new ScheduleValidationError(
        'Un día habilitado debe tener al menos una franja horaria configurada',
      );
    }

    validated.push({
      dayOfWeek,
      enabled: item.enabled,
      morningStart: morning.start,
      morningEnd: morning.end,
      afternoonStart: afternoon.start,
      afternoonEnd: afternoon.end,
    });
  }

  return validated.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
};

const getRangesInMinutes = (
  day: DaySchedule,
): Array<{ start: number; end: number }> => {
  const ranges: Array<{ start: number; end: number }> = [];
  if (day.morningStart && day.morningEnd) {
    const start = parseTimeToMinutes(day.morningStart, 'mañana inicio', false);
    const end = parseTimeToMinutes(day.morningEnd, 'mañana fin', true);
    if (start !== null && end !== null) {
      ranges.push({ start, end });
    }
  }
  if (day.afternoonStart && day.afternoonEnd) {
    const start = parseTimeToMinutes(day.afternoonStart, 'tarde inicio', false);
    const end = parseTimeToMinutes(day.afternoonEnd, 'tarde fin', true);
    if (start !== null && end !== null) {
      ranges.push({ start, end });
    }
  }
  return ranges;
};

export interface ScheduleService {
  getSchedule: () => Promise<DaySchedule[]>;
  updateSchedule: (input: unknown) => Promise<DaySchedule[]>;
  getAvailableSlots: (
    dateStr: unknown,
    excludeAppointmentId?: string,
  ) => Promise<AvailableSlotsResult>;
  assertWithinSchedule: (timestamp: number) => Promise<void>;
}

export function createScheduleService(
  scheduleRepo: ScheduleRepository = createInMemoryScheduleRepository(),
  appointmentsRepo: AppointmentsRepository = createInMemoryAppointmentsRepository(),
  nowProvider: () => number = () => Date.now(),
): ScheduleService {
  const getSchedule = async (): Promise<DaySchedule[]> => {
    return scheduleRepo.getAll();
  };

  const updateSchedule = async (input: unknown): Promise<DaySchedule[]> => {
    const validated = validateWeeklyScheduleInput(input);
    return scheduleRepo.saveAll(validated);
  };

  const getAvailableSlots = async (
    dateStr: unknown,
    excludeAppointmentId?: string,
  ): Promise<AvailableSlotsResult> => {
    const { year, month, day, normalized } = parseDateOnly(dateStr);
    const targetDayOfWeek = new Date(year, month - 1, day).getDay();
    const weeklySchedule = await scheduleRepo.getAll();
    const daySchedule = weeklySchedule.find(
      (item) => item.dayOfWeek === targetDayOfWeek,
    );

    if (!daySchedule || !daySchedule.enabled) {
      return { date: normalized, enabled: false, slots: [] };
    }

    const activeAppointments = (await appointmentsRepo.findAll()).filter(
      (appointment) =>
        appointment.status !== 'cancelled' &&
        appointment.id !== excludeAppointmentId,
    );
    const activeTimestamps = activeAppointments.map((appointment) =>
      Date.parse(appointment.date),
    );
    const now = nowProvider();

    const slots: AvailableSlot[] = [];
    for (const range of getRangesInMinutes(daySchedule)) {
      for (
        let minute = range.start;
        minute + SLOT_DURATION_MINUTES <= range.end;
        minute += SLOT_DURATION_MINUTES
      ) {
        const hours = Math.floor(minute / 60);
        const mins = minute % 60;
        const slotDate = new Date(year, month - 1, day, hours, mins, 0, 0);
        const slotTimestamp = slotDate.getTime();

        if (slotTimestamp <= now) {
          continue;
        }

        const isOccupied = activeTimestamps.some(
          (existingTs) => Math.abs(slotTimestamp - existingTs) < SLOT_DURATION_MS,
        );
        if (isOccupied) {
          continue;
        }

        slots.push({
          time: formatMinutesToTime(minute),
          iso: slotDate.toISOString(),
        });
      }
    }

    return {
      date: normalized,
      enabled: true,
      slots,
    };
  };

  const assertWithinSchedule = async (timestamp: number): Promise<void> => {
    if (timestamp <= nowProvider()) {
      throw new ScheduleValidationError(
        'No se pueden reservar turnos en fechas u horarios pasados',
      );
    }

    const localDate = new Date(timestamp);
    if (
      localDate.getSeconds() !== 0 ||
      localDate.getMilliseconds() !== 0 ||
      localDate.getMinutes() % SLOT_DURATION_MINUTES !== 0
    ) {
      throw new ScheduleValidationError(
        `El horario debe corresponder a intervalos de ${SLOT_DURATION_MINUTES} minutos (ej. 08:00, 08:30)`,
      );
    }

    const weeklySchedule = await scheduleRepo.getAll();
    const daySchedule = weeklySchedule.find(
      (item) => item.dayOfWeek === localDate.getDay(),
    );

    if (!daySchedule || !daySchedule.enabled) {
      throw new ScheduleValidationError('El médico no atiende ese día');
    }

    const slotStartMinutes = localDate.getHours() * 60 + localDate.getMinutes();
    const fitsInRange = getRangesInMinutes(daySchedule).some(
      (range) =>
        slotStartMinutes >= range.start &&
        slotStartMinutes + SLOT_DURATION_MINUTES <= range.end,
    );

    if (!fitsInRange) {
      throw new ScheduleValidationError(
        'El horario seleccionado está fuera de las franjas de atención del médico',
      );
    }
  };

  return {
    getSchedule,
    updateSchedule,
    getAvailableSlots,
    assertWithinSchedule,
  };
}

export const scheduleService = createScheduleService(
  scheduleRepository,
  appointmentsRepository,
);
