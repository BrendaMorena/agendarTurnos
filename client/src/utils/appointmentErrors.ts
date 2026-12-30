export interface AppointmentFormValues {
  patientName: string
  dateOnly: string
  selectedSlotIso: string
}

export interface AppointmentFieldErrors {
  patientName?: string
  date?: string
  slot?: string
}

export function validateAppointmentForm(
  values: AppointmentFormValues,
): AppointmentFieldErrors {
  const errors: AppointmentFieldErrors = {}

  if (!values.patientName.trim()) {
    errors.patientName = 'Ingresá el nombre del paciente.'
  }

  if (!values.dateOnly.trim()) {
    errors.date = 'Seleccioná una fecha.'
  }

  if (!values.selectedSlotIso.trim()) {
    errors.slot = 'Elegí un horario disponible.'
  } else if (Number.isNaN(Date.parse(values.selectedSlotIso))) {
    errors.slot = 'El horario seleccionado no es válido.'
  }

  return errors
}

export function hasAppointmentFieldErrors(errors: AppointmentFieldErrors): boolean {
  return Boolean(errors.patientName || errors.date || errors.slot)
}

export async function extractApiErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'error' in body &&
      typeof body.error === 'string' &&
      body.error.trim().length > 0
    ) {
      return body.error
    }
  } catch {
    // La respuesta no es JSON válido; se usa el mensaje por defecto.
  }

  return `${fallbackMessage} (${response.status})`
}

export function getAppointmentErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return 'No se pudo conectar con el servidor. Verificá que la API esté activa e intentá nuevamente.'
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }

  return 'Ocurrió un error inesperado al procesar la operación.'
}
