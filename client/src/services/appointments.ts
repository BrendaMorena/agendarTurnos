import type { Appointment } from '../types/appointment'

const appointmentsUrl = 'http://localhost:4000/api/appointments'

export async function getAppointments(): Promise<Appointment[]> {
  const response = await fetch(appointmentsUrl)

  if (!response.ok) {
    throw new Error(`No se pudieron cargar los turnos: ${response.status}`)
  }

  return response.json() as Promise<Appointment[]>
}

export async function createAppointment(
  data: Pick<Appointment, 'patientName' | 'date'>
): Promise<Appointment> {
  const response = await fetch(appointmentsUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(`Error al crear el turno: ${response.status}`)
  }

  return response.json() as Promise<Appointment>
}
