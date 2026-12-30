import { useState } from 'react'
import type { Appointment, AppointmentStatus } from '../types/appointment'

interface AppointmentListProps {
  appointments: Appointment[]
  emptyMessage?: string
  editingId?: string | null
  busyAppointmentId?: string | null
  onEdit: (appointment: Appointment) => void
  onStatusChange: (id: string, status: AppointmentStatus) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

const STATUS_STYLES: Record<
  AppointmentStatus,
  { label: string; color: string; backgroundColor: string }
> = {
  confirmed: {
    label: 'Confirmado',
    color: '#15803d',
    backgroundColor: '#dcfce7',
  },
  pending: {
    label: 'Pendiente',
    color: '#a16207',
    backgroundColor: '#fef9c3',
  },
  cancelled: {
    label: 'Cancelado',
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
  },
}

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

function formatAppointmentDate(isoDate: string): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return isoDate
  }
  return dateFormatter.format(parsed)
}

export function AppointmentList({
  appointments,
  emptyMessage = 'No hay turnos registrados.',
  editingId = null,
  busyAppointmentId = null,
  onEdit,
  onStatusChange,
  onDelete,
}: AppointmentListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  if (appointments.length === 0) {
    return <p>{emptyMessage}</p>
  }

  return (
    <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.75rem' }}>
      {appointments.map((appointment) => {
        const statusInfo = STATUS_STYLES[appointment.status]
        const isBusy = busyAppointmentId === appointment.id
        const isBeingEdited = editingId === appointment.id
        const isConfirmingDelete = confirmDeleteId === appointment.id

        return (
          <li
            key={appointment.id}
            style={{
              padding: '0.75rem 1rem',
              border: isBeingEdited ? '2px solid #2563eb' : '1px solid #ddd',
              borderRadius: '8px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong>{appointment.patientName}</strong>
                <span> con {appointment.doctorName}</span>
              </div>
              <span
                style={{
                  color: statusInfo.color,
                  backgroundColor: statusInfo.backgroundColor,
                  padding: '0.15rem 0.5rem',
                  borderRadius: '999px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {statusInfo.label}
              </span>
            </div>

            <div style={{ marginTop: '0.35rem', fontSize: '0.95rem', color: '#374151' }}>
              Fecha y hora: {formatAppointmentDate(appointment.date)}
            </div>

            {appointment.reason && (
              <div style={{ marginTop: '0.25rem', fontSize: '0.9rem' }}>
                <strong>Motivo:</strong> {appointment.reason}
              </div>
            )}

            {appointment.notes && (
              <div style={{ marginTop: '0.25rem', fontSize: '0.9rem', color: '#4b5563' }}>
                <strong>Notas:</strong> {appointment.notes}
              </div>
            )}

            <div
              style={{
                marginTop: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <label style={{ fontSize: '0.85rem' }}>
                Estado:{' '}
                <select
                  aria-label={`Estado del turno de ${appointment.patientName}`}
                  value={appointment.status}
                  disabled={isBusy}
                  onChange={(e) => {
                    const nextStatus = e.target.value as AppointmentStatus
                    void onStatusChange(appointment.id, nextStatus)
                  }}
                  style={{ padding: '0.25rem 0.4rem' }}
                >
                  <option value="pending">Pendiente</option>
                  <option value="confirmed">Confirmado</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </label>

              <button
                type="button"
                disabled={isBusy || isBeingEdited}
                onClick={() => {
                  setConfirmDeleteId(null)
                  onEdit(appointment)
                }}
                style={{ padding: '0.25rem 0.65rem' }}
              >
                {isBeingEdited ? 'Editando...' : 'Editar'}
              </button>

              {isConfirmingDelete ? (
                <>
                  <span style={{ fontSize: '0.85rem', color: '#b91c1c' }}>
                    ¿Eliminar turno?
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      await onDelete(appointment.id)
                      setConfirmDeleteId(null)
                    }}
                    style={{
                      padding: '0.25rem 0.65rem',
                      color: '#fff',
                      backgroundColor: '#b91c1c',
                      border: 'none',
                      borderRadius: '4px',
                    }}
                  >
                    {isBusy ? 'Eliminando...' : 'Sí, eliminar'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setConfirmDeleteId(null)}
                    style={{ padding: '0.25rem 0.65rem' }}
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteId(appointment.id)}
                  style={{ padding: '0.25rem 0.65rem', color: '#b91c1c' }}
                >
                  Eliminar
                </button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
