export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled'

export interface Appointment {
  id: string | number
  patientName: string
  doctorName: string
  date: string
  status: AppointmentStatus
}
