export type AppointmentStatus = 'pendiente' | 'confirmada' | 'atendida' | 'cancelada' | 'no_asistio'

export interface Appointment {
  id: string
  user_id: string
  patient_id: string
  patients?: { nombre: string; apellido: string; telefono?: string }
  date: string
  status: AppointmentStatus
  notes: string | null
  duration_minutes: number
  reminder_sent: boolean
  created_at: string
  updated_at: string
}

export interface CreateAppointmentInput {
  patient_id: string
  date: string
  status?: string
  notes?: string
  duration_minutes?: number
}
