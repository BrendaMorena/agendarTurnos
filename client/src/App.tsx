import { useEffect, useState } from 'react'
import { AppointmentList } from './components/AppointmentList'
import { AppointmentForm } from './components/AppointmentForm'
import { getAppointments, createAppointment } from './services/appointments'
import type { Appointment } from './types/appointment'
import './App.css'

function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([])

  const loadAppointments = () => {
    getAppointments().then(setAppointments).catch(console.error)
  }

  useEffect(() => {
    loadAppointments()
  }, [])

  const handleCreateAppointment = async (data: Pick<Appointment, 'patientName' | 'date'>) => {
    await createAppointment(data)
    loadAppointments()
  }

  return (
    <main>
      <h1>Turnos médicos</h1>
      <AppointmentForm onSubmit={handleCreateAppointment} />
      <AppointmentList appointments={appointments} />
    </main>
  )
}

export default App
