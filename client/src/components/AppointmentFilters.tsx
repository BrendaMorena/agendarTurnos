import type { AppointmentStatus } from '../types/appointment'

export type StatusFilterValue = 'all' | AppointmentStatus

interface AppointmentFiltersProps {
  searchQuery: string
  statusFilter: StatusFilterValue
  dateFilter: string
  totalCount: number
  filteredCount: number
  hasActiveFilters: boolean
  onSearchChange: (value: string) => void
  onStatusChange: (value: StatusFilterValue) => void
  onDateChange: (value: string) => void
  onClearFilters: () => void
}

export function AppointmentFilters({
  searchQuery,
  statusFilter,
  dateFilter,
  totalCount,
  filteredCount,
  hasActiveFilters,
  onSearchChange,
  onStatusChange,
  onDateChange,
  onClearFilters,
}: AppointmentFiltersProps) {
  return (
    <section
      aria-label="Filtros de turnos"
      style={{
        marginBottom: '1rem',
        padding: '0.85rem 1rem',
        border: '1px solid #ddd',
        borderRadius: '8px',
        display: 'grid',
        gap: '0.75rem',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.75rem',
        }}
      >
        <div>
          <label
            htmlFor="filter-search"
            style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem' }}
          >
            Buscar paciente
          </label>
          <input
            id="filter-search"
            type="search"
            placeholder="Ej. Carlos Gómez"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ width: '100%', padding: '0.45rem' }}
          />
        </div>

        <div>
          <label
            htmlFor="filter-status"
            style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem' }}
          >
            Estado
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as StatusFilterValue)}
            style={{ width: '100%', padding: '0.45rem' }}
          >
            <option value="all">Todos</option>
            <option value="pending">Pendiente</option>
            <option value="confirmed">Confirmado</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-date"
            style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem' }}
          >
            Fecha
          </label>
          <input
            id="filter-date"
            type="date"
            value={dateFilter}
            onChange={(e) => onDateChange(e.target.value)}
            style={{ width: '100%', padding: '0.45rem' }}
          />
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          fontSize: '0.875rem',
          color: '#4b5563',
        }}
      >
        <span>
          Mostrando {filteredCount} de {totalCount} turnos
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            style={{ padding: '0.3rem 0.65rem' }}
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </section>
  )
}
