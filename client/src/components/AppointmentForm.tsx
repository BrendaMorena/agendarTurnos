import { type FormEvent, useRef, useState } from 'react'
import type { Appointment } from '../types/appointment'
import {
  type AppointmentFieldErrors,
  getAppointmentErrorMessage,
  hasAppointmentFieldErrors,
  validateAppointmentForm,
} from '../utils/appointmentErrors'

interface AppointmentFormProps {
  onSubmit: (data: Pick<Appointment, 'patientName' | 'date'>) => Promise<void>
}

export function AppointmentForm({ onSubmit }: AppointmentFormProps) {
  const [patientName, setPatientName] = useState('')
  const [date, setDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<AppointmentFieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const isSubmittingRef = useRef(false)

  const handlePatientNameChange = (value: string) => {
    setPatientName(value)
    setFieldErrors((prev) => ({ ...prev, patientName: undefined }))
    setSubmitError(null)
    setSuccessMessage(null)
  }

  const handleDateChange = (value: string) => {
    setDate(value)
    setFieldErrors((prev) => ({ ...prev, date: undefined }))
    setSubmitError(null)
    setSuccessMessage(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (isSubmittingRef.current) return

    const validationErrors = validateAppointmentForm({ patientName, date })
    if (hasAppointmentFieldErrors(validationErrors)) {
      setFieldErrors(validationErrors)
      setSubmitError(null)
      setSuccessMessage(null)
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)
    setFieldErrors({})
    setSubmitError(null)
    setSuccessMessage(null)

    try {
      await onSubmit({
        patientName: patientName.trim(),
        date: new Date(date.trim()).toISOString(),
      })
      setPatientName('')
      setDate('')
      setSuccessMessage('Turno reservado correctamente.')
    } catch (error: unknown) {
      setSubmitError(getAppointmentErrorMessage(error))
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      style={{
        marginBottom: '2rem',
        padding: '1rem',
        border: '1px solid #ccc',
        borderRadius: '8px',
      }}
    >
      <h2>Reservar Turno</h2>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="patientName" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Nombre del Paciente
        </label>
        <input
          id="patientName"
          type="text"
          value={patientName}
          onChange={(e) => handlePatientNameChange(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.patientName)}
          aria-describedby={fieldErrors.patientName ? 'patientName-error' : undefined}
          required
          style={{ width: '100%', padding: '0.5rem' }}
        />
        {fieldErrors.patientName && (
          <p
            id="patientName-error"
            role="alert"
            style={{ color: '#b91c1c', margin: '0.25rem 0 0', fontSize: '0.875rem' }}
          >
            {fieldErrors.patientName}
          </p>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="date" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Fecha y Hora
        </label>
        <input
          id="date"
          type="datetime-local"
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.date)}
          aria-describedby={fieldErrors.date ? 'date-error' : undefined}
          required
          style={{ width: '100%', padding: '0.5rem' }}
        />
        {fieldErrors.date && (
          <p
            id="date-error"
            role="alert"
            style={{ color: '#b91c1c', margin: '0.25rem 0 0', fontSize: '0.875rem' }}
          >
            {fieldErrors.date}
          </p>
        )}
      </div>

      {submitError && (
        <p
          role="alert"
          style={{ color: '#b91c1c', marginBottom: '1rem', fontWeight: 500 }}
        >
          {submitError}
        </p>
      )}

      {successMessage && (
        <p
          role="status"
          style={{ color: '#15803d', marginBottom: '1rem', fontWeight: 500 }}
        >
          {successMessage}
        </p>
      )}

      <button type="submit" disabled={isSubmitting} style={{ padding: '0.5rem 1rem' }}>
        {isSubmitting ? 'Reservando...' : 'Reservar Turno'}
      </button>
    </form>
  )
}
