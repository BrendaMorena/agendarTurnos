import { useCallback, useEffect, useState } from 'react'
import type { StatusFilterValue } from '../components/AppointmentFilters'
import {
  createAppointment,
  deleteAppointment,
  getAppointments,
  updateAppointment,
} from '../services/appointments'
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from '../types/appointment'
import { getAppointmentErrorMessage } from '../utils/appointmentErrors'

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function isoToLocalYmd(isoDate: string): string {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`
}

export function useAgenda(shouldLoadAppointments: boolean) {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null)
  const [busyAppointmentId, setBusyAppointmentId] = useState<string | null>(null)
  const [slotsRefreshKey, setSlotsRefreshKey] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all')
  const [dateFilter, setDateFilter] = useState('')

  const refreshSlots = () => {
    setSlotsRefreshKey((prev) => prev + 1)
  }

  const loadAppointments = useCallback(async () => {
    try {
      const data = await getAppointments()
      setAppointments(data)
      setLoadError(null)
    } catch (error: unknown) {
      setLoadError(getAppointmentErrorMessage(error))
    }
  }, [])

  useEffect(() => {
    if (shouldLoadAppointments) {
      void loadAppointments()
    }
  }, [shouldLoadAppointments, loadAppointments])

  const handleCreateAppointment = async (data: CreateAppointmentPayload) => {
    setActionError(null)
    await createAppointment(data)
    if (shouldLoadAppointments) {
      await loadAppointments()
    }
    refreshSlots()
  }

  const handleUpdateAppointment = async (
    id: string,
    data: UpdateAppointmentPayload,
  ) => {
    setActionError(null)
    await updateAppointment(id, data)
    setEditingAppointment(null)
    await loadAppointments()
    refreshSlots()
  }

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    setBusyAppointmentId(id)
    setActionError(null)
    try {
      await updateAppointment(id, { status })
      if (editingAppointment?.id === id) {
        setEditingAppointment((prev) => (prev ? { ...prev, status } : null))
      }
      await loadAppointments()
      refreshSlots()
    } catch (error: unknown) {
      setActionError(getAppointmentErrorMessage(error))
    } finally {
      setBusyAppointmentId(null)
    }
  }

  const handleDeleteAppointment = async (id: string) => {
    setBusyAppointmentId(id)
    setActionError(null)
    try {
      await deleteAppointment(id)
      if (editingAppointment?.id === id) {
        setEditingAppointment(null)
      }
      await loadAppointments()
      refreshSlots()
    } catch (error: unknown) {
      setActionError(getAppointmentErrorMessage(error))
    } finally {
      setBusyAppointmentId(null)
    }
  }

  const startEditing = (appointment: Appointment) => {
    setActionError(null)
    setEditingAppointment(appointment)
  }

  const cancelEditing = () => {
    setEditingAppointment(null)
  }

  const clearFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setDateFilter('')
  }

  const normalizedQuery = normalizeText(searchQuery.trim())
  const hasActiveFilters =
    normalizedQuery.length > 0 || statusFilter !== 'all' || dateFilter.length > 0

  const filteredAppointments = appointments.filter((appointment) => {
    if (
      normalizedQuery.length > 0 &&
      !normalizeText(appointment.patientName).includes(normalizedQuery)
    ) {
      return false
    }

    if (statusFilter !== 'all' && appointment.status !== statusFilter) {
      return false
    }

    if (dateFilter.length > 0 && isoToLocalYmd(appointment.date) !== dateFilter) {
      return false
    }

    return true
  })

  return {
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
  }
}
