import { useState, FormEvent } from 'react'
import type { Appointment } from '../types/appointment'

interface AppointmentFormProps {
  onSubmit: (data: Pick<Appointment, 'patientName' | 'date'>) => Promise<void>
}

export function AppointmentForm({ onSubmit }: AppointmentFormProps) {
  const [patientName, setPatientName] = useState('')
  const [date, setDate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!patientName || !date) return

    setIsSubmitting(true)
    try {
      await onSubmit({ patientName, date: new Date(date).toISOString() })
      setPatientName('')
      setDate('')
    } catch (error) {
      console.error(error)
      alert('Error al reservar el turno')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h2>Reservar Turno</h2>
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="patientName" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Nombre del Paciente
        </label>
        <input
          id="patientName"
          type="text"
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          required
          style={{ width: '100%', padding: '0.5rem' }}
        />
      </div>
      <div style={{ marginBottom: '1rem' }}>
        <label htmlFor="date" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Fecha y Hora
        </label>
        <input
          id="date"
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          style={{ width: '100%', padding: '0.5rem' }}
        />
      </div>
      <button type="submit" disabled={isSubmitting} style={{ padding: '0.5rem 1rem' }}>
        {isSubmitting ? 'Reservando...' : 'Reservar Turno'}
      </button>
    </form>
  )
}
