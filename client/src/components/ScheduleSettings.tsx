import { type FormEvent, useEffect, useState } from 'react'
import { getSchedule, updateSchedule } from '../services/schedule'
import type { DaySchedule } from '../types/schedule'
import { getAppointmentErrorMessage } from '../utils/appointmentErrors'

interface ScheduleSettingsProps {
  onScheduleUpdated: () => void
}

const DAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
}

const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

const START_TIME_OPTIONS: string[] = []
const END_TIME_OPTIONS: string[] = []
for (let hour = 0; hour < 24; hour++) {
  for (const minute of [0, 30]) {
    const label = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    START_TIME_OPTIONS.push(label)
    END_TIME_OPTIONS.push(label)
  }
}
END_TIME_OPTIONS.push('24:00')

export function ScheduleSettings({ onScheduleUpdated }: ScheduleSettingsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [days, setDays] = useState<DaySchedule[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || days.length > 0) return

    let cancelled = false
    setIsLoading(true)
    setErrorMessage(null)

    getSchedule()
      .then((data) => {
        if (!cancelled) {
          setDays(data)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(getAppointmentErrorMessage(error))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOpen, days.length])

  const updateDayField = (
    dayOfWeek: number,
    patch: Partial<DaySchedule>,
  ) => {
    setDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...patch } : day,
      ),
    )
    setErrorMessage(null)
    setSuccessMessage(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (isSaving || days.length !== 7) return

    setIsSaving(true)
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      const saved = await updateSchedule(days)
      setDays(saved)
      setSuccessMessage('Horarios de atención actualizados correctamente.')
      onScheduleUpdated()
    } catch (error: unknown) {
      setErrorMessage(getAppointmentErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  const orderedDays = DISPLAY_ORDER.map((dayOfWeek) =>
    days.find((day) => day.dayOfWeek === dayOfWeek),
  ).filter((day): day is DaySchedule => day !== undefined)

  return (
    <section
      style={{
        marginBottom: '1.5rem',
        padding: '0.75rem 1rem',
        border: '1px solid #ddd',
        borderRadius: '8px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <strong>Horarios de atención (Dr. Único)</strong>
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          style={{ padding: '0.35rem 0.75rem' }}
        >
          {isOpen ? 'Ocultar configuración' : 'Configurar agenda'}
        </button>
      </div>

      {isOpen && (
        <div style={{ marginTop: '1rem' }}>
          {isLoading && <p>Cargando horarios...</p>}

          {!isLoading && orderedDays.length > 0 && (
            <form onSubmit={handleSubmit}>
              <p style={{ fontSize: '0.875rem', color: '#4b5563', marginTop: 0 }}>
                Turnos cada 30 minutos. Elegí los días y franjas de atención (podés dejar una franja en &quot;Sin franja&quot;).
              </p>

              <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1rem' }}>
                {orderedDays.map((day) => (
                  <div
                    key={day.dayOfWeek}
                    style={{
                      padding: '0.6rem 0.75rem',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      display: 'grid',
                      gap: '0.5rem',
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={day.enabled}
                        disabled={isSaving}
                        onChange={(e) => {
                          const enabled = e.target.checked
                          updateDayField(day.dayOfWeek, {
                            enabled,
                            ...(enabled && !day.morningStart && !day.afternoonStart
                              ? { morningStart: '08:00', morningEnd: '13:00' }
                              : {}),
                          })
                        }}
                      />
                      {DAY_LABELS[day.dayOfWeek]}
                    </label>

                    {day.enabled && (
                      <div
                        style={{
                          display: 'flex',
                          gap: '1rem',
                          flexWrap: 'wrap',
                          fontSize: '0.875rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Mañana:</span>
                          <select
                            aria-label={`${DAY_LABELS[day.dayOfWeek]} mañana inicio`}
                            value={day.morningStart ?? ''}
                            disabled={isSaving}
                            onChange={(e) =>
                              updateDayField(day.dayOfWeek, {
                                morningStart: e.target.value || null,
                                ...(e.target.value === '' ? { morningEnd: null } : {}),
                              })
                            }
                          >
                            <option value="">Sin franja</option>
                            {START_TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <span>a</span>
                          <select
                            aria-label={`${DAY_LABELS[day.dayOfWeek]} mañana fin`}
                            value={day.morningEnd ?? ''}
                            disabled={isSaving}
                            onChange={(e) =>
                              updateDayField(day.dayOfWeek, {
                                morningEnd: e.target.value || null,
                                ...(e.target.value === '' ? { morningStart: null } : {}),
                              })
                            }
                          >
                            <option value="">Sin franja</option>
                            {END_TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Tarde:</span>
                          <select
                            aria-label={`${DAY_LABELS[day.dayOfWeek]} tarde inicio`}
                            value={day.afternoonStart ?? ''}
                            disabled={isSaving}
                            onChange={(e) =>
                              updateDayField(day.dayOfWeek, {
                                afternoonStart: e.target.value || null,
                                ...(e.target.value === '' ? { afternoonEnd: null } : {}),
                              })
                            }
                          >
                            <option value="">Sin franja</option>
                            {START_TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <span>a</span>
                          <select
                            aria-label={`${DAY_LABELS[day.dayOfWeek]} tarde fin`}
                            value={day.afternoonEnd ?? ''}
                            disabled={isSaving}
                            onChange={(e) =>
                              updateDayField(day.dayOfWeek, {
                                afternoonEnd: e.target.value || null,
                                ...(e.target.value === '' ? { afternoonStart: null } : {}),
                              })
                            }
                          >
                            <option value="">Sin franja</option>
                            {END_TIME_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {errorMessage && (
                <p role="alert" style={{ color: '#b91c1c', marginBottom: '0.75rem', fontWeight: 500 }}>
                  {errorMessage}
                </p>
              )}

              {successMessage && (
                <p role="status" style={{ color: '#15803d', marginBottom: '0.75rem', fontWeight: 500 }}>
                  {successMessage}
                </p>
              )}

              <button type="submit" disabled={isSaving} style={{ padding: '0.45rem 1rem' }}>
                {isSaving ? 'Guardando...' : 'Guardar horarios'}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  )
}
