import { type FormEvent, useEffect, useRef, useState } from 'react'
import { getAvailableSlots } from '../services/schedule'
import type {
  Appointment,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '../types/appointment'
import type { AvailableSlot } from '../types/schedule'
import {
  type AppointmentFieldErrors,
  getAppointmentErrorMessage,
  hasAppointmentFieldErrors,
  validateAppointmentForm,
} from '../utils/appointmentErrors'

interface AppointmentFormProps {
  editingAppointment?: Appointment | null
  refreshKey?: number
  onSubmit: (data: CreateAppointmentPayload) => Promise<void>
  onUpdate?: (id: string, data: UpdateAppointmentPayload) => Promise<void>
  onCancelEdit?: () => void
}

function toLocalDateOnly(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function isoToLocalDateOnly(isoDate: string): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }
  return toLocalDateOnly(parsed)
}

export function AppointmentForm({
  editingAppointment = null,
  refreshKey = 0,
  onSubmit,
  onUpdate,
  onCancelEdit,
}: AppointmentFormProps) {
  const [patientName, setPatientName] = useState('')
  const [dateOnly, setDateOnly] = useState('')
  const [selectedSlotIso, setSelectedSlotIso] = useState('')
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([])
  const [dayEnabled, setDayEnabled] = useState<boolean | null>(null)
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [slotsError, setSlotsError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<AppointmentFieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const isSubmittingRef = useRef(false)

  const isEditing = editingAppointment !== null
  const todayLocalYmd = toLocalDateOnly(new Date())

  useEffect(() => {
    if (editingAppointment) {
      setPatientName(editingAppointment.patientName)
      setDateOnly(isoToLocalDateOnly(editingAppointment.date))
      setSelectedSlotIso(editingAppointment.date)
      setReason(editingAppointment.reason ?? '')
      setNotes(editingAppointment.notes ?? '')
      setFieldErrors({})
      setSubmitError(null)
      setSuccessMessage(null)
    }
  }, [editingAppointment])

  useEffect(() => {
    if (!dateOnly) {
      setAvailableSlots([])
      setDayEnabled(null)
      setSlotsError(null)
      return
    }

    let cancelled = false
    setIsLoadingSlots(true)
    setSlotsError(null)

    getAvailableSlots(dateOnly, editingAppointment?.id)
      .then((result) => {
        if (cancelled) return
        setDayEnabled(result.enabled)
        setAvailableSlots(result.slots)
        setSelectedSlotIso((current) => {
          if (!current) return ''
          const stillAvailable = result.slots.some((slot) => slot.iso === current)
          return stillAvailable ? current : ''
        })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setDayEnabled(null)
        setAvailableSlots([])
        setSlotsError(getAppointmentErrorMessage(error))
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingSlots(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [dateOnly, editingAppointment?.id, refreshKey])

  const clearFeedback = () => {
    setSubmitError(null)
    setSuccessMessage(null)
  }

  const resetFields = () => {
    setPatientName('')
    setDateOnly('')
    setSelectedSlotIso('')
    setReason('')
    setNotes('')
    setFieldErrors({})
  }

  const handleCancelEdit = () => {
    resetFields()
    clearFeedback()
    onCancelEdit?.()
  }

  const handlePatientNameChange = (value: string) => {
    setPatientName(value)
    setFieldErrors((prev) => ({ ...prev, patientName: undefined }))
    clearFeedback()
  }

  const handleDateChange = (value: string) => {
    setDateOnly(value)
    setSelectedSlotIso('')
    setFieldErrors((prev) => ({ ...prev, date: undefined, slot: undefined }))
    clearFeedback()
  }

  const handleSlotSelect = (iso: string) => {
    setSelectedSlotIso(iso)
    setFieldErrors((prev) => ({ ...prev, slot: undefined }))
    clearFeedback()
  }

  const handleReasonChange = (value: string) => {
    setReason(value)
    clearFeedback()
  }

  const handleNotesChange = (value: string) => {
    setNotes(value)
    clearFeedback()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (isSubmittingRef.current) return

    const validationErrors = validateAppointmentForm({
      patientName,
      dateOnly,
      selectedSlotIso,
    })
    if (hasAppointmentFieldErrors(validationErrors)) {
      setFieldErrors(validationErrors)
      clearFeedback()
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)
    setFieldErrors({})
    clearFeedback()

    const trimmedName = patientName.trim()
    const trimmedReason = reason.trim()
    const trimmedNotes = notes.trim()

    try {
      if (editingAppointment && onUpdate) {
        await onUpdate(editingAppointment.id, {
          patientName: trimmedName,
          date: selectedSlotIso,
          reason: trimmedReason || null,
          notes: trimmedNotes || null,
        })
        resetFields()
        setSuccessMessage('Turno actualizado correctamente.')
      } else {
        await onSubmit({
          patientName: trimmedName,
          date: selectedSlotIso,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        })
        resetFields()
        setSuccessMessage('Turno reservado correctamente.')
      }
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
        border: isEditing ? '2px solid #2563eb' : '1px solid #ccc',
        borderRadius: '8px',
      }}
    >
      <h2>{isEditing ? 'Editar Turno' : 'Reservar Turno'}</h2>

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
          Fecha
        </label>
        <input
          id="date"
          type="date"
          min={todayLocalYmd}
          value={dateOnly}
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

      <div style={{ marginBottom: '1rem' }}>
        <span style={{ display: 'block', marginBottom: '0.5rem' }}>
          Horarios disponibles
        </span>

        {!dateOnly && (
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#4b5563' }}>
            Seleccioná una fecha para ver los horarios libres.
          </p>
        )}

        {dateOnly && isLoadingSlots && (
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#4b5563' }}>
            Buscando horarios disponibles...
          </p>
        )}

        {dateOnly && !isLoadingSlots && slotsError && (
          <p role="alert" style={{ margin: 0, fontSize: '0.9rem', color: '#b91c1c' }}>
            {slotsError}
          </p>
        )}

        {dateOnly && !isLoadingSlots && !slotsError && dayEnabled === false && (
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#b91c1c' }}>
            El médico no atiende ese día.
          </p>
        )}

        {dateOnly &&
          !isLoadingSlots &&
          !slotsError &&
          dayEnabled === true &&
          availableSlots.length === 0 && (
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#b91c1c' }}>
              No quedan horarios disponibles para esta fecha.
            </p>
          )}

        {dateOnly && !isLoadingSlots && availableSlots.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {availableSlots.map((slot) => {
              const isSelected = selectedSlotIso === slot.iso
              return (
                <button
                  key={slot.iso}
                  type="button"
                  disabled={isSubmitting}
                  aria-pressed={isSelected}
                  onClick={() => handleSlotSelect(slot.iso)}
                  style={{
                    padding: '0.4rem 0.7rem',
                    borderRadius: '6px',
                    border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#2563eb' : '#fff',
                    color: isSelected ? '#fff' : '#111827',
                    fontWeight: isSelected ? 600 : 400,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {slot.time}
                </button>
              )
            })}
          </div>
        )}

        {fieldErrors.slot && (
          <p
            id="slot-error"
            role="alert"
            style={{ color: '#b91c1c', margin: '0.35rem 0 0', fontSize: '0.875rem' }}
          >
            {fieldErrors.slot}
          </p>
        )}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="reason" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Motivo de consulta (opcional)
        </label>
        <input
          id="reason"
          type="text"
          value={reason}
          onChange={(e) => handleReasonChange(e.target.value)}
          disabled={isSubmitting}
          style={{ width: '100%', padding: '0.5rem' }}
        />
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="notes" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Notas (opcional)
        </label>
        <textarea
          id="notes"
          rows={2}
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          disabled={isSubmitting}
          style={{ width: '100%', padding: '0.5rem', resize: 'vertical' }}
        />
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

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="submit" disabled={isSubmitting} style={{ padding: '0.5rem 1rem' }}>
          {isSubmitting
            ? isEditing
              ? 'Guardando...'
              : 'Reservando...'
            : isEditing
              ? 'Guardar cambios'
              : 'Reservar Turno'}
        </button>

        {isEditing && (
          <button
            type="button"
            onClick={handleCancelEdit}
            disabled={isSubmitting}
            style={{ padding: '0.5rem 1rem' }}
          >
            Cancelar edición
          </button>
        )}
      </div>
    </form>
  )
}
