import { API_BASE_URL } from './api'
import type { AvailableSlotsResult, DaySchedule } from '../types/schedule'
import { extractApiErrorMessage } from '../utils/appointmentErrors'

const scheduleUrl = `${API_BASE_URL}/schedule`

export async function getSchedule(): Promise<DaySchedule[]> {
  const response = await fetch(scheduleUrl)

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudo cargar la agenda del médico',
    )
    throw new Error(message)
  }

  return response.json() as Promise<DaySchedule[]>
}

export async function updateSchedule(days: DaySchedule[]): Promise<DaySchedule[]> {
  const response = await fetch(scheduleUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(days),
  })

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudo guardar la agenda del médico',
    )
    throw new Error(message)
  }

  return response.json() as Promise<DaySchedule[]>
}

export async function getAvailableSlots(
  date: string,
  excludeAppointmentId?: string,
): Promise<AvailableSlotsResult> {
  const params = new URLSearchParams({ date })
  if (excludeAppointmentId) {
    params.set('excludeAppointmentId', excludeAppointmentId)
  }

  const response = await fetch(`${scheduleUrl}/slots?${params.toString()}`)

  if (!response.ok) {
    const message = await extractApiErrorMessage(
      response,
      'No se pudieron cargar los horarios disponibles',
    )
    throw new Error(message)
  }

  return response.json() as Promise<AvailableSlotsResult>
}
