import { Router } from 'express'
import { getAppointments, createAppointment } from '../controllers/appointments'

export const router = Router()

router.get('/appointments', getAppointments)
router.post('/appointments', createAppointment)
