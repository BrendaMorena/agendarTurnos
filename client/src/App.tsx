import { useEffect, useState } from 'react'
import { AppointmentList } from './components/AppointmentList'
import { AppointmentForm } from './components/AppointmentForm'
import { getAppointments, createAppointment } from './services/appointments'
import type { Appointment } from './types/appointment'
import './App.css'

function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([])

  const loadAppointments = async () => {
    try {
      const data = await getAppointments()
      setAppointments(data)
    } catch (error: unknown) {
      console.error(error)
    }
  }

  useEffect(() => {
    void loadAppointments()
  }, [])

  const handleCreateAppointment = async (data: Pick<Appointment, 'patientName' | 'date'>) => {
    await createAppointment(data)
    await loadAppointments()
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
