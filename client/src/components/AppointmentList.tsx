import type { Appointment } from '../types/appointment'

interface AppointmentListProps {
  appointments: Appointment[]
}

export function AppointmentList({ appointments }: AppointmentListProps) {
  return (
    <ul>
      {appointments.map((appointment) => (
        <li key={appointment.id}>
          <strong>{appointment.patientName}</strong>
          <span> con {appointment.doctorName}</span>
        </li>
      ))}
    </ul>
  )
}
