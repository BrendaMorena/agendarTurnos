import { AppointmentFilters } from '../components/AppointmentFilters'
import { AppointmentForm } from '../components/AppointmentForm'
import { AppointmentList } from '../components/AppointmentList'
import { ScheduleSettings } from '../components/ScheduleSettings'
import { useAgenda } from '../hooks/useAgenda'

export function AgendaPage() {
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
  } = useAgenda()

  return (
    <main>
      <h1>Turnos médicos</h1>
      <ScheduleSettings onScheduleUpdated={refreshSlots} />
      <AppointmentForm
        editingAppointment={editingAppointment}
        refreshKey={slotsRefreshKey}
        onSubmit={handleCreateAppointment}
        onUpdate={handleUpdateAppointment}
        onCancelEdit={cancelEditing}
      />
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
    </main>
  )
}
