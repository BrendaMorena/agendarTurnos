import { useState } from 'react'
import { AppointmentFilters } from '../components/AppointmentFilters'
import { AppointmentForm } from '../components/AppointmentForm'
import { AppointmentList } from '../components/AppointmentList'
import { ScheduleSettings } from '../components/ScheduleSettings'
import { useAgenda } from '../hooks/useAgenda'

type ActiveView = 'patient' | 'clinic'

export function AgendaPage() {
  const [activeView, setActiveView] = useState<ActiveView>('patient')
  const isClinicView = activeView === 'clinic'

  const {
    appointments,
    filteredAppointments,
    loadError,
    actionError,
    editingAppointment,
    busyAppointmentId,
    slotsRefreshKey,
    searchQuery,
    statusFilter,
    dateFilter,
    hasActiveFilters,
    setSearchQuery,
    setStatusFilter,
    setDateFilter,
    clearFilters,
    refreshSlots,
    handleCreateAppointment,
    handleUpdateAppointment,
    handleStatusChange,
    handleDeleteAppointment,
    startEditing,
    cancelEditing,
  } = useAgenda(isClinicView)

  const handleSelectView = (view: ActiveView) => {
    if (view === 'patient') {
      cancelEditing()
    }
    setActiveView(view)
  }

  return (
    <main className={`agenda-shell ${isClinicView ? 'agenda-shell--wide' : ''}`}>
      <header className="agenda-header">
        <div>
          <h1>Turnos médicos — Dr. Único</h1>
          <p className="agenda-subtitle">
            {isClinicView
              ? 'Panel del consultorio: gestioná horarios de atención y turnos agendados.'
              : 'Elegí un día y un horario disponible para reservar tu turno.'}
          </p>
        </div>

        <nav className="agenda-tabs" role="tablist" aria-label="Modo de vista">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'patient'}
            className={`agenda-tab ${activeView === 'patient' ? 'agenda-tab--active' : ''}`}
            onClick={() => handleSelectView('patient')}
          >
            Reservar (Paciente)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'clinic'}
            className={`agenda-tab ${activeView === 'clinic' ? 'agenda-tab--active' : ''}`}
            onClick={() => handleSelectView('clinic')}
          >
            Panel Consultorio
          </button>
        </nav>
      </header>

      {activeView === 'patient' ? (
        <section className="agenda-patient-layout" aria-label="Reserva de turno">
          <AppointmentForm
            refreshKey={slotsRefreshKey}
            onSubmit={handleCreateAppointment}
          />
        </section>
      ) : (
        <section aria-label="Panel del consultorio">
          <ScheduleSettings onScheduleUpdated={refreshSlots} />

          <div className="agenda-clinic-grid">
            <div className="agenda-clinic-column">
              <AppointmentForm
                editingAppointment={editingAppointment}
                refreshKey={slotsRefreshKey}
                onSubmit={handleCreateAppointment}
                onUpdate={handleUpdateAppointment}
                onCancelEdit={cancelEditing}
              />
            </div>

            <div className="agenda-clinic-column">
              <h2 className="agenda-section-title">Turnos agendados</h2>

              {loadError && (
                <p role="alert" style={{ color: '#b91c1c', marginBottom: '1rem', fontWeight: 500 }}>
                  {loadError}
                </p>
              )}
              {actionError && (
                <p role="alert" style={{ color: '#b91c1c', marginBottom: '1rem', fontWeight: 500 }}>
                  {actionError}
                </p>
              )}

              <AppointmentFilters
                searchQuery={searchQuery}
                statusFilter={statusFilter}
                dateFilter={dateFilter}
                totalCount={appointments.length}
                filteredCount={filteredAppointments.length}
                hasActiveFilters={hasActiveFilters}
                onSearchChange={setSearchQuery}
                onStatusChange={setStatusFilter}
                onDateChange={setDateFilter}
                onClearFilters={clearFilters}
              />

              <AppointmentList
                appointments={filteredAppointments}
                emptyMessage={
                  hasActiveFilters
                    ? 'No hay turnos que coincidan con los filtros aplicados.'
                    : 'No hay turnos registrados.'
                }
                editingId={editingAppointment?.id ?? null}
                busyAppointmentId={busyAppointmentId}
                onEdit={startEditing}
                onStatusChange={handleStatusChange}
                onDelete={handleDeleteAppointment}
              />
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
