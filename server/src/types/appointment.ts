export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Appointment {
  id: string;
  patientName: string;
  doctorName: string;
  date: string;
  status: AppointmentStatus;
  reason?: string;
  notes?: string;
  createdAt: string;
}
