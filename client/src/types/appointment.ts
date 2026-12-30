export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled'

export interface Appointment {
  id: string
  patientName: string
  doctorName: string
  date: string
  status: AppointmentStatus
  reason?: string
  notes?: string
  createdAt: string
}

export interface CreateAppointmentPayload {
  patientName: string
  date: string
  reason?: string
  notes?: string
}

export interface UpdateAppointmentPayload {
  patientName?: string
  date?: string
  status?: AppointmentStatus
  reason?: string | null
  notes?: string | null
}
