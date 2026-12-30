import { API_BASE_URL } from './api'
import type {
  Appointment,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '../types/appointment'
import { extractApiErrorMessage } from '../utils/appointmentErrors'

const appointmentsUrl = `${API_BASE_URL}/appointments`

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
  data: CreateAppointmentPayload,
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

export async function updateAppointment(
  id: string,
  data: UpdateAppointmentPayload,
): Promise<Appointment> {
  const response = await fetch(`${appointmentsUrl}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudo actualizar el turno',
    )
    throw new Error(message)
  }

  return response.json() as Promise<Appointment>
}

export async function deleteAppointment(id: string): Promise<void> {
  const response = await fetch(`${appointmentsUrl}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudo eliminar el turno',
    )
    throw new Error(message)
  }
}
