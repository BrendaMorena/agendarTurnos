export interface DaySchedule {
  dayOfWeek: number;
  enabled: boolean;
  morningStart: string | null;
  morningEnd: string | null;
  afternoonStart: string | null;
  afternoonEnd: string | null;
}

export interface AvailableSlot {
  time: string;
  iso: string;
}

export interface AvailableSlotsResult {
  date: string;
  enabled: boolean;
  slots: AvailableSlot[];
}
