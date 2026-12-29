import type { Appointment } from '../types/appointment'
import { extractApiErrorMessage } from '../utils/appointmentErrors'

const appointmentsUrl = 'http://localhost:4000/api/appointments'

export async function getAppointments(): Promise<Appointment[]> {
  const response = await fetch(appointmentsUrl)

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudieron cargar los turnos',
    )
    throw new Error(message)
  }

  return response.json() as Promise<Appointment[]>
}

export async function createAppointment(
  data: Pick<Appointment, 'patientName' | 'date'>,
): Promise<Appointment> {
  const response = await fetch(appointmentsUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudo reservar el turno',
    )
    throw new Error(message)
  }

  return response.json() as Promise<Appointment>
}
